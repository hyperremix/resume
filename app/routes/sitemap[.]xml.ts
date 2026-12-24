import { experiencesWithPage } from '@/experience';
import { localizedPathname, locales } from '@/i18n/routing';
import { createFileRoute } from '@tanstack/react-router';
import { getRequestUrl } from '@tanstack/react-start/server';

const pages = [
  '',
  '/walk',
  '/cv',
  '/pdf',
  ...experiencesWithPage.map(({ slug }) => `/experiences/${slug}`),
];

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const { origin } = getRequestUrl({ xForwardedHost: true, xForwardedProto: true });
        const urls = locales.flatMap((locale) =>
          pages.map(
            (page) => `<url><loc>${origin}${localizedPathname(`/en${page}`, locale)}</loc></url>`,
          ),
        );

        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
          { headers: { 'Content-Type': 'application/xml' } },
        );
      },
    },
  },
});
