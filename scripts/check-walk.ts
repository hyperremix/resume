import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import process from 'node:process';
import { chromium } from 'playwright-core';
import type { Page } from 'playwright-core';

// Takes a picture of a few stops of the walk on a phone, a tablet and a desktop, in light and dark,
// and looks for what has gone wrong there before.

const PICTURES = '.walk-check';
const SCREENS = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1280, height: 800 },
};
const STOPS = ['lund-university', 'crossing', 'parental-leave', 'ride-sharing', 'tchibo'];
// How much of the picture of the two of them may change in the last step of the walk
const SAME = 0.02;

const problems: string[] = [];

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address() as AddressInfo;
      probe.close(() => resolve(port));
    });
  });

const serve = async () => {
  const port = await freePort();
  const server = spawn('node', ['.output/server/index.mjs'], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const url = `http://localhost:${port}`;
  while (!(await fetch(url).catch(() => null))) {
    if (server.exitCode !== null) throw new Error('The site does not start. Is there a build?');
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return { url, stop: () => server.kill('SIGKILL') };
};

// Until he has caught up with the page and stands still, which takes him both time and frames
const settle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const start = performance.now();
        let frames = 0;
        const next = () =>
          ++frames > 24 && performance.now() - start > 900
            ? resolve()
            : requestAnimationFrame(next);
        next();
      }),
  );

const scrollTo = async (page: Page, stop: string, past: number) => {
  await page.evaluate(
    ([id, past]) => {
      const { top } = document.getElementById(id)!.getBoundingClientRect();
      window.scrollTo({ top: Math.ceil(top + window.scrollY) + past, behavior: 'instant' });
    },
    [stop, past] as const,
  );
  await settle(page);
};

// The two of them, from a metre behind him to a metre in front of him
const pictureOfThem = async (page: Page) => {
  const feet = (await page.locator('.walk-stage > [aria-hidden] > div').boundingBox())!;
  const metre = feet.width;
  return page.screenshot({
    clip: {
      x: Math.max(0, feet.x - metre),
      y: feet.y - metre * 2,
      width: metre * 2,
      height: metre * 2.2,
    },
  });
};

// The share of the picture that is different, seen from so far away that a shift by a pixel is not
const difference = (page: Page, pictures: Buffer[]) =>
  page.evaluate(
    async (sources) => {
      const [a, b] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image();
          image.src = `data:image/png;base64,${source}`;
          await image.decode();
          const context = new OffscreenCanvas(48, 48).getContext('2d')!;
          context.imageSmoothingQuality = 'high';
          context.drawImage(image, 0, 0, 48, 48);
          return context.getImageData(0, 0, 48, 48).data;
        }),
      );
      let different = 0;
      for (let i = 0; i < a.length; i += 4) {
        const off = [0, 1, 2].map((channel) => Math.abs(a[i + channel] - b[i + channel]));
        if (Math.max(...off) > 40) different++;
      }
      return different / (48 * 48);
    },
    pictures.map((picture) => picture.toString('base64')),
  );

// The names in the bar at the bottom have to fit in every language, also on the narrowest phones
const checkBar = async (page: Page, url: string) => {
  for (const locale of ['en', 'de', 'sv']) {
    await page.goto(`${url}/${locale}/walk`);
    await page.locator('.walk-stage > nav').waitFor();
    for (const width of [360, ...Object.values(SCREENS).map(({ width }) => width)]) {
      await page.setViewportSize({ width, height: 800 });
      const { room, sideways } = await page.evaluate(() => {
        const bar = document.querySelector('.walk-stage > nav')!;
        const names = [...bar.querySelectorAll('a')].map((name) => {
          const text = document.createRange();
          text.selectNodeContents(name);
          return text.getBoundingClientRect();
        });
        const edges = [...names.map(({ left }) => left), bar.getBoundingClientRect().right];
        return {
          room: Math.min(...names.map(({ right }, i) => edges[i + 1] - right)),
          sideways: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      const where = `${locale}, ${width}px`;
      if (room < 5) problems.push(`${where}: the names in the bar are ${room.toFixed(1)}px apart`);
      if (sideways > 0) problems.push(`${where}: the page is ${sideways}px too wide`);
    }
  }
};

const { url, stop } = await serve();
// The graphics card has to draw the world, because the processor alone needs minutes
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'],
});
try {
  rmSync(PICTURES, { recursive: true, force: true });
  mkdirSync(PICTURES);

  const walk = async ([screen, viewport]: [string, { width: number; height: number }]) => {
    const page = await browser.newPage({ viewport, colorScheme: 'light' });
    page.on('pageerror', ({ message }) => problems.push(`${screen}: ${message}`));

    await page.goto(`${url}/en/walk`);
    await page.locator('.walk-stage canvas.opacity-100').waitFor();

    for (const stop of STOPS) {
      await scrollTo(page, stop, 0);
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await page.waitForTimeout(150);
        await page.screenshot({ path: `${PICTURES}/${screen}-${stop}-${colorScheme}.png` });
      }
      await page.emulateMedia({ colorScheme: 'light' });
    }

    await scrollTo(page, STOPS.at(-1)!, -2);
    const before = await pictureOfThem(page);
    await scrollTo(page, STOPS.at(-1)!, 0);
    const share = await difference(page, [before, await pictureOfThem(page)]);
    if (share > SAME) {
      const percent = (share * 100).toFixed(1);
      problems.push(`${screen}: ${percent}% of him and his daughter changes in the last step`);
    }
  };
  await Promise.all([
    ...Object.entries(SCREENS).map(walk),
    browser.newPage().then((page) => checkBar(page, url)),
  ]);
} finally {
  await browser.close();
  stop();
}

for (const problem of problems) console.error(`✗ ${problem}`);
if (problems.length) process.exitCode = 1;
else console.log('✓ The walk is fine');
console.log(`The pictures are in ${PICTURES}/`);
