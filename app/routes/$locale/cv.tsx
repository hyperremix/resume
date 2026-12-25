import { CvSkills } from '@/components/custom/cv-skills';
import { ExperienceList } from '@/components/custom/experience-list';
import { HighlightProvider } from '@/components/custom/highlight';
import { Board } from '@/components/custom/movable';
import { Handwriting, Tick, Underline } from '@/components/custom/pen';
import {
  BoardNote,
  HamburgStamp,
  LanguageStickers,
  PhotoPrint,
  StickyLink,
} from '@/components/custom/scraps';
import { SiteFooter } from '@/components/custom/site-footer';
import { SiteHeader } from '@/components/custom/site-header';
import { experiences } from '@/experience';
import { translations } from '@/i18n';
import { cn } from '@/lib/utils';
import { socialMediaLinks } from '@/link/socialMediaLinks';
import { createFileRoute } from '@tanstack/react-router';
import { useInView } from 'motion/react';
import { useRef } from 'react';
import { useTranslations } from 'use-intl';

export const Route = createFileRoute('/$locale/cv')({
  component: Cv,
});

// The CV on one page, with his notes in red pen
function Cv() {
  const t = useTranslations();

  return (
    <div className="red-pen mx-auto max-w-6xl px-5 sm:px-8">
      <SiteHeader />

      <HighlightProvider>
        <main>
          {/* Identity first on small screens, in a side column from tablet width; the statement spans both rows there */}
          <Board className="pt-6 pb-14 sm:pt-10 md:grid md:grid-cols-[1fr_15rem] md:grid-rows-[auto_1fr] md:gap-x-10 md:gap-y-8 lg:grid-cols-[1fr_20.5rem] lg:gap-x-14">
            <aside className="flex items-center gap-5 md:col-start-2 md:row-start-1 md:pt-2">
              <PhotoPrint className="w-24 shrink-0 lg:w-36" />
              <div>
                <p className="font-serif text-lg leading-snug">{t(translations.name)}</p>
                <p className="mt-0.5 font-sans text-sm text-muted">{t(translations.role)}</p>
              </div>
            </aside>

            <div className="mt-8 md:col-start-1 md:row-span-2 md:row-start-1 md:mt-0">
              <h1 className="max-w-[26ch] text-pretty font-serif text-3xl leading-[1.15] sm:text-4xl sm:leading-[1.12] lg:text-5xl">
                {t.rich(translations.headline, {
                  mark: (words) => (
                    <Underline inked variant={0}>
                      {words}
                    </Underline>
                  ),
                })}
              </h1>
              <ul className="mt-6 flex rotate-[-1deg] flex-wrap gap-x-4 gap-y-1 sm:mt-7">
                {Object.values(translations.home.jobs).map((job) => (
                  <li key={job} className="flex items-center gap-1.5">
                    <Tick inked className="text-xl" />
                    <Handwriting inked lines={[t(job)]} />
                  </li>
                ))}
              </ul>
              <p className="mt-6 max-w-prose text-pretty leading-relaxed sm:mt-7 sm:text-lg">
                {t(translations.elevatorPitch)}
              </p>
            </div>

            <div className="relative mt-10 md:col-start-2 md:row-start-2 md:mt-0 md:self-start">
              {/* Three notes in a row, or two and two with the stamp where the column is narrow */}
              <ul className="flex flex-wrap gap-y-1.5 lg:flex-nowrap">
                {socialMediaLinks.map((link, index) => (
                  <li
                    key={link.label}
                    className={cn(index > 0 && '-ml-1', index === 2 && 'md:ml-0 lg:-ml-1')}
                  >
                    <StickyLink link={link} index={index} />
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-end justify-between">
                <LanguageStickers />
                <div className="-ml-24 max-[389px]:translate-y-8 md:absolute md:top-[7.6rem] md:right-2 lg:static">
                  <HamburgStamp />
                </div>
              </div>
              <BoardNote className="mt-4 rotate-[-2deg] max-[389px]:mt-11" />
            </div>
          </Board>

          <section aria-labelledby="experience" className="mt-4">
            <h2 id="experience" className="font-serif text-3xl leading-tight sm:text-4xl">
              {t(translations.home.experienceHeader)}
            </h2>
            <div className="mt-6">
              <ExperienceList experiences={experiences} />
            </div>
          </section>

          <div className="mt-24">
            <CvSkills />
          </div>
          <Signature />
        </main>
      </HighlightProvider>

      <div className="[&>footer]:mt-10">
        <SiteFooter />
      </div>
    </div>
  );
}

// Signed, like any other paper that has been gone through
const Signature = () => {
  const ref = useRef<HTMLDivElement>(null);
  const inked = useInView(ref, { once: true, amount: 'all' });

  return (
    <div ref={ref} aria-hidden className="mt-20 w-fit rotate-[-3deg] pl-1">
      <Handwriting inked={inked} lines={['F. Pettersson']} className="text-[2.4rem]" />
    </div>
  );
};
