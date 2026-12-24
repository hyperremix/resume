import { translations } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@tanstack/react-router';
import { motion, MotionValue, useTransform } from 'motion/react';
import { useLocale, useTranslations } from 'use-intl';
import { stations } from './stations';

// The employers, each with the stations that belong to it
const stops = [
  { id: 'lund-university', label: 'Lund', stations: ['lund-university'] },
  { id: 'cdon-2012', label: 'CDON', stations: ['cdon-2012', 'cdon-2013'] },
  { id: 'brainwaregroup', label: 'Brainware', stations: ['brainwaregroup'] },
  {
    id: 'netlight',
    label: 'Netlight',
    stations: [
      'netlight',
      'glasses-retailer',
      'mro',
      'gambling',
      'ag-tech',
      'iot-suite',
      'parental-leave',
      'ride-sharing',
    ],
  },
  { id: 'tchibo', label: 'Tchibo', stations: ['tchibo'] },
];

export const RouteBar = ({ at, here }: { at: MotionValue<number>; here: string }) => {
  const t = useTranslations();
  const locale = useLocale();

  const links = [
    ...stops,
    { id: 'skills', label: t(translations.nav.skills), stations: [] },
    { id: 'contact', label: t(translations.nav.contact), stations: [] },
  ];

  // The line reaches a name when he does, however many stations lie in between
  const scaleX = useTransform(
    at,
    [0, ...stops.map(({ id }) => stations.findIndex((station) => station.id === id))],
    [0, ...stops.map((_, i) => (i + 0.2) / (links.length - 0.6))],
  );

  return (
    <nav
      aria-label={t(translations.nav.stations)}
      className="absolute inset-x-0 bottom-[max(0.6rem,env(safe-area-inset-bottom))] mx-auto w-[min(100%-1rem,46rem)] rounded-2xl bg-paper px-0.5 transition-opacity delay-300 duration-500 sm:px-3 starting:opacity-0 still:hidden"
    >
      <ul className="flex justify-between">
        {links.map(({ id, label, stations }) => {
          const current = (stations as string[]).includes(here);
          return (
            <li key={id} className="min-w-[min(2.75rem,12.3cqw)] max-sm:grow">
              <Link
                to="/$locale/walk"
                params={{ locale }}
                hash={id}
                hashScrollIntoView={{ behavior: 'smooth' }}
                activeProps={{}}
                aria-current={current ? 'location' : undefined}
                className={cn(
                  'flex min-h-11 items-center justify-center text-[min(0.75rem,3.3cqw)] font-medium transition-colors sm:px-2.5 sm:text-[0.95rem]',
                  current ? 'text-accent' : 'hover:text-accent',
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div aria-hidden className="mx-2 mb-2 h-[3px] rounded-full bg-rule sm:mx-2.5">
        <motion.div className="h-full origin-left rounded-full bg-accent" style={{ scaleX }} />
      </div>
    </nav>
  );
};
