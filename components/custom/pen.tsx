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

// Two quick strokes, there and most of the way back. Drawn as a background, because a background follows
// the words when they wrap; that also means it cannot read the accent colour and has to repeat it.
const strokes = (color: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 10' preserveAspectRatio='none' fill='none' stroke='${color}' stroke-width='1.75' stroke-linecap='round'><path vector-effect='non-scaling-stroke' d='M1 3.5C22 1.5 60 1 99 2C74 3.5 42 5.5 14 8.5'/></svg>`,
  )}")`;

const underline = {
  '--pen': strokes('#8c2f3f'),
  '--pen-dark': strokes('#e39aa6'),
} as CSSProperties;

export const Underline = ({ inked, at, children }: Stroke & { children: ReactNode }) => (
  <span
    className="bg-(image:--pen) bg-bottom-left bg-no-repeat pb-[0.16em] transition-[background-size] ease-out dark:bg-(image:--pen-dark)"
    style={{
      ...underline,
      backgroundSize: `${inked ? 100 : 0}% 0.32em`,
      ...timing(0.45, inked ? at : 0),
    }}
  >
    {children}
  </span>
);

// A loop that does not quite close where it started
export const Circle = ({ inked, at, children }: Stroke & { children: ReactNode }) => {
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

  const [x, y] = [w / 2 + 9, h / 2 + 5];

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
            d={`M${-x * 0.35} ${-y * 1.12} C${-x * 0.95} ${-y * 0.95} ${-x * 1.12} ${y * 0.1} ${-x * 0.86} ${y * 0.62} C${-x * 0.5} ${y * 1.2} ${x * 0.55} ${y * 1.18} ${x * 0.9} ${y * 0.5} C${x * 1.2} ${-y * 0.3} ${x * 0.6} ${-y * 1.05} ${-x * 0.1} ${-y * 0.98} C${-x * 0.4} ${-y * 0.94} ${-x * 0.62} ${-y * 0.8} ${-x * 0.76} ${-y * 0.62}`}
          />
        </Ink>
      )}
    </span>
  );
};

const arrows = [
  { shaft: 'M62 8 C46 2 24 6 6 20', head: 'M15 10 L5 21 L19 23' },
  { shaft: 'M62 14 C50 28 26 28 6 14', head: 'M19 11 L5 13 L13 25' },
  {
    shaft: 'M62 10 C50 2 38 6 40 14 C42 22 54 18 48 10 C40 2 20 8 6 18',
    head: 'M16 8 L5 19 L19 22',
  },
];

export const Arrow = ({
  inked,
  at = 0,
  variant = 0,
  className,
}: Stroke & { variant?: number; className?: string }) => {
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
