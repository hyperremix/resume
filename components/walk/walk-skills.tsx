import { SkillsSection } from '@/components/custom/skills-section';
import { skillCovers } from '@/experience';
import { translations } from '@/i18n';
import { cn } from '@/lib/utils';
import { Skill } from '@/skill/Skill';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';
import { stations } from './stations';

// Picking a skill points back to the stations where he used it
export const WalkSkills = () => {
  const t = useTranslations();
  const [picked, setPicked] = useState<Skill | null>(null);

  return (
    <SkillsSection
      lead={
        // Stays in view while the list below scrolls, so the answer is next to the question
        <div
          className={cn('-mx-2 mt-1 bg-paper px-2 py-2', picked && 'sticky top-0 z-10')}
          aria-live="polite"
        >
          {picked ? <Stops skill={picked} /> : <p>{t(translations.home.skillsLead)}</p>}
        </div>
      }
      stateOf={(skill) => ({
        active: skill === picked,
        props: {
          'aria-pressed': skill === picked,
          onClick: () => setPicked(skill === picked ? null : skill),
        },
      })}
    />
  );
};

const stopsWith = (skill: Skill) =>
  stations.filter(({ experience }) =>
    experience?.skills?.some((candidate) => skillCovers(skill, candidate)),
  );

// Links that walk the page back to every stop where he used the skill
const Stops = ({ skill }: { skill: Skill }) => {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <p className="flex flex-wrap items-baseline gap-x-4 touch:items-center">
      {t(translations.home.skillStops, { skill })}
      {stopsWith(skill).map(({ id, experience }) => (
        <Link
          key={id}
          to="/$locale/walk"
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
