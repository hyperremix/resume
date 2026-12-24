import { translations } from '@/i18n';
import { localeNames, localizedPathname, locales } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { Link, useLocation } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

type Props = {
  // Lies on top of the walk instead of sticking to the top of a page
  onStage?: boolean;
  // Leaves out the name where the page itself opens with it
  nameless?: boolean;
  // Leaves out the way to the other versions where the visitor is already picking one
  choosing?: boolean;
};

export const SiteHeader = ({ onStage, nameless, choosing }: Props) => {
  const t = useTranslations();
  const locale = useLocale();
  const { pathname } = useLocation();

  return (
    <header
      className={cn(
        'z-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-4 touch:items-center touch:gap-y-0 touch:py-2 font-sans text-sm sm:text-[15px]',
        !onStage && 'bg-paper/90 backdrop-blur sm:sticky sm:top-0',
      )}
    >
      <Link
        to="/$locale"
        params={{ locale }}
        className={cn(
          'font-serif text-lg text-ink touch:min-h-11 touch:items-center',
          // One line has to do on a phone, the sky below belongs to the text
          onStage ? 'hidden sm:inline-flex' : 'touch:inline-flex',
          nameless && 'invisible',
        )}
      >
        {t(translations.name)}
      </Link>
      <nav
        aria-label={t(translations.nav.label)}
        className={cn(
          'flex items-baseline gap-5 touch:items-center',
          onStage && 'max-sm:grow max-sm:justify-between',
        )}
      >
        <ul aria-label={t(translations.nav.languages)} className="flex gap-3 touch:items-center">
          {locales.map((candidate) => (
            <li key={candidate}>
              {candidate === locale ? (
                <span aria-current="true" className="underline decoration-rule underline-offset-4">
                  {localeNames[candidate]}
                </span>
              ) : (
                <a
                  href={localizedPathname(choosing ? '/' : pathname, candidate)}
                  hrefLang={candidate}
                  lang={candidate}
                  className="text-muted hover:text-ink touch:flex touch:min-h-11 touch:items-center"
                >
                  {localeNames[candidate]}
                </a>
              )}
            </li>
          ))}
        </ul>
        {!choosing && (
          <Link
            to="/$locale"
            params={{ locale }}
            className="text-muted hover:text-ink touch:flex touch:min-h-11 touch:items-center"
          >
            {t(translations.nav.versions)}
          </Link>
        )}
      </nav>
    </header>
  );
};
