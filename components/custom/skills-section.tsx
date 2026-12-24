import {
  getAllSkills,
  getMonthsWithSkill,
  getSortedSkills,
  skillCovers,
  topSkills,
} from '@/experience';
import { TStation, stations } from '@/components/walk/stations';
import { translations } from '@/i18n';
import { cn } from '@/lib/utils';
import { Skill } from '@/skill/Skill';
import { SkillCategory } from '@/skill/SkillCategory';
import { skillConfig } from '@/skill/skillConfig';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

const monthsBySkill = new Map(getSortedSkills().map(({ skill, months }) => [skill, months]));

// Every skill from every experience, grouped by category, most experienced first within a group
const skillsByCategory = Object.values(SkillCategory)
  .map((category) => ({
    category,
    skills: getAllSkills()
      .filter((skill) => skillConfig[skill].category === category)
      .sort((a, b) => (monthsBySkill.get(b) ?? 0) - (monthsBySkill.get(a) ?? 0)),
  }))
  .filter(({ skills }) => skills.length > 0);

const stopsWith = (skill: Skill): TStation[] =>
  stations.filter(({ experience }) =>
    experience?.skills?.some((candidate) => skillCovers(skill, candidate)),
  );

type Choice = { skill: Skill; picked: boolean; onPick: () => void };

export const SkillsSection = () => {
  const t = useTranslations();
  const [picked, setPicked] = useState<Skill | null>(null);
  const choice = (skill: Skill): Choice => ({
    skill,
    picked: skill === picked,
    onPick: () => setPicked(skill === picked ? null : skill),
  });

  return (
    <section aria-labelledby="skills">
      <h2 id="skills" className="scroll-mt-8 font-serif text-3xl leading-tight sm:text-4xl">
        {t(translations.skillsHeader)}
      </h2>
      {/* Stays in view while the list below scrolls, so the answer is next to the question */}
      <div
        className={cn('-mx-2 mt-1 bg-paper px-2 py-2', picked && 'sticky top-0 z-10')}
        aria-live="polite"
      >
        {picked ? <Stops skill={picked} /> : <p>{t(translations.home.skillsLead)}</p>}
      </div>

      <h3 className="mt-8 font-serif text-xl">{t(translations.home.topSkillsHeader)}</h3>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
        {topSkills.map((skill) => (
          <li key={skill}>
            <TopSkillButton {...choice(skill)} />
          </li>
        ))}
      </ul>

      <h3 className="mt-14 font-serif text-xl">{t(translations.home.allSkillsHeader)}</h3>
      <dl className="mt-5 border-t border-rule">
        {skillsByCategory.map(({ category, skills }) => (
          <div
            key={category}
            className="border-b border-rule py-3 sm:grid sm:grid-cols-[8.5rem_1fr] sm:gap-x-6"
          >
            <dt className="mb-1 font-sans text-sm text-muted sm:mb-0 sm:pt-1.5">
              {t(translations.skillCategory[category])}
            </dt>
            <dd className="-ml-2 flex flex-wrap gap-1 touch:gap-y-0">
              {skills.map((skill) => (
                <SkillButton key={skill} {...choice(skill)} />
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

// Links that walk the page back to every stop where he used the skill
const Stops = ({ skill }: { skill: Skill }) => {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <p className="flex flex-wrap items-baseline gap-x-4 touch:items-center">
      {t(translations.home.skillFilter, { skill })}
      {stopsWith(skill).map(({ id, experience }) => (
        <Link
          key={id}
          to="/$locale"
          params={{ locale }}
          hash={id}
          hashScrollIntoView={{ behavior: 'smooth' }}
          activeProps={{}}
          className="font-semibold text-accent underline decoration-1 underline-offset-4 touch:inline-flex touch:min-h-11 touch:items-center"
        >
          {t(experience!.title)}
        </Link>
      ))}
    </p>
  );
};

const buttonStyle = (picked: boolean) =>
  cn(
    'rounded-lg border text-left font-sans transition-colors',
    picked ? 'border-accent bg-accent-soft' : 'border-transparent hover:border-rule',
  );

const SkillButton = ({ skill, picked, onPick }: Choice) => {
  const { icon } = skillConfig[skill];

  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onPick}
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-1 text-sm touch:min-h-11 touch:min-w-11',
        buttonStyle(picked),
      )}
    >
      {icon && (
        <span aria-hidden className="flex text-[1.1em]">
          {icon}
        </span>
      )}
      {skill}
    </button>
  );
};

const TopSkillButton = ({ skill, picked, onPick }: Choice) => {
  const t = useTranslations();
  const { icon } = skillConfig[skill];
  const years = Math.round(getMonthsWithSkill(skill) / 12);

  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onPick}
      className={cn(
        '-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 px-2 py-2',
        buttonStyle(picked),
      )}
    >
      {icon && (
        <span aria-hidden className="flex shrink-0 text-2xl">
          {icon}
        </span>
      )}
      <span className="leading-tight">
        <span className="block text-[15px]">{skill}</span>
        <span className="block text-sm text-muted">{t(translations.skillYears, { years })}</span>
      </span>
    </button>
  );
};
