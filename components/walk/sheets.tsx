import { Handwriting } from '@/components/custom/pen';
import { MonthRange } from '@/components/custom/period';
import { ProfilePicture } from '@/components/custom/profile-picture';
import { experiences, experiencesWithPage, topSkills } from '@/experience';
import { translations } from '@/i18n';
import { languages } from '@/language/languages';
import { useTranslations } from 'use-intl';

// The CV and its printout in miniature. Everything on a sheet is measured in its width, so it stays the same picture
// at any size. Paper keeps its colours at night, so both sheets bring their own ink.

export const CvSheet = () => {
  const t = useTranslations();

  return (
    <div className="walk-sheet bg-[#fbfaf5] font-serif text-[#1f2422] [--accent:#8c2f3f] [--muted:#5f6763] [--rule:#d2d6d1] [--sans:'Hanken_Grotesk_Variable'] [--serif:'Literata_Variable']">
      <div className="absolute inset-0 px-[7cqw] pt-[8cqw]">
        <p className="font-serif text-[10cqw] leading-[1.05]">
          {t(translations.name)
            .split(' ')
            .map((part) => (
              <span key={part} className="block">
                {part}
              </span>
            ))}
        </p>
        <div className="absolute top-[7cqw] right-[8cqw] w-[25cqw] rotate-[5deg] bg-white p-[1.6cqw] pb-[4cqw] shadow-[0_0.6cqw_2cqw_rgb(0_0_0/0.3)]">
          <ProfilePicture size={20} className="w-full rounded-none!" />
        </div>
        <p className="mt-[3cqw] line-clamp-3 w-[50cqw] text-[3.4cqw] leading-[1.45] text-muted">
          {t(translations.elevatorPitch)}
        </p>
        <ul className="mt-[7cqw]">
          {experiences.slice(0, 4).map(({ slug, title, from, to }) => (
            <li key={slug} className="h-[20cqw] border-t-[0.5cqw] border-rule pt-[3.4cqw]">
              <p className="text-[7cqw] leading-none">{t(title)}</p>
              <p className="mt-[3.4cqw] font-sans text-[3.4cqw] leading-none text-muted">
                <MonthRange from={from} to={to} />
              </p>
            </li>
          ))}
        </ul>
      </div>
      <Handwriting
        inked
        lines={[t(translations.home.me)]}
        className="absolute top-[38cqw] right-[15cqw] rotate-[-6deg] text-[9cqw]"
      />
      <Handwriting
        inked
        lines={t(translations.experience.note.netlight).split('\n')}
        className="absolute top-[74.5cqw] left-[49cqw] rotate-[-3deg] text-[6.8cqw] leading-[1.2]"
      />
      <Handwriting
        inked
        lines={t(translations.experience.note.CDON2013).split('\n')}
        className="absolute top-[115cqw] left-[42cqw] rotate-[-2deg] text-[6.6cqw] leading-[1.2]"
      />
      <svg viewBox="0 0 100 141" className="absolute inset-0 size-full overflow-visible">
        <g fill="none" stroke="var(--accent)" strokeWidth="1.1" strokeLinecap="round">
          <path d="M7 66.4C14 65 22 65 31 65.4C22 66.2 15 66.8 10 67.8" />
          <path d="M47 80.4C44 78.6 41 78.6 37.6 80.8M41 77.8L37 81.2L41.4 83.6" />
          <path d="M7 106C14 102.6 16 107.6 23 105.4S32 107.6 39 105.4S50 107 62 104.8" />
        </g>
      </svg>
    </div>
  );
};

export const PrintSheet = () => {
  const t = useTranslations();

  return (
    <div className="walk-sheet bg-white text-[#1c2a4d] [--muted:#55607d] [--rule:#ccd6dc]">
      <div className="absolute inset-0 overflow-hidden px-[7cqw] pt-[7cqw]">
        <div className="flex items-start justify-between border-b-[0.4cqw] border-rule pb-[3.5cqw]">
          <div className="w-[67cqw]">
            <p className="font-serif text-[6.6cqw] leading-none whitespace-nowrap">
              {t(translations.name)}
            </p>
            <p className="mt-[1.5cqw] text-[2.9cqw] leading-tight text-muted">
              {t(translations.role)}
            </p>
            <p className="mt-[1.8cqw] line-clamp-3 text-[2.5cqw] leading-[1.4]">
              {t(translations.elevatorPitch)}
            </p>
          </div>
          <ProfilePicture size={20} className="size-[16cqw]" />
        </div>
        <div className="mt-[3cqw] grid grid-cols-[2fr_1fr] gap-x-[5cqw]">
          <div>
            <SheetHeading>{t(translations.pdf.topSkillsHeader)}</SheetHeading>
            <ul className="mt-[1.2cqw] grid grid-flow-col grid-rows-5 text-[2.5cqw] leading-[1.5]">
              {topSkills.map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          </div>
          <div>
            <SheetHeading>{t(translations.pdf.languagesHeader)}</SheetHeading>
            <ul className="mt-[1.2cqw] text-[2.5cqw] leading-[1.5]">
              {Object.entries(languages).map(([key, { name }]) => (
                <li key={key}>{t(name)}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-[3cqw]">
          <SheetHeading>{t(translations.pdf.experiencesHeader)}</SheetHeading>
          {experiencesWithPage
            .slice(0, 6)
            .map(({ slug, title, from, to, projectDescription, roles }) => (
              <div key={slug} className="mt-[2.2cqw]">
                <div className="flex items-baseline justify-between">
                  <p className="font-serif text-[3.4cqw] leading-tight">{t(title)}</p>
                  <p className="text-[2.3cqw] text-muted">
                    <MonthRange from={from} to={to} />
                  </p>
                </div>
                <p className="line-clamp-6 text-[2.4cqw] leading-[1.45]">
                  {(roles?.[0]?.description ?? [projectDescription])
                    .map((paragraph) => paragraph && t(paragraph))
                    .join(' ')}
                </p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

const SheetHeading = ({ children }: { children: string }) => (
  <p className="border-b-[0.4cqw] border-rule pb-[0.8cqw] font-serif text-[3.1cqw] leading-tight">
    {children}
  </p>
);
