import { Accordion, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { experiences as allExperiences } from '@/experience';
import { TExperience } from '@/experience/TExperience';
import { translations } from '@/i18n';
import { cn } from '@/lib/utils';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { Link, useLocation } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { ReactNode, useRef, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'use-intl';
import { ExperienceBody } from './experience-body';
import { experienceUsesSkill, useHighlight } from './highlight';
import { Arrow, Circle, Handwriting, Tick, Underline } from './pen';
import { Duration, MonthRange } from './period';
import { useStill } from './use-still';

type Props = {
  experiences: TExperience[];
  nested?: boolean;
};

// Counting the entries marked the same way gives each of them its own drawing: a circle,
// or an underline and an arrow
const entries = allExperiences.flatMap((experience) => [
  experience,
  ...(experience.subExperiences ?? []),
]);
const circled = entries.filter(({ note }) => note.on === 'duration');
const underlined = entries.filter(({ note }) => note.on !== 'duration');

export const ExperienceList = ({ experiences, nested = false }: Props) => {
  const [open, setOpen] = useState<string[]>([]);

  return (
    <Accordion
      type="multiple"
      value={open}
      onValueChange={setOpen}
      className={
        nested ? 'mt-6 border-l border-rule pl-5 sm:pl-6 lg:ml-40' : 'border-t border-rule'
      }
    >
      {experiences.map((experience, index) => (
        <ExperienceItem
          key={experience.slug}
          experience={experience}
          index={index}
          nested={nested}
          open={open.includes(experience.slug)}
        />
      ))}
    </Accordion>
  );
};

const hasDetails = ({ companyDescription, roles, skills }: TExperience) =>
  Boolean(companyDescription || skills?.length || roles?.some((role) => role.description?.length));

// The URL hash is not part of the server render, so anything keyed on it waits for the client
const useIsClient = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

const ExperienceItem = ({
  experience,
  index,
  nested,
  open,
}: {
  experience: TExperience;
  index: number;
  nested: boolean;
  open: boolean;
}) => {
  const t = useTranslations();
  const locale = useLocale();
  const { hash } = useLocation();
  const isClient = useIsClient();
  const { activeSkill, hoverExperience } = useHighlight();
  const itemRef = useRef<HTMLDivElement>(null);
  const entryRef = useRef<HTMLDivElement>(null);
  const still = useStill();
  // Ink stays: once a note has been written it is not taken back
  const reached = useInView(entryRef, { once: true, margin: '0px 0px -26% 0px' });
  const inked = reached || still;
  const at = (seconds: number) => (still ? 0 : seconds);

  const { slug, title, note, icon, roles, from, to, projectDescription, subExperiences } =
    experience;
  const expandable = hasDetails(experience);
  // Arrived here through a deep link, for example the back link on the experience's own page
  const landed = isClient && hash === slug;
  const matches = activeSkill !== null && experienceUsesSkill(experience, activeSkill);
  const dimClass = cn(
    'transition-opacity duration-300',
    activeSkill !== null && !matches && 'opacity-35',
  );

  // Once the content has grown, make sure it is actually on screen
  const revealOpened = () => {
    if (!open) return;
    itemRef.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  };

  const isCircled = note.on === 'duration';
  const variant = (isCircled ? circled : underlined).indexOf(experience);
  // The first underline is taken by the headline
  const underline = (part: typeof note.on, children: ReactNode) =>
    note.on === part ? (
      <Underline inked={inked} variant={variant + 1}>
        {children}
      </Underline>
    ) : (
      children
    );

  const heading = (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center text-4xl">
        {icon}
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            'block font-serif leading-tight',
            nested ? 'text-lg' : 'text-xl sm:text-2xl',
          )}
        >
          {underline('title', t(title))}
          <span className="relative">
            <Tick inked={matches} className="absolute bottom-0 left-2 text-[1.15em]" />
          </span>
        </span>
        {roles && (
          <span className="mt-1 block font-sans text-sm text-muted">
            {underline('role', roles.map((role) => t(role.title)).join(', '))}
          </span>
        )}
      </span>
    </span>
  );

  return (
    <AccordionItem
      ref={itemRef}
      value={slug}
      id={slug}
      className={cn('relative scroll-mt-20', nested && 'last:border-b-0')}
    >
      {/* Over the row, not behind it, or the paper covering an unfinished underline would show */}
      {landed && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -inset-x-3 rounded-[3px] bg-accent/10"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.2, delay: 0.4 }}
        />
      )}
      <div
        ref={entryRef}
        className={cn(
          'md:grid md:grid-cols-[8.5rem_minmax(0,1fr)_13.5rem] md:gap-x-6 lg:grid-cols-[8.5rem_minmax(0,1fr)_17rem]',
          nested ? 'py-5' : 'py-7',
          dimClass,
        )}
        onMouseEnter={() => hoverExperience(experience)}
        onMouseLeave={() => hoverExperience(null)}
      >
        <p className="mb-2 font-sans text-sm text-muted tabular-nums md:mb-0 md:pt-1.5">
          <MonthRange from={from} to={to} />
          <span className="md:hidden">, </span>
          <span className="md:mt-1 md:block">
            {isCircled ? (
              <span className="max-md:ml-3.5">
                <Circle inked={inked} variant={variant}>
                  <Duration from={from} to={to} />
                </Circle>
              </span>
            ) : (
              <Duration from={from} to={to} />
            )}
          </span>
        </p>

        {expandable ? (
          <AccordionTrigger
            className="w-full py-0"
            // The panel is unmounted while closed, so there is nothing for aria-controls to point at
            {...(!open && { 'aria-controls': undefined })}
          >
            {heading}
          </AccordionTrigger>
        ) : (
          <h3>{heading}</h3>
        )}

        {/* In the margin where there is one, under the title where there is not */}
        <p className="mt-2 flex items-start gap-2 pl-12 md:mt-0 md:pl-0">
          {/* A circled date is on the far side of the row, too far for an arrow */}
          {!isCircled && (
            <Arrow
              inked={inked}
              at={at(0.4)}
              variant={variant}
              className="max-lg:w-10 max-md:rotate-[38deg]"
            />
          )}
          <Handwriting
            lines={t(note.text).split('\n')}
            inked={inked}
            at={at(isCircled ? 0.6 : 0.8)}
            className={cn(
              'max-lg:text-[1.05rem]',
              index % 2 ? 'rotate-[-1.5deg]' : 'rotate-[-3deg]',
            )}
          />
        </p>

        <div className="min-w-0 sm:pl-12 md:col-span-2 md:col-start-2">
          {/* Employer chapters show their summary up front; nested projects keep it for the expanded view so the list stays scannable */}
          {projectDescription && !nested && (
            <p className="mt-3 max-w-prose">{t(projectDescription)}</p>
          )}
          <AnimatePresence initial={false}>
            {expandable && open && (
              <AccordionPrimitive.Content forceMount asChild>
                <motion.div
                  className="overflow-hidden"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  onAnimationComplete={revealOpened}
                >
                  <div className="pt-5 pb-2">
                    {projectDescription && nested && (
                      <p className="mb-6 max-w-prose">{t(projectDescription)}</p>
                    )}
                    <ExperienceBody experience={experience} roleHeading="h4" />
                    <Link
                      to="/$locale/experiences/$slug"
                      params={{ locale, slug }}
                      className="mt-6 inline-flex items-center gap-1 font-sans text-sm text-muted hover:text-ink touch:min-h-11"
                    >
                      {t(translations.experience.openPage)}
                      <ArrowUpRight aria-hidden className="size-4" />
                    </Link>
                  </div>
                </motion.div>
              </AccordionPrimitive.Content>
            )}
          </AnimatePresence>
        </div>
      </div>
      {subExperiences && <ExperienceList experiences={subExperiences} nested />}
    </AccordionItem>
  );
};
