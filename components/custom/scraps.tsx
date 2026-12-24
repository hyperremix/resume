import { translations } from '@/i18n';
import { Language } from '@/language/Language';
import { languages } from '@/language/languages';
import { cn } from '@/lib/utils';
import { Link } from '@/link/Link';
import { CSSProperties, useId } from 'react';
import { useTranslations } from 'use-intl';
import { Movable, useTidyUp } from './movable';
import { Handwriting } from './pen';
import { ProfilePicture } from './profile-picture';

// The paper things on the hero. Paper keeps its own colours in dark mode, only a little dimmer, and so does its ink.
const paperInk = 'text-[#1f2422] [&_*]:decoration-[#1f2422]/30';

// A strip torn off the roll at both ends
const torn = {
  clipPath:
    'polygon(0 6%, 1.5% 22%, 0 38%, 2% 55%, .5% 72%, 1.8% 88%, .4% 100%, 99% 100%, 100% 84%, 98.4% 68%, 99.7% 50%, 98.2% 34%, 99.6% 18%, 98.6% 0)',
} satisfies CSSProperties;

export const PhotoPrint = ({ className }: { className?: string }) => {
  const t = useTranslations();

  return (
    <Movable tilt={-4} className={className}>
      <div className="relative bg-[#fbfaf5] p-[6%] pb-0 dark:bg-[#dcdad1]">
        {/* Tinted towards the accent; resolves to colour on hover, or once it is in the hand */}
        <ProfilePicture
          size={36}
          className="pointer-events-none w-full rounded-none! transition-[filter] duration-500 [filter:grayscale(1)_sepia(1)_hue-rotate(-50deg)_saturate(1.4)_brightness(0.95)] group-hover/piece:[filter:none] group-data-held/piece:[filter:none]"
        />
        <Handwriting
          inked
          lines={[t(translations.home.me)]}
          className="flex justify-center py-1 text-[1rem] text-[#8c2f3f] sm:text-[1.2rem]"
        />
        <span
          aria-hidden
          className="absolute -top-[7%] left-1/2 h-[13%] w-[42%] -translate-x-1/2 rotate-3 bg-[#dccf9f]/80"
          style={torn}
        />
      </div>
    </Movable>
  );
};

const notePaper = [
  'bg-[#f3e08f] dark:bg-[#d9c678]',
  'bg-[#f0c6c4] dark:bg-[#d3a5a4]',
  'bg-[#c9dccb] dark:bg-[#a7bfaa]',
];
const noteTilts = [-5, 2.5, -2];

export const StickyLink = ({ link, index }: { link: Link; index: number }) => {
  const t = useTranslations();
  const { href, icon, label, ariaLabel } = link;
  const split = label.lastIndexOf('/') + 1;

  return (
    <Movable tilt={noteTilts[index % noteTilts.length]} floppy>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={t(ariaLabel)}
        draggable={false}
        className={cn(
          'relative flex size-[clamp(6rem,calc((100vw-2.1rem)/3),7rem)] cursor-[inherit] flex-col p-2 [border-radius:1px_1px_26px_2px/1px_1px_5px_2px]',
          paperInk,
          notePaper[index % notePaper.length],
        )}
      >
        {/* The gummed edge at the top, and the light on the part that stands off the page */}
        <span
          aria-hidden
          className="absolute inset-0 rounded-[inherit] bg-linear-to-b from-black/8 from-0% via-transparent via-22% to-white/25"
        />
        <span
          aria-hidden
          className="relative flex flex-1 items-center justify-center text-[2.5rem]"
        >
          {icon}
        </span>
        <span className="relative">
          <span className="block font-sans text-[0.68rem] leading-tight opacity-75">
            {label.slice(0, split)}
          </span>
          <span className="block font-hand text-[1.05rem] leading-normal max-[380px]:text-[0.95rem] underline underline-offset-4">
            {label.slice(split)}
          </span>
        </span>
      </a>
    </Movable>
  );
};

// Every language says hello in the colours of its flag. The German one is how Hamburg does it, towards the stamp.
const greetings = {
  [Language.Swedish]: {
    lang: 'sv',
    text: 'Hej!',
    tilt: -4,
    size: [122, 106],
    // The part the words are centred on: without the tail, or the edge that the next one covers
    body: [116, 94],
    outline:
      'M61 6C96 4 116 18 116 46C116 74 98 87 63 88C57 88 51 88 46 87C41 94 32 99 20 100C27 94 30 88 29 83C13 77 6 65 6 46C6 19 26 8 61 6Z',
    className: 'text-[#f7d667] [--edge:#f7d667] [--fill:#2b659c]',
  },
  [Language.English]: {
    lang: 'en',
    text: 'Hello!',
    tilt: 3,
    size: [148, 118],
    body: [148, 101],
    outline:
      'M20 8C60 5 101 5 129 8C138 9 141 15 141 25C143 43 143 60 140 79C139 88 134 92 126 93L118 94C119 102 123 108 130 113C116 112 104 105 98 95C72 97 46 96 21 93C12 92 8 88 7 79C5 60 5 43 7 25C8 14 11 9 20 8Z',
    className: 'text-[#b3303c] [--edge:#2a3a74] [--fill:#fbfaf5]',
  },
  [Language.German]: {
    lang: 'de',
    text: 'Moin.',
    tilt: -2,
    size: [156, 100],
    body: [136, 95],
    outline:
      'M66 6C104 4 127 17 129 42C136 44 144 48 152 55C143 58 134 59 127 58C122 82 102 94 67 94C27 94 6 78 6 50C6 20 28 8 66 6Z',
    className: 'text-[#f2bf3f] [--margin:26px] [--edge:#c8373a] [--fill:#262422]',
  },
};

export const LanguageStickers = () => {
  const t = useTranslations();
  const id = useId();

  return (
    <ul
      aria-label={t(translations.home.languagesHeader)}
      className="flex w-[260px] shrink-0 flex-wrap"
    >
      {Object.values(Language).map((language) => {
        const { lang, text, tilt, size, body, outline, className } = greetings[language];
        const { name, level } = languages[language];
        return (
          <li key={language} className="last:-mt-6 last:ml-7 [&:nth-child(2)]:-ml-2.5">
            <Movable tilt={tilt}>
              <div
                className={cn('relative dark:brightness-90', className)}
                style={{ width: size[0], height: size[1] }}
              >
                {/* Cut out with a white margin, and printed with a thin line just inside the edge */}
                <svg
                  aria-hidden
                  viewBox={`0 0 ${size.join(' ')}`}
                  className="absolute inset-0 size-full overflow-visible"
                >
                  <clipPath id={id + lang}>
                    <path d={outline} />
                  </clipPath>
                  <path
                    d={outline}
                    fill="#fbfaf5"
                    stroke="#fbfaf5"
                    strokeWidth="9"
                    strokeLinejoin="round"
                  />
                  <g clipPath={`url(#${id + lang})`} fill="var(--fill)">
                    <path d={outline} stroke="var(--edge)" strokeWidth="8.5" />
                    <path d={outline} fill="none" stroke="var(--fill)" strokeWidth="5.5" />
                  </g>
                </svg>
                <div
                  className="relative flex flex-col justify-center px-(--margin,18px) text-center font-sans leading-tight"
                  style={{ width: body[0], height: body[1] }}
                >
                  {/* Says it a little louder once it is in the hand */}
                  <span
                    lang={lang}
                    className="font-serif text-[1.6rem] leading-none font-bold transition-transform duration-300 ease-[cubic-bezier(.3,2.4,.5,1)] group-data-held/piece:scale-115 group-data-held/piece:-rotate-6 motion-reduce:transition-none"
                  >
                    {text}
                  </span>
                  <span className="mt-0.5 text-[0.78rem]">{t(name)}</span>
                  <span className="text-[0.66rem] leading-[1.15]">{t(level)}</span>
                </div>
              </div>
            </Movable>
          </li>
        );
      })}
    </ul>
  );
};

// Perforated: a solid middle, and an edge with half a hole every ten pixels
const perforated = {
  mask: 'linear-gradient(#000 0 0) center / calc(100% - 9px) calc(100% - 9px) no-repeat, radial-gradient(circle 3.1px, #0000 94%, #000) -5px -5px / 10px 10px',
} satisfies CSSProperties;

export const HamburgStamp = () => {
  const t = useTranslations();
  const [city, country] = t(translations.locationLabel).split(', ');

  return (
    <Movable tilt={6}>
      <div
        className="relative h-[120px] w-[100px] bg-[#fbfaf5] p-[9px] text-[#8c2f3f] dark:bg-[#dcdad1]"
        style={perforated}
      >
        <div className="flex h-full flex-col border border-current/50 px-1 pt-1 pb-0.5">
          {/* The Elbphilharmonie: a brick warehouse, a wave of glass on top, and the harbour */}
          <svg
            aria-hidden
            viewBox="0 0 72 62"
            className="h-auto w-full"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M13 32V13C17 17 21 18 25 12C29 19 35 20 39 13C43 18 48 17 51 8C54 12 57 12 60 9V32Z"
              fill="currentColor"
              fillOpacity=".14"
            />
            <path
              d="M20 17V32M27 16V32M34 19V32M41 16V32M48 16V32M55 12V32M13 22H60M13 27H60"
              strokeWidth=".5"
            />
            <path d="M12 35H61V51H12Z" fill="currentColor" />
            <path
              d="M17 39H20M25 39H28M33 39H36M41 39H44M49 39H52M55 39H57M17 45H20M25 45H28M33 45H36M41 45H44M49 45H52M55 45H57"
              stroke="#fbfaf5"
              strokeWidth="1.6"
              strokeLinecap="butt"
            />
            <path d="M2 55C6 52 9 58 14 55S22 52 27 55S35 58 40 55S48 52 53 55S62 58 70 55M8 60C12 57 16 63 21 60S30 57 35 60S44 63 49 60S58 57 63 60" />
          </svg>
          <span className="mt-auto block font-serif text-[0.86rem] leading-none">{city}</span>
          <span className="mt-0.5 block font-sans text-[0.66rem] leading-tight">{country}</span>
        </div>
        {/* Cancelled */}
        <svg
          aria-hidden
          viewBox="0 0 100 120"
          className="absolute inset-0 size-full"
          fill="none"
          stroke="#1f2422"
          strokeOpacity=".42"
          strokeWidth="1.3"
        >
          <circle cx="88" cy="20" r="25" />
          <circle cx="88" cy="20" r="17" />
          <path d="M-4 9C6 4 12 14 22 9S38 4 48 9S58 13 63 11M-4 17C6 12 12 22 22 17S38 12 48 17S58 21 63 19M-4 25C6 20 12 30 22 25S38 20 48 25S58 29 64 27" />
        </svg>
      </div>
    </Movable>
  );
};

// Says that the pieces are loose, and once one has been moved, offers to put them back
export const BoardNote = ({ className }: { className?: string }) => {
  const t = useTranslations();
  const { untidy, tidyUp } = useTidyUp();

  return (
    // The way back stays on top, on a patch of page, so that a piece left lying here cannot bury it
    <div
      className={cn(
        'relative flex min-h-9 w-fit items-center touch:min-h-11',
        untidy && 'z-1000',
        className,
      )}
    >
      {untidy ? (
        <button
          type="button"
          onClick={tidyUp}
          className="-mx-2 cursor-pointer rounded-sm bg-paper px-2 touch:min-h-11"
        >
          <Handwriting inked lines={[t(translations.home.board.tidyUp)]} className="underline" />
        </button>
      ) : (
        <>
          <span className="touch:hidden">
            <Handwriting inked lines={[t(translations.home.board.loose)]} />
          </span>
          <span className="hidden touch:block">
            <Handwriting inked lines={[t(translations.home.board.hold)]} />
          </span>
        </>
      )}
    </div>
  );
};
