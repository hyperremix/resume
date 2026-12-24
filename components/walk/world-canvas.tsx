import { cn } from '@/lib/utils';
import { MotionValue } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

type Props = {
  at: MotionValue<number>;
  // Go from station to station without the walk in between
  jump: boolean;
};

const fetchModel = async (file: string): Promise<ArrayBuffer> => {
  for (let wait = 1000; ; wait = Math.min(wait * 2, 30_000)) {
    const response = await fetch(file).catch(() => null);
    const model = response?.ok ? await response.arrayBuffer().catch(() => null) : null;
    if (model) return model;
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
};

// Fetched once, beside the code of the world, which waits for them: it is never seen without him in it
let modelFiles: Promise<[ArrayBuffer, ArrayBuffer]> | undefined;

export const WorldCanvas = ({ at, jump }: Props) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const metre = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let close = () => {};
    let gone = false;

    // three.js comes after the text, which can be read without it
    modelFiles ??= Promise.all([fetchModel('/figure.glb'), fetchModel('/daughter.glb')]);
    Promise.all([import('./world/stops'), modelFiles]).then(async ([{ openWorld }, models]) => {
      if (gone || !canvas.current || !metre.current) return;
      const [screen, ruler] = [canvas.current, metre.current];
      const world = await openWorld(screen, ...models);
      if (gone) return world.dispose();

      const measure = () => {
        const { left, top, width } = ruler.getBoundingClientRect();
        const frame = screen.getBoundingClientRect();
        world.resize({
          width: frame.width,
          height: frame.height,
          scale: width,
          x: left - frame.left,
          y: top - frame.top,
        });
      };
      const dark = window.matchMedia('(prefers-color-scheme: dark)');
      const light = () => world.night(dark.matches);

      world.walkTo(at.get(), true);
      light();
      measure();
      const stop = at.on('change', (position) => world.walkTo(position, jump));
      const observer = new ResizeObserver(measure);
      observer.observe(screen);
      dark.addEventListener('change', light);
      setReady(true);

      close = () => {
        stop();
        observer.disconnect();
        dark.removeEventListener('change', light);
        world.dispose();
      };
    });

    return () => {
      gone = true;
      close();
    };
  }, [at, jump]);

  return (
    <div aria-hidden className="absolute inset-x-0 top-0 h-lvh still:hidden">
      {/* One metre of road, starting at his feet: the world takes its measures from the stylesheet */}
      <div ref={metre} className="absolute top-(--ground) left-(--rest) w-(--metre)" />
      <canvas
        ref={canvas}
        className={cn(
          'absolute inset-0 size-full transition-opacity duration-500',
          ready ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  );
};
