import { findExperience } from '@/experience';
import { translations } from '@/i18n';
import { isLocale, loadMessages, localizedPathname, locales, TLocale } from '@/i18n/routing';
import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequestUrl } from '@tanstack/react-start/server';
import { Outlet, createFileRoute, notFound } from '@tanstack/react-router';
import { MotionConfig } from 'motion/react';
import { IntlProvider, Messages, createTranslator } from 'use-intl';

const getOrigin = createIsomorphicFn()
  .server(() => getRequestUrl({ xForwardedHost: true, xForwardedProto: true }).origin)
  .client(() => window.location.origin);

const getPageTitle = (
  t: ReturnType<typeof createTranslator<Messages>>,
  { routeId, params }: { routeId: string; params: { locale?: string; slug?: string } },
) => {
  switch (routeId) {
    case '/$locale/_stage/walk':
      return t(translations.home.versions.walk.title);
    case '/$locale/cv':
      return t(translations.metadata.cvTitle);
    case '/$locale/pdf':
      return t(translations.metadata.pdfTitle);
    case '/$locale/experiences/$slug': {
      const experience = findExperience(params.slug);
      if (!experience) return;

      // The years tell the two summers at CDON apart
      const years = new Set([experience.from, experience.to].map((date) => date?.slice(0, 4)));
      return `${t(experience.title)} ${[...years].join('–')}`;
    }
  }
};

export const Route = createFileRoute('/$locale')({
  beforeLoad: ({ params }) => {
    if (!isLocale(params.locale)) {
      throw notFound();
    }
  },
  loader: async ({ params }) => ({
    messages: await loadMessages(params.locale as TLocale),
    origin: getOrigin(),
  }),
  head: ({ params, loaderData, matches }) => {
    if (!loaderData) return {};

    const t = createTranslator<Messages>({ locale: params.locale, messages: loaderData.messages });
    const { origin } = loaderData;
    const page = matches[matches.length - 1];
    const pageTitle = getPageTitle(t, page);
    const title = pageTitle
      ? `${pageTitle} | ${t(translations.name)}`
      : `${t(translations.name)} | ${t(translations.role)}`;
    const description = t(translations.metadata.description);

    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' },
        {
          property: 'og:url',
          content: `${origin}${localizedPathname(page.pathname, params.locale as TLocale)}`,
        },
        { property: 'og:image', content: `${origin}/preview.jpg` },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: t(translations.metadata.previewAlt) },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
      links: [
        ...locales.map((locale) => ({
          rel: 'alternate',
          hrefLang: locale,
          href: `${origin}${localizedPathname(page.pathname, locale)}`,
        })),
        { rel: 'alternate', hrefLang: 'x-default', href: `${origin}/` },
      ],
    };
  },
  component: LocaleLayout,
});

function LocaleLayout() {
  const { locale } = Route.useParams();
  const { messages } = Route.useLoaderData();

  return (
    <IntlProvider locale={locale} messages={messages} timeZone="UTC">
      <MotionConfig reducedMotion="user">
        <Outlet />
      </MotionConfig>
    </IntlProvider>
  );
}
