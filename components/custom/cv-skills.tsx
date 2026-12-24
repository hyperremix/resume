import { translations } from '@/i18n';
import { useTranslations } from 'use-intl';
import { experienceUsesSkill, useHighlight } from './highlight';
import { SkillsSection } from './skills-section';

// Picking a skill dims every entry of the list above that did without it
export const CvSkills = () => {
  const t = useTranslations();
  const { pinnedSkill, activeSkill, hoveredExperience, clear, skillProps } = useHighlight();

  return (
    <SkillsSection
      lead={
        <p className="mt-3 max-w-prose pb-2 text-muted" aria-live="polite">
          {pinnedSkill ? (
            <>
              {t(translations.home.skillFilter, { skill: pinnedSkill })}{' '}
              <button
                type="button"
                onClick={clear}
                className="underline decoration-rule underline-offset-4 hover:text-ink touch:-my-3 touch:inline-flex touch:min-h-11 touch:items-center"
              >
                {t(translations.home.clearFilter)}
              </button>
            </>
          ) : (
            t(translations.home.skillsLead)
          )}
        </p>
      }
      stateOf={(skill) => ({
        active: activeSkill === skill,
        lit: hoveredExperience ? experienceUsesSkill(hoveredExperience, skill) : false,
        props: skillProps(skill),
      })}
    />
  );
};
