import { useStill } from '@/components/custom/use-still';
import { cn } from '@/lib/utils';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { RouteBar } from './route-bar';
import { Station } from './station';
import { stations } from './stations';
import { Versions, WAITING } from './versions';
import { WorldCanvas } from './world-canvas';

const last = stations.length - 1;

// Slows the world down around every station and makes up for it in between
const linger = (position: number) => {
  const station = Math.floor(position);
  const between = position - station;
  return station + between - (0.55 * Math.sin(2 * Math.PI * between)) / (2 * Math.PI);
};

// Scrolling down walks through the years from left to right, scrolling up walks back.
// Positions are counted in stations: 2.5 is halfway between the third and the fourth.
export const Walk = ({
  choosing,
  header,
}: {
  // Still at the start of the road, where the visitor picks a version. Nothing scrolls until then.
  choosing: boolean;
  header: (arrived: boolean) => ReactNode;
}) => {
  const track = useRef<HTMLDivElement>(null);
  const still = useStill();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 36,
    restDelta: 0.00001,
    skipInitialAnimation: true,
  });
  // The first steps, from where he waited to the first station
  const approach = useMotionValue(choosing ? WAITING : 0);
  useEffect(() => {
    const goal = choosing ? WAITING : 0;
    if (approach.get() === goal) return;
    // Coming back he goes a step too far, so that he turns round and faces the sheets
    const way = choosing ? [null, WAITING - 0.06, WAITING] : [null, 0];
    const steps = animate(approach, way, { duration: still ? 0 : 1.8, ease: 'easeInOut' });
    return () => steps.stop();
  }, [approach, choosing, still]);
  const at = useTransform(
    () =>
      approach.get() +
      (still ? Math.round(scrollYProgress.get() * last) : linger(smooth.get() * last)),
  );

  const [here, setHere] = useState(0);
  const [stands, setStands] = useState(true);
  useMotionValueEvent(at, 'change', (value) => {
    setHere(Math.max(0, Math.round(value)));
    setStands(Math.abs(value - Math.round(value)) < 0.2);
  });

  return (
    // The road keeps its length while he waits, only out of reach
    <div className={cn(choosing && 'h-dvh overflow-clip still:h-auto')}>
      <div
        ref={track}
        className="walk relative still:h-auto!"
        style={{ height: `calc(var(--step) * ${last} + 100dvh)` }}
      >
        {/* Where the page has to be scrolled to for each station */}
        {stations.map(({ id }, index) => (
          <div
            key={id}
            id={id}
            className="walk-stop absolute still:hidden"
            style={{ top: `calc(var(--step) * ${index})` }}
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
              <Station
                key={station.id}
                station={station}
                index={index}
                at={at}
                here={index === here}
                speaks={index === here && stands}
                choosing={choosing}
              />
            ))}
            <AnimatePresence initial={false}>{choosing && <Versions />}</AnimatePresence>
          </motion.div>
          <div className="walk-header absolute inset-x-0 top-0 px-(--pad) still:hidden">
            {header(here > 0)}
          </div>
          {!choosing && <RouteBar at={at} here={stations[here].id} />}
        </div>
      </div>
    </div>
  );
};
