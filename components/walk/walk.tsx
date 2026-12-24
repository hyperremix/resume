import { useStill } from '@/components/custom/use-still';
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react';
import { ReactNode, useRef, useState } from 'react';
import { RouteBar } from './route-bar';
import { Station } from './station';
import { stations } from './stations';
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
export const Walk = ({ header }: { header: (arrived: boolean) => ReactNode }) => {
  const track = useRef<HTMLDivElement>(null);
  const still = useStill();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 36,
    restDelta: 0.00001,
    skipInitialAnimation: true,
  });
  const at = useTransform(() =>
    still ? Math.round(scrollYProgress.get() * last) : linger(smooth.get() * last),
  );

  const [here, setHere] = useState(0);
  const [stands, setStands] = useState(true);
  useMotionValueEvent(at, 'change', (value) => {
    setHere(Math.round(value));
    setStands(Math.abs(value - Math.round(value)) < 0.2);
  });

  return (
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
          {stations.map((station, index) => (
            <Station
              key={station.id}
              station={station}
              index={index}
              at={at}
              here={index === here}
              speaks={index === here && stands}
            />
          ))}
        </motion.div>
        <div className="walk-header absolute inset-x-0 top-0 px-(--pad) still:hidden">
          {header(here > 0)}
        </div>
        <RouteBar at={at} here={stations[here].id} />
      </div>
    </div>
  );
};
