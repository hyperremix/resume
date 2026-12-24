import { useStill } from '@/components/custom/use-still';
import { cn } from '@/lib/utils';
import { useElementScrollRestoration } from '@tanstack/react-router';
import {
  animate,
  cancelFrame,
  frame,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Fragment, ReactNode, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { RouteBar } from './route-bar';
import { Station } from './station';
import { stations, WAITING } from './stations';
import { Versions } from './versions';
import { WorldCanvas } from './world-canvas';

const last = stations.length - 1;

// Slows the world down around every station and makes up for it in between
const linger = (position: number) => {
  const station = Math.floor(position);
  const between = position - station;
  return station + between - (0.55 * Math.sin(2 * Math.PI * between)) / (2 * Math.PI);
};

// The page is scrolled from the sheets at the top to the last station
const toPosition = (progress: number) => WAITING + progress * (last - WAITING);
const stroll = (progress: number) => {
  const position = toPosition(progress);
  return position < 0 ? WAITING * linger(position / WAITING) : linger(position);
};
const jump = (progress: number) => {
  const position = toPosition(progress);
  return position < WAITING / 2 ? WAITING : Math.max(0, Math.round(position));
};

// Scrolling down walks through the years from left to right, scrolling up walks back.
// Positions are counted in stations: 2.5 is halfway between the third and the fourth.
export const Walk = ({
  choosing,
  header,
}: {
  // The visitor has yet to pick a version. Nothing scrolls until then.
  choosing: boolean;
  header: (arrived: boolean, waits: boolean) => ReactNode;
}) => {
  const track = useRef<HTMLDivElement>(null);
  const still = useStill();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end start'] });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 36,
    restDelta: 0.00001,
    skipInitialAnimation: true,
  });
  // How far he is from where the page is scrolled to, while he catches up on foot.
  // The walk opens at the first station, and until the page is scrolled there he is ahead of it.
  const ahead = useMotionValue(choosing ? 0 : -WAITING);
  const at = useTransform(() =>
    Math.max(WAITING, ahead.get() + (still ? jump(scrollYProgress.get()) : stroll(smooth.get()))),
  );

  // Takes the page to the sheets or to the first station at once, and lets him walk there
  const walkTo = (goal: typeof WAITING | 0) => {
    const from = at.get();
    // While the visitor has yet to pick, the page is at the top anyway
    if (goal === 0) document.getElementById(stations[0].id)?.scrollIntoView();
    const progress = (goal - WAITING) / (last - WAITING);
    scrollYProgress.jump(progress);
    smooth.jump(progress);
    ahead.jump(from - goal);
    if (from !== goal) animate(ahead, 0, { duration: still ? 0 : 1.8, ease: 'easeInOut' });
  };

  // Visitors who come back to the walk find it scrolled as they left it
  const restored = useElementScrollRestoration({ getElement: () => window }) !== undefined;
  const arrive = useEffectEvent(() => {
    if (choosing) walkTo(WAITING);
    else if (restored || window.location.hash) ahead.jump(0);
    else walkTo(0);
  });
  useLayoutEffect(() => {
    // By the next frame the router has scrolled the page to where it wants it
    const settle = () => arrive();
    frame.update(settle);
    return () => cancelFrame(settle);
  }, [choosing]);

  const [here, setHere] = useState(0);
  const [stands, setStands] = useState(true);
  const [waits, setWaits] = useState(choosing);
  useMotionValueEvent(at, 'change', (value) => {
    setHere(Math.max(0, Math.round(value)));
    setStands(Math.abs(value - Math.round(value)) < 0.2);
    setWaits(value < WAITING + 0.05);
  });

  return (
    // The road keeps its length while he waits, only out of reach
    <div className={cn(choosing && 'h-dvh overflow-clip still:h-auto')}>
      <div
        className="walk relative still:h-auto!"
        style={{ height: `calc(var(--step) * ${last - WAITING} + 100dvh)` }}
      >
        {/* The way itself, without the screen at its end. That one grows when a phone hides its address bar,
            and he would take a step back. */}
        <div
          ref={track}
          className="absolute top-0 still:hidden"
          style={{ height: `calc(var(--step) * ${last - WAITING})` }}
        />
        {/* Where the page has to be scrolled to for each station */}
        {stations.map(({ id }, index) => (
          <div
            key={id}
            id={id}
            className="absolute still:hidden"
            style={{ top: `calc(var(--step) * ${index - WAITING})` }}
          />
        ))}

        <div
          className="walk-stage sticky top-0 h-dvh overflow-clip still:static still:h-auto"
          style={{ ['--day' as string]: stations[here].sky }}
        >
          <WorldCanvas at={at} jump={still} />
          <motion.div
            className="absolute inset-y-0 left-0 will-change-transform still:static still:transform-none!"
            style={{
              transform: useTransform(at, (value) => `translateX(calc(var(--scene) * ${-value}))`),
            }}
          >
            {stations.slice(0, choosing ? 1 : undefined).map((station, index) => (
              <Fragment key={station.id}>
                <Station
                  station={station}
                  index={index}
                  at={at}
                  here={index === here}
                  speaks={index === here && stands}
                  waits={waits}
                />
                {index === 0 && (
                  <Versions at={at} waits={waits} onWalk={choosing ? undefined : () => walkTo(0)} />
                )}
              </Fragment>
            ))}
          </motion.div>
          <div className="walk-header absolute inset-x-0 top-0 px-(--pad) still:hidden">
            {header(here > 0, waits)}
          </div>
          {!waits && <RouteBar at={at} here={stations[here].id} />}
        </div>
      </div>
    </div>
  );
};
