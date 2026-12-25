import { ContactList } from '@/components/custom/contact-list';
import { SiteFooter } from '@/components/custom/site-footer';
import { SiteHeader } from '@/components/custom/site-header';
import { Walk } from '@/components/walk/walk';
import { WalkSkills } from '@/components/walk/walk-skills';
import { translations } from '@/i18n';
import { languages } from '@/language/languages';
import { socialMediaLinks } from '@/link/socialMediaLinks';
import { createFileRoute, useMatch } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

// The choice of a version and the walk share one stage, so that he can set off without a cut
export const Route = createFileRoute('/$locale/_stage')({
  component: Stage,
});

function Stage() {
  const t = useTranslations();
  const choosing = useMatch({ from: '/$locale/_stage/', shouldThrow: false }) !== undefined;

  return (
    <>
      <main>
        <Walk
          choosing={choosing}
          header={(arrived, waits) => <SiteHeader onStage nameless={!arrived} choosing={waits} />}
        />

        {!choosing && (
          <div className="mx-auto max-w-6xl px-5 pt-16 sm:px-8 sm:pt-24">
            <WalkSkills />

            <section aria-labelledby="contact" className="mt-20 sm:mt-28">
              <h2
                id="contact"
                className="scroll-mt-8 font-serif text-3xl leading-tight sm:text-4xl"
              >
                {t(translations.nav.contact)}
              </h2>
              <div className="mt-5 grid gap-x-16 gap-y-8 lg:grid-cols-[1.4fr_1fr]">
                <p className="max-w-prose text-pretty sm:text-lg">
                  {t(translations.elevatorPitch)}
                </p>
                <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 sm:self-start">
                  <ContactList
                    links={socialMediaLinks}
                    className="flex flex-col gap-1.5 text-[15px]"
                  />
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
              </div>
            </section>
          </div>
        )}
      </main>

      {!choosing && (
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SiteFooter />
        </div>
      )}
    </>
  );
}
