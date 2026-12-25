import { ExperienceBody } from '@/components/custom/experience-body';
import { PeriodDetail } from '@/components/custom/period';
import { ProfilePicture } from '@/components/custom/profile-picture';
import { TExperience } from '@/experience/TExperience';
import { translations } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, X } from 'lucide-react';
import { motion, MotionValue, useTransform } from 'motion/react';
import { FocusEvent, memo, useRef } from 'react';
import { useLocale, useTranslations } from 'use-intl';
import type { TStation } from './stations';

type Props = {
  station: TStation;
  index: number;
  at: MotionValue<number>;
  here: boolean;
  speaks: boolean;
  waits: boolean;
};

// Where he does not stand on the road, his bubble hangs higher: in the van he talks through the roof, and the ferry has
// a deck
const HEIGHTS: Partial<Record<TStation['id'], string>> = {
  'ride-sharing': 'bottom-[calc(100%-var(--ground)+var(--metre)*2.42)]',
  crossing: 'bottom-[calc(100%-var(--ground)+var(--metre)*2.34+0.8rem)]',
};

export const Station = memo(({ station, index, at, here, speaks, waits }: Props) => {
  const { id, experience } = station;
  const t = useTranslations();
  const words = id === 'crossing' ? translations.home.crossing.note : experience?.note.text;
  // The text travels with the world, what he says stays with him
  const alongside = useTransform(
    at,
    (value) => `translateX(calc(var(--scene) * ${value - index}))`,
  );
  // His name is there before he is
  const ahead = useTransform(
    at,
    (value) => `translateX(calc(var(--scene) * ${Math.min(0, value)}))`,
  );

  // Tabbing to a button further down the road takes the page there
  const follow = (event: FocusEvent) => {
    if (!here && event.target.matches(':focus-visible')) {
      document.getElementById(id)?.scrollIntoView();
    }
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      onFocus={follow}
      className="absolute inset-y-0 still:relative still:left-0! still:px-(--pad) still:py-10"
      style={{ left: `calc(var(--scene) * ${index})` }}
    >
      <motion.div
        style={{ transform: index === 0 ? ahead : undefined }}
        className={cn(
          'walk-text absolute top-(--text-top) left-(--pad) w-(--text) transition-opacity duration-300 still:static still:transform-none! still:opacity-100',
          here ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        {id === 'start' && <Introduction id={id} waits={waits} />}
        {id === 'crossing' && (
          <>
            <h2 id={`${id}-title`} className={titleStyle}>
              {t(translations.home.crossing.title)}
            </h2>
            <p className={leadStyle}>{t(translations.home.crossing.text)}</p>
          </>
        )}
        {experience && <Chapter experience={experience} />}
      </motion.div>

      {words && (
        <motion.p
          style={{ transform: alongside }}
          className={cn(
            'walk-bubble absolute left-[calc(var(--rest)-1.4rem)] origin-[1.9rem_100%] transition-[opacity,scale] duration-200 still:static still:mt-4 still:transform-none! still:scale-100 still:opacity-100',
            HEIGHTS[id] ?? 'bottom-[calc(100%-var(--ground)+var(--metre)*1.84+0.8rem)]',
            speaks ? 'scale-100 opacity-100' : 'pointer-events-none scale-50 opacity-0',
          )}
        >
          {t(words)}
        </motion.p>
      )}
    </section>
  );
});
Station.displayName = 'Station';

const titleStyle =
  'font-serif text-[1.8em] leading-[1.06] text-balance wide:text-[2.3em] short:text-[1.7em]';
const leadStyle = 'mt-[0.5em] leading-[1.35] text-pretty wide:text-[1.08em]';

const Introduction = ({ id, waits }: { id: string; waits: boolean }) => {
  const t = useTranslations();

  return (
    <>
      <div className="flex items-center gap-[1em]">
        <ProfilePicture
          size={28}
          className="size-[4.8em] shrink-0 border-[0.2em] border-white wide:size-[5.6em] short:size-[4.4em]"
        />
        <div>
          <h1
            id={`${id}-title`}
            className="font-serif text-[1.9em] leading-none text-balance wide:text-[2.9em] short:text-[1.7em]"
          >
            {t(translations.name)}
          </h1>
          <p className="mt-[0.45em] leading-[1.3] font-medium text-pretty">
            {t(translations.role)}
          </p>
        </div>
      </div>
      <p className="mt-[0.8em] max-w-[34em] text-[1.2em] leading-[1.3] text-pretty wide:text-[1.35em] short:text-[1.1em]">
        {t.rich(translations.headline, { mark: (words) => words })}
      </p>
      <p className={cn('mt-[0.9em] font-semibold', !waits && 'still:hidden')}>
        {t(waits ? translations.home.choose : translations.home.start)}
      </p>
    </>
  );
};

const Chapter = ({ experience }: { experience: TExperience }) => {
  const t = useTranslations();
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const { slug, title, roles, from, to, projectDescription, companyDescription, skills } =
    experience;
  const role = roles?.map((role) => t(role.title)).join(', ');

  return (
    <div className="wide:grid wide:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] wide:gap-x-[2.5em] short:block">
      <div>
        <p className="leading-snug font-medium tabular-nums">
          <PeriodDetail from={from} to={to} />
        </p>
        <h2 id={`${slug}-title`} className={cn(titleStyle, 'mt-[0.12em]')}>
          {t(title)}
        </h2>
        {role && <p className="mt-[0.4em] leading-snug font-semibold text-pretty">{role}</p>}
      </div>
      <div>
        {projectDescription && (
          <p className={cn(leadStyle, 'wide:mt-0 short:mt-[0.5em]')}>{t(projectDescription)}</p>
        )}
        {(companyDescription || skills) && (
          <>
            <button
              type="button"
              onClick={() => dialog.current?.showModal()}
              aria-label={`${t(translations.experience.more)}: ${t(title)}`}
              className="walk-button mt-[0.8em] still:hidden"
            >
              {t(translations.experience.more)}
            </button>
            <dialog
              ref={dialog}
              aria-labelledby={`${slug}-dialog`}
              // A click next to the sheet lands on the dialog itself
              onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
              className="walk-dialog"
            >
              <div className="p-6 sm:p-9">
                <button
                  type="button"
                  onClick={() => dialog.current?.close()}
                  aria-label={t(translations.experience.close)}
                  className="float-right -mt-2 -mr-3 flex size-11 items-center justify-center rounded-full hover:bg-rule/60"
                >
                  <X aria-hidden className="size-5" />
                </button>
                <p className="text-sm text-muted tabular-nums">
                  <PeriodDetail from={from} to={to} />
                </p>
                <h2 id={`${slug}-dialog`} className="mt-1 font-serif text-3xl leading-tight">
                  {t(title)}
                </h2>
                {role && <p className="mt-1 font-semibold">{role}</p>}
                {projectDescription && <p className="mt-5 text-lg">{t(projectDescription)}</p>}
                <div className="mt-5">
                  <ExperienceBody experience={experience} roleHeading="h3" />
                </div>
                <Link
                  to="/$locale/experiences/$slug"
                  params={{ locale, slug }}
                  search={{ from: 'walk' }}
                  className="mt-6 inline-flex items-center gap-1 text-sm text-muted hover:text-ink touch:min-h-11"
                >
                  {t(translations.experience.openPage)}
                  <ArrowUpRight aria-hidden className="size-4" />
                </Link>
              </div>
            </dialog>
          </>
        )}
      </div>
    </div>
  );
};
