import { useStill } from '@/components/custom/use-still';
import { translations } from '@/i18n';
import { Link } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { MouseEvent, ReactNode } from 'react';
import { useLocale, useTranslations } from 'use-intl';
import { CvSheet, PrintSheet } from './sheets';

// Where he waits while the visitor picks a version, counted in stations like everything on the road
export const WAITING = -0.7;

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
export const Versions = () => {
  const t = useTranslations();
  const locale = useLocale();
  const still = useStill();
  const { walk, cv, pdf } = translations.home.versions;
  const opening = {
    params: { locale },
    onClick: unfold,
    viewTransition: !still && { types: ['unfold'] },
    className: 'walk-version',
  };

  return (
    <motion.nav
      aria-label={t(translations.home.choose)}
      className="absolute inset-y-0 w-[100cqw] still:static still:w-auto still:transform-none!"
      style={{ left: `calc(var(--scene) * ${WAITING})` }}
      // He walks past the sheets before they go. The plates make room for the bar with the stations.
      exit="gone"
      variants={{
        gone: {
          opacity: 0,
          pointerEvents: 'none',
          transition: still ? { duration: 0 } : { delay: 0.9, duration: 0.4 },
        },
      }}
    >
      <ul className="walk-versions">
        <li>
          <Link to="/$locale/walk" params={{ locale }} className="walk-version">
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
    </motion.nav>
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
    <motion.span
      className="walk-plate"
      variants={{ gone: { opacity: 0, transition: { duration: 0.2 } } }}
    >
      <span className="block font-semibold text-balance">{t(title)}</span>
      <span className="block text-[0.84em] text-balance">{t(text)}</span>
    </motion.span>
  );
};
