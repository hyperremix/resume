import { ContactList } from '@/components/custom/contact-list';
import { MonthRange } from '@/components/custom/period';
import { ProfilePicture } from '@/components/custom/profile-picture';
import { experiences, getMonthsWithSkill, topSkills } from '@/experience';
import { LundUniversityExperience } from '@/experience/experiences/LundUniversityExperience';
import { TExperience } from '@/experience/TExperience';
import { translations } from '@/i18n';
import { languages } from '@/language/languages';
import { cn } from '@/lib/utils';
import { pdfSocialMediaLinks } from '@/link/socialMediaLinks';
import { skillConfig } from '@/skill/skillConfig';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

export const Route = createFileRoute('/$locale/pdf')({
  component: Pdf,
});

const workExperiences = experiences.filter((experience) => experience !== LundUniversityExperience);

function Pdf() {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <div className="light-only min-h-screen bg-paper text-ink">
      <main className="mx-auto max-w-[210mm] px-6 py-6 print:max-w-none print:p-0">
        <div className="mb-8 flex gap-5 font-sans text-sm print:hidden">
          <Link
            to="/$locale"
            params={{ locale }}
            className="text-muted hover:text-ink touch:flex touch:min-h-11 touch:items-center"
          >
            {t(translations.pdf.back)}
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="text-muted hover:text-ink touch:min-h-11 touch:min-w-11"
          >
            {t(translations.pdf.print)}
          </button>
        </div>

        <header className="flex items-start justify-between gap-6 border-b border-rule pb-5">
          <div>
            <h1 className="font-serif text-3xl leading-tight">{t(translations.name)}</h1>
            <p className="mt-1 font-sans text-sm text-muted">{t(translations.role)}</p>
            <p className="mt-3 max-w-prose text-pretty text-sm leading-relaxed">
              {t(translations.elevatorPitch)}
            </p>
          </div>
          <ProfilePicture size={22} className="size-[88px] shrink-0" />
        </header>

        <ContactList
          links={pdfSocialMediaLinks}
          className="flex flex-wrap gap-x-5 gap-y-1 border-b border-rule py-3 text-xs"
        />

        <div className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-[2fr_1fr]">
          <section>
            <PdfHeading>{t(translations.pdf.topSkillsHeader)}</PdfHeading>
            {/* From tablet width in two columns: leading people first, then technology */}
            <ul className="mt-2 grid gap-x-6 gap-y-1 font-sans text-sm sm:grid-flow-col sm:grid-rows-5">
              {topSkills.map((skill) => (
                <li key={skill} className="flex items-center gap-2">
                  {skillConfig[skill].icon && (
                    <span aria-hidden className="flex shrink-0 text-base">
                      {skillConfig[skill].icon}
                    </span>
                  )}
                  <span>
                    {skill}{' '}
                    <span className="whitespace-nowrap text-muted">
                      {t(translations.skillYears, {
                        years: Math.round(getMonthsWithSkill(skill) / 12),
                      })}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <PdfHeading>{t(translations.pdf.languagesHeader)}</PdfHeading>
            <ul className="mt-2 flex flex-col gap-1 font-sans text-sm">
              {Object.entries(languages).map(([key, { icon, name, level }]) => (
                <li key={key} className="flex items-start gap-2">
                  <span aria-hidden className="mt-1 flex shrink-0">
                    {icon}
                  </span>
                  <span>
                    {t(name)} <span className="text-muted">{t(level)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <PdfHeading className="mt-4">{t(translations.pdf.experiencesHeader)}</PdfHeading>
        {workExperiences.map((experience) => (
          <PdfExperience key={experience.slug} experience={experience} />
        ))}

        <PdfHeading className="mt-4">{t(translations.pdf.educationHeader)}</PdfHeading>
        <PdfExperience experience={LundUniversityExperience} />
      </main>
    </div>
  );
}

const PdfHeading = ({ className, children }: { className?: string; children: string }) => (
  <h2 className={cn('border-b border-rule pb-1 font-serif text-lg', className)}>{children}</h2>
);

const PdfExperience = ({
  experience: { title, icon, from, to, roles, projectDescription, summary, subExperiences },
  nested = false,
}: {
  experience: TExperience;
  nested?: boolean;
}) => {
  const t = useTranslations();
  const details = roles?.flatMap((role) => role.description ?? []) ?? [];
  // The line about an employer says the same as the details, the one about a project does not
  const withProject = nested || !details.length;

  return (
    <article
      className={cn(summary ? 'mt-2' : 'mt-2.5', nested && 'ml-3 border-l border-rule pl-4')}
    >
      {/* Keep the heading with its first lines when a page breaks */}
      <div className={cn('break-inside-avoid', details.length && 'break-after-avoid')}>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="flex w-full items-baseline gap-2 font-serif text-base font-medium sm:w-auto">
            {icon && (
              <span aria-hidden className="flex shrink-0 self-center">
                {icon}
              </span>
            )}
            {t(title)}
          </h3>
          {roles && (
            <p className="font-sans text-xs text-muted">
              {roles.map((role) => t(role.title)).join(', ')}
            </p>
          )}
          <p className="font-sans text-xs text-muted tabular-nums sm:ml-auto">
            <MonthRange from={from} to={to} />
          </p>
        </div>
        {summary && <p className="mt-0.5 text-xs">{t(summary)}</p>}
        {!summary && withProject && projectDescription && (
          <p className="mt-1 text-sm">{t(projectDescription)}</p>
        )}
      </div>
      {!summary &&
        details.map((paragraph) => (
          <p key={paragraph} className="mt-1 text-xs leading-normal">
            {t(paragraph)}
          </p>
        ))}
      {subExperiences?.map((sub) => (
        <PdfExperience key={sub.slug} experience={sub} nested />
      ))}
    </article>
  );
};
