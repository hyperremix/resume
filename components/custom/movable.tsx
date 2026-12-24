import { cn } from '@/lib/utils';
import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import {
  createContext,
  PointerEvent,
  ReactNode,
  RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useStill } from './use-still';

// Loose pieces of paper on a board. Anything in a Movable can be picked up and put down somewhere else on it.
const BoardContext = createContext<{
  board: RefObject<HTMLElement | null>;
  // Ways home, in the order the pieces lie on the page
  pieces: RefObject<Set<(order: number) => void>>;
  untidy: boolean;
  setUntidy: (untidy: boolean) => void;
  // The piece picked up last lies on top
  nextLayer: () => number;
} | null>(null);

const useBoard = () => {
  const board = useContext(BoardContext);
  if (!board) throw new Error('Movable pieces need a Board around them');
  return board;
};

export const Board = ({ className, children }: { className?: string; children: ReactNode }) => {
  const board = useRef<HTMLElement>(null);
  const pieces = useRef(new Set<(order: number) => void>());
  const layer = useRef(1);
  const [untidy, setUntidy] = useState(false);

  // A narrower page has a different layout, where the old spots may not even exist
  useEffect(() => {
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      [...pieces.current].forEach((goHome) => goHome(0));
      setUntidy(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <BoardContext.Provider
      value={{ board, pieces, untidy, setUntidy, nextLayer: () => ++layer.current }}
    >
      <section ref={board} className={cn('relative isolate', className)}>
        {children}
      </section>
    </BoardContext.Provider>
  );
};

export const useTidyUp = () => {
  const { pieces, untidy, setUntidy } = useBoard();
  return {
    untidy,
    tidyUp: () => {
      [...pieces.current].forEach((goHome, order) => goHome(order));
      setUntidy(false);
    },
  };
};

const clamp = (limit: number, value: number) => Math.max(-limit, Math.min(limit, value));

// How long a finger has to rest on a piece before it comes off the page. Anything shorter is a tap or a scroll.
const HOLD = 180;

export const Movable = ({
  tilt,
  floppy = false,
  className,
  children,
}: {
  tilt: number;
  // Stuck along its top edge only, so the rest of it folds up
  floppy?: boolean;
  className?: string;
  children: ReactNode;
}) => {
  const { board, pieces, setUntidy, nextLayer } = useBoard();
  const still = useStill();
  const controls = useDragControls();
  const ref = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const dragged = useRef(false);
  const [isHeld, setIsHeld] = useState(false);
  const [layer, setLayer] = useState(1);
  const [bounds, setBounds] = useState({ left: 0, right: 0, top: 0, bottom: 0 });

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const speedX = useVelocity(x);
  const speedY = useVelocity(y);
  // 0 is flat on the page, 1 is in the hand
  const lift = useSpring(0, { stiffness: 480, damping: 20 });
  const rest = useSpring(tilt, { stiffness: 240, damping: 13 });
  // Held by its top edge, paper trails behind the hand and swings out when the hand stops
  const swing = useSpring(
    useTransform(speedX, (speed) => (still ? 0 : clamp(20, speed / 45))),
    { stiffness: 170, damping: 9 },
  );
  const fold = useSpring(
    useTransform(() =>
      floppy && !still ? lift.get() * 16 + clamp(34, -speedY.get() / 28) * lift.get() : 0,
    ),
    { stiffness: 260, damping: 14 },
  );
  const rotate = useTransform(() => rest.get() + swing.get());
  const scale = useTransform(lift, [0, 1], [1, 1.07]);
  const filter = useTransform(lift, (height) => {
    const up = Math.max(0, height);
    return `drop-shadow(0 ${1 + up * 14}px ${1.5 + up * 13}px rgb(20 24 22 / ${0.26 - up * 0.04}))`;
  });

  useEffect(() => {
    const all = pieces.current;
    const goHome = (order: number) => {
      rest.set(tilt);
      if (still) {
        x.jump(0);
        y.jump(0);
        setLayer(1);
        return;
      }
      const spring = { type: 'spring', stiffness: 110, damping: 15, delay: order * 0.045 } as const;
      animate(x, 0, spring);
      // Back in the original order too, unless someone caught it on the way
      animate(y, 0, spring).then(() => !held.current && setLayer(1));
    };
    all.add(goHome);
    return () => {
      all.delete(goHome);
    };
  }, [pieces, rest, still, tilt, x, y]);

  // Once a piece is in the hand, the finger moves it and no longer the page
  useEffect(() => {
    const element = ref.current;
    const keepPageStill = (event: Event) => held.current && event.preventDefault();
    element?.addEventListener('touchmove', keepPageStill, { passive: false });
    element?.addEventListener('contextmenu', keepPageStill);
    return () => {
      element?.removeEventListener('touchmove', keepPageStill);
      element?.removeEventListener('contextmenu', keepPageStill);
    };
  }, []);

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary || !ref.current || !board.current) return;
    const { nativeEvent } = event;
    const touch = event.pointerType === 'touch';
    const piece = ref.current.getBoundingClientRect();
    const area = board.current.getBoundingClientRect();
    dragged.current = false;
    setBounds({
      left: area.left - piece.left + x.get(),
      right: area.right - piece.right + x.get(),
      top: area.top - piece.top + y.get(),
      bottom: area.bottom - piece.bottom + y.get(),
    });

    const pickUp = () => {
      held.current = true;
      // A finger that waited for the piece to come loose did not mean to open a link
      dragged.current = touch;
      setIsHeld(true);
      setLayer(nextLayer());
      lift.set(1);
      controls.start(nativeEvent);
    };
    const timer = touch ? setTimeout(pickUp, HOLD) : undefined;
    const onMove = (move: globalThis.PointerEvent) => {
      if (Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY) > 8)
        clearTimeout(timer);
    };
    const letGo = () => {
      clearTimeout(timer);
      held.current = false;
      setIsHeld(false);
      lift.set(0);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', letGo);
      window.removeEventListener('pointercancel', letGo);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', letGo);
    window.addEventListener('pointercancel', letGo);
    if (!touch) pickUp();
  };

  return (
    <motion.div
      ref={ref}
      drag
      dragListener={false}
      dragControls={controls}
      dragConstraints={bounds}
      dragElastic={0.08}
      dragMomentum={!still}
      dragTransition={{ power: 0.07, timeConstant: 110 }}
      onDragStart={() => {
        dragged.current = true;
        setUntidy(true);
      }}
      // Nobody puts a piece of paper back at quite the same angle
      onDragEnd={() => rest.set(tilt + (Math.random() - 0.5) * 9)}
      onPointerDown={onPointerDown}
      onPointerEnter={(event) => event.pointerType === 'mouse' && !held.current && lift.set(0.28)}
      onPointerLeave={() => !held.current && lift.set(0)}
      onClickCapture={(event) => dragged.current && event.preventDefault()}
      data-held={isHeld || undefined}
      className={cn(
        'group/piece relative w-fit origin-top cursor-grab select-none data-held:cursor-grabbing [&_*]:[-webkit-touch-callout:none]',
        className,
      )}
      style={{ x, y, rotate, zIndex: layer }}
    >
      <motion.div
        className="origin-top"
        style={{ scale, filter, rotateX: fold, transformPerspective: 500 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};
