import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(max-width: 640px)');
const subscribe = (fn) => {
  query.addEventListener('change', fn);
  return () => query.removeEventListener('change', fn);
};

/** True on phone-width screens. Same width as the CSS breakpoint. */
export default function useNarrow() {
  return useSyncExternalStore(subscribe, () => query.matches);
}
