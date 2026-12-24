import { useStill } from '@/components/custom/use-still';
import { translations } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@tanstack/react-router';
import { MotionValue, useMotionValueEvent } from 'motion/react';
import { MouseEvent, ReactNode, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';
import { CvSheet, PrintSheet } from './sheets';
import { WAITING } from './stations';

// The page that opens grows out of the sheet that was picked
const unfold = (event: MouseEvent) => {
  const sheet = event.currentTarget.querySelector('.walk-sheet')!.getBoundingClientRect();
  const { style, clientWidth, clientHeight } = document.documentElement;
  // Small enough to look like the sheet, large enough to cover all of it
  const scale = Math.max(sheet.width / clientWidth, sheet.height / clientHeight);
  const [cutX, cutY] = [clientWidth - sheet.width / scale, clientHeight - sheet.height / scale];
  style.setProperty('--sheet-at', `${sheet.left - (cutX / 2) * scale}px, ${sheet.top}px`);
  style.setProperty('--sheet-scale', String(scale));
  style.setProperty('--sheet-cut', `0 ${cutX / 2}px ${cutY}px`);
};

// Three things stand on the road, each about as tall as he is: himself, his CV and a printout of it
export const Versions = ({
  at,
  waits,
  onWalk,
}: {
  at: MotionValue<number>;
  waits: boolean;
  // Sets him off where the walk is already the page the visitor is on
  onWalk?: () => void;
}) => {
  const t = useTranslations();
  const locale = useLocale();
  const still = useStill();
  const { walk, cv, pdf } = translations.home.versions;
  // He walks past the sheets before they go
  const [gone, setGone] = useState(!waits);
  useMotionValueEvent(at, 'change', (value) => setGone(value > WAITING / 3));
  const opening = {
    params: { locale },
    onClick: unfold,
    viewTransition: !still && { types: ['unfold'] },
    className: 'walk-version',
  };

  return (
    <nav
      aria-label={t(translations.home.choose)}
      // Without the journey the stations stack, and this one belongs to the choice
      className={cn(
        'absolute inset-y-0 w-[100cqw] transition-opacity duration-400 still:static still:w-auto',
        gone && 'opacity-0',
        !waits && 'still:hidden',
      )}
      style={{ left: `calc(var(--scene) * ${WAITING})` }}
      inert={!waits}
    >
      <ul className="walk-versions">
        <li>
          <Link
            to="/$locale/walk"
            params={{ locale }}
            resetScroll={false}
            onClick={(event) => {
              if (!onWalk) return;
              event.preventDefault();
              onWalk();
            }}
            className="walk-version"
          >
            {/* His place: the world behind the text puts him here */}
            <span aria-hidden className="walk-thing h-[calc(var(--metre)*1.9)]" />
            <Plate {...walk} />
          </Link>
        </li>
        <li>
          <Link to="/$locale/cv" {...opening}>
            <Stand>
              <CvSheet />
            </Stand>
            <Plate {...cv} />
          </Link>
        </li>
        <li>
          <Link to="/$locale/pdf" {...opening}>
            <Stand>
              <PrintSheet />
            </Stand>
            <Plate {...pdf} />
          </Link>
        </li>
      </ul>
    </nav>
  );
};

// A slotted block of beech, like the ones that hold the cards of a board game
const Stand = ({ children }: { children: ReactNode }) => (
  <span aria-hidden className="walk-thing walk-stand">
    {children}
  </span>
);

const Plate = ({ title, text }: { title: string; text: string }) => {
  const t = useTranslations();

  return (
    <span className="walk-plate">
      <span className="block font-semibold text-balance">{t(title)}</span>
      <span className="block text-[0.84em] text-balance">{t(text)}</span>
    </span>
  );
};
