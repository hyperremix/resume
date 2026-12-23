import { ContactList } from '@/components/custom/contact-list';
import { ExperienceList } from '@/components/custom/experience-list';
import { HighlightProvider } from '@/components/custom/highlight';
import { Arrow, Handwriting, Tick, Underline } from '@/components/custom/pen';
import { ProfilePicture } from '@/components/custom/profile-picture';
import { SiteFooter } from '@/components/custom/site-footer';
import { SiteHeader } from '@/components/custom/site-header';
import { SkillsSection } from '@/components/custom/skills-section';
import { experiences } from '@/experience';
import { translations } from '@/i18n';
import { languages } from '@/language/languages';
import { socialMediaLinks } from '@/link/socialMediaLinks';
import { createFileRoute } from '@tanstack/react-router';
import { useInView } from 'motion/react';
import { useRef } from 'react';
import { useTranslations } from 'use-intl';

export const Route = createFileRoute('/$locale/')({
  component: Home,
});

function Home() {
  const t = useTranslations();

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <SiteHeader />

      <HighlightProvider>
        <main>
          {/* Identity first on small screens, in a side column from tablet width; the statement spans both rows there */}
          <section className="pt-6 pb-14 sm:pt-10 md:grid md:grid-cols-[1fr_14rem] md:grid-rows-[auto_1fr] md:gap-x-12 md:gap-y-8 lg:grid-cols-[1fr_17rem] lg:gap-x-16">
            <aside className="flex items-center gap-4 md:col-start-2 md:row-start-1 md:flex-col md:items-start md:gap-6 md:pt-2">
              {/* The pen has been over the top of the page before anyone opens it: nothing here moves on load */}
              <div className="relative shrink-0">
                {/* Tinted towards the accent; resolves to colour on hover, or while pressed on touch screens */}
                <ProfilePicture
                  size={28}
                  className="size-16 shrink-0 transition-[filter] duration-500 sm:size-20 md:size-28 [filter:grayscale(1)_sepia(1)_hue-rotate(-50deg)_saturate(1.4)_brightness(0.95)] hover:[filter:none] active:[filter:none]"
                />
                <div
                  aria-hidden
                  className="absolute top-3 left-full flex items-center gap-1 pl-2 max-md:hidden"
                >
                  <Arrow inked className="w-12" />
                  <Handwriting inked lines={[t(translations.home.me)]} className="rotate-[-4deg]" />
                </div>
              </div>
              <div>
                <p className="font-serif text-lg leading-snug">{t(translations.name)}</p>
                <p className="mt-0.5 font-sans text-sm text-muted">{t(translations.role)}</p>
              </div>
            </aside>

            <div className="mt-8 md:col-start-1 md:row-span-2 md:row-start-1 md:mt-0">
              <h1 className="max-w-[26ch] text-pretty font-serif text-3xl leading-[1.15] sm:text-4xl sm:leading-[1.12] lg:text-5xl">
                {t.rich(translations.headline, {
                  mark: (words) => <Underline inked>{words}</Underline>,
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
              <p className="mt-6 max-w-prose leading-relaxed sm:mt-7 sm:text-lg">
                {t(translations.elevatorPitch)}
              </p>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 md:col-start-2 md:row-start-2 md:mt-0 md:grid-cols-1 md:self-start">
              <ContactList links={socialMediaLinks} className="flex flex-col gap-1.5 text-[15px]" />
              <ul
                aria-label={t(translations.home.languagesHeader)}
                className="flex flex-col gap-1.5 font-sans text-[15px]"
              >
                {Object.entries(languages).map(([key, { icon, name, level }]) => (
                  <li key={key} className="flex items-center gap-2.5">
                    <span aria-hidden className="flex shrink-0">
                      {icon}
                    </span>
                    <span>
                      {t(name)} <span className="text-muted">{t(level)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section aria-labelledby="experience" className="mt-4">
            <h2 id="experience" className="font-serif text-3xl leading-tight sm:text-4xl">
              {t(translations.home.experienceHeader)}
            </h2>
            <div className="mt-6">
              <ExperienceList experiences={experiences} />
            </div>
          </section>

          <div className="mt-24">
            <SkillsSection />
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
