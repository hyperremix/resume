import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';

// Whether the visitor asked for no motion. Unlike motion's useReducedMotion this answers "no" while the page
// hydrates, as the server did, and then corrects itself. Otherwise React keeps the server's undrawn styles.
export const useStill = () =>
  useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
