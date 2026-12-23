import { cn } from '@/lib/utils';
import { CSSProperties, ReactNode, useLayoutEffect, useRef, useState } from 'react';

// Everything the red pen can do. Each stroke takes `inked` (has the pen been here) and `at` (when it gets to it,
// in seconds), so a mark, its arrow and its words come one after the other, like someone making a note.
type Stroke = { inked: boolean; at?: number };

const timing = (seconds: number, at = 0) => ({
  transitionDuration: `${seconds}s`,
  transitionDelay: `${at}s`,
});

const Path = ({ d, inked, at, seconds }: Stroke & { d: string; seconds: number }) => (
  <path
    d={d}
    pathLength={1}
    className="transition-[stroke-dashoffset] ease-in-out"
    style={{
      strokeDasharray: '1 2',
      strokeDashoffset: inked ? 0 : 1.02,
      ...timing(seconds, inked ? at : 0),
    }}
  />
);

const Ink = ({ children, ...props }: React.SVGProps<SVGSVGElement>) => (
  <svg
    aria-hidden
    fill="none"
    stroke="var(--accent)"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
    className={cn('pointer-events-none overflow-visible', props.className)}
  >
    {children}
  </svg>
);

// One for the headline and one for every underlined entry, for the same reason as the arrows below
const lines = [
  // There and most of the way back
  'M1 3.5C22 1.5 60 1 99 2C74 3.5 42 5.5 14 8.5',
  // One quick stroke
  'M1 6.5C28 4 66 3 99 2',
  // Wavy
  'M1 5Q5 0 9 5T17 5T25 5T33 5T41 5T49 5T57 5T65 5T73 5T81 5T89 5T98 4',
  // Two separate lines
  'M1 2.5C35 1.5 70 2 99 2.5M5 8C38 7 66 7.5 93 7',
  // Back and forth without lifting the pen
  'M1 2L98 1.8L9 5L91 5.2L25 8.5',
  // Sagging in the middle
  'M1 1.8C25 9.5 74 9.5 99 1.8',
  // Out of patience at the end
  'M1 3.5C35 2 70 1.5 99 2.5L79 4L97 5.5L82 7L95 8.5',
  // In dashes
  'M1 4C8 3.3 15 3.3 21 4M28 4.2C36 3.4 42 3.5 48 4.2M55 4.2C62 3.3 68 3.5 74 4M81 4C88 3.3 93 3.4 99 3.8',
  // Two lines that cross
  'M1 2C35 3 70 6 99 8M2 8C36 6 66 3.5 98 2',
  // With a hook
  'M1 3C40 7 76 6 98 1.8C100 5 94 8 85 8.5',
  // Started with a bounce
  'M1 1.8C2 5 3 8 6 8.3C14 3 20 4 30 5.5C52 7 76 4 99 3',
  // Gone over again, not quite in the same place
  'M1 3C30 6 70 2 99 4.5C70 6.5 30 3.5 4 7.5',
];

// Drawn as a background, because a background follows the words when they wrap. That also means it cannot
// read the accent colour and has to repeat it.
const stroke = (d: string, color: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 10' preserveAspectRatio='none' fill='none' stroke='${color}' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><path vector-effect='non-scaling-stroke' d='${d}'/></svg>`,
  )}")`;
const underlines = lines.map(
  (d) => ({ '--light': stroke(d, '#8c2f3f'), '--dark': stroke(d, '#e39aa6') }) as CSSProperties,
);

export const Underline = ({
  inked,
  at,
  variant,
  children,
}: Stroke & { variant: number; children: ReactNode }) => (
  <span
    className="[--pen:var(--light)] pb-[0.18em] transition-[background-size] ease-out dark:[--pen:var(--dark)]"
    style={{
      ...underlines[variant % underlines.length],
      // The line is there all along, under a strip of page that draws back to the right. It stays clear of
      // the edges, where rounding can leave the strip a pixel short.
      background:
        'linear-gradient(var(--paper), var(--paper)) right bottom no-repeat, var(--pen) left 0 bottom 1px no-repeat',
      backgroundSize: `${inked ? 0 : 100}% 0.5em, calc(100% - 2px) 0.36em`,
      ...timing(0.5, inked ? at : 0),
    }}
  >
    {children}
  </span>
);

// Around something of half the width x and half the height y. None of them closes where it started.
const loops = [
  // Once around, a little too far
  (x: number, y: number) =>
    `M${-x * 0.35} ${-y * 1.12}C${-x * 0.95} ${-y * 0.95} ${-x * 1.12} ${y * 0.1} ${-x * 0.86} ${y * 0.62}C${-x * 0.5} ${y * 1.2} ${x * 0.55} ${y * 1.18} ${x * 0.9} ${y * 0.5}C${x * 1.2} ${-y * 0.3} ${x * 0.6} ${-y * 1.05} ${-x * 0.1} ${-y * 0.98}C${-x * 0.4} ${-y * 0.94} ${-x * 0.62} ${-y * 0.8} ${-x * 0.76} ${-y * 0.62}`,
  // Twice around, to be sure
  (x: number, y: number) =>
    `M${-x * 0.2} ${-y * 1.02}C${-x * 0.85} ${-y * 1.08} ${-x * 1.1} ${-y * 0.35} ${-x} ${y * 0.12}C${-x * 0.9} ${y * 0.9} ${-x * 0.3} ${y * 1.05} ${x * 0.15} ${y}C${x * 0.85} ${y * 0.92} ${x * 1.1} ${y * 0.4} ${x} ${-y * 0.12}C${x * 0.88} ${-y * 0.95} ${x * 0.15} ${-y * 1.3} ${-x * 0.4} ${-y * 1.12}C${-x * 1.12} ${-y * 0.85} ${-x * 1.16} ${y * 0.3} ${-x * 0.84} ${y * 0.78}C${-x * 0.5} ${y * 1.3} ${x * 0.45} ${y * 1.32} ${x * 0.86} ${y * 0.78}C${x * 1.2} ${y * 0.25} ${x * 1.08} ${-y * 0.6} ${x * 0.62} ${-y * 0.92}`,
  // From the right, and straight on out past the start
  (x: number, y: number) =>
    `M${x * 0.97} ${y * 0.4}C${x * 1.12} ${-y * 0.6} ${x * 0.5} ${-y * 1.12} 0 ${-y * 1.08}C${-x * 0.7} ${-y * 1.04} ${-x * 1.12} ${-y * 0.5} ${-x * 1.03} ${y * 0.12}C${-x * 0.94} ${y * 0.9} ${-x * 0.3} ${y * 1.12} ${x * 0.15} ${y * 1.06}C${x * 0.65} ${y} ${x} ${y * 0.65} ${x * 1.32} ${-y * 0.1}`,
];

export const Circle = ({
  inked,
  at,
  variant,
  children,
}: Stroke & { variant: number; children: ReactNode }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setSize({ w: element.offsetWidth, h: element.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={ref} className="relative inline-block">
      {children}
      {w > 0 && (
        <Ink
          viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}
          className="absolute inset-0"
          style={{ width: w, height: h }}
        >
          <Path
            inked={inked}
            at={at}
            seconds={0.7}
            d={loops[variant % loops.length](w / 2 + 9, h / 2 + 5)}
          />
        </Ink>
      )}
    </span>
  );
};

// One for every arrow on the page, because nobody draws the same one twice. They all end at the left.
const arrows = [
  // A plain arch
  { shaft: 'M62 8C46 2 24 6 6 20', head: 'M15 10L5 21L19 23' },
  // Up from below and over
  { shaft: 'M59 33C67 13 42 2 6 12', head: 'M16 3L5 12L18 20' },
  // A loop on the way
  { shaft: 'M62 10C50 2 38 6 40 14C42 22 54 18 48 10C40 2 20 8 6 18', head: 'M16 8L5 19L19 22' },
  // In a hurry
  { shaft: 'M64 13C46 15 28 15 5 19', head: 'M12 12L4 19L14 25' },
  // A wave
  { shaft: 'M64 19C56 32 44 30 37 17C30 4 17 4 7 17', head: 'M6 4L6 18L19 15' },
  // With a proper, closed point
  { shaft: 'M63 22C49 9 34 8 19 15', head: 'M16 8L4 19L21 22Z' },
  // From underneath
  { shaft: 'M62 14C50 28 26 28 6 14', head: 'M19 11L5 13L13 25' },
  // A coil
  {
    shaft:
      'M57 9C51 3 43 7 45 15C47 22 54 18 49 11C43 4 33 7 35 15C37 22 44 18 39 11C33 4 23 7 25 15C27 22 34 18 29 11C23 5 13 10 6 19',
    head: 'M14 9L5 20L19 22',
  },
  // Gone over twice
  { shaft: 'M63 8C44 2 23 7 7 18C25 9 44 8 61 14', head: 'M17 7L5 19L20 22' },
  // Starts with a curl
  { shaft: 'M55 15C51 11 47 17 53 20C62 23 67 9 53 6C36 2 18 8 6 20', head: 'M14 10L5 21L18 23' },
  // Zigzag
  {
    shaft: 'M64 7Q56 17 50 21Q48 13 45 8Q37 17 31 22Q30 14 27 10Q17 16 6 21',
    head: 'M12 12L5 21L17 25',
  },
];

export const Arrow = ({
  inked,
  at = 0,
  variant,
  className,
}: Stroke & { variant: number; className?: string }) => {
  const { shaft, head } = arrows[variant % arrows.length];

  return (
    <Ink viewBox="0 0 66 32" className={cn('h-8 w-[66px] shrink-0', className)}>
      <Path d={shaft} inked={inked} at={at} seconds={0.35} />
      <Path d={head} inked={inked} at={at + 0.3} seconds={0.15} />
    </Ink>
  );
};

export const Tick = ({ inked, at, className }: Stroke & { className?: string }) => (
  <Ink viewBox="0 0 24 24" className={cn('inline-block size-[1em]', className)}>
    <Path d="M3 13 C6 15 8 18 9.5 21 C12 13 16 7 23 2" inked={inked} at={at} seconds={0.3} />
  </Ink>
);

// Seconds per letter: quick, but still readable as writing
const PACE = 0.032;

export const Handwriting = ({
  lines,
  inked,
  at = 0,
  className,
}: Stroke & { lines: string[]; className?: string }) => {
  const starts = lines.map((_, index) => at + lines.slice(0, index).join('').length * PACE);

  return (
    <span className={cn('block font-hand text-[1.2rem] leading-[1.35] text-accent', className)}>
      {lines.map((line, index) => (
        <span
          key={line}
          className="block w-fit pr-1 whitespace-nowrap transition-[clip-path] ease-linear"
          style={{
            // The edge that uncovers the words leans the way the letters do
            clipPath: inked
              ? 'polygon(-10% -20%, 125% -20%, 105% 130%, -10% 130%)'
              : 'polygon(-10% -20%, 2% -20%, -9% 130%, -10% 130%)',
            ...timing(line.length * PACE, inked ? starts[index] : 0),
          }}
        >
          {line}
        </span>
      ))}
    </span>
  );
};
