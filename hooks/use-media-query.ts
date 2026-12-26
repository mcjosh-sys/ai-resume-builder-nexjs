import { useCallback, useSyncExternalStore } from "react";

/**
 * Whether a CSS media query matches, kept up to date as it changes.
 *
 * Returns null on the server and during hydration, when there is no window to
 * ask, so the first client render matches the server's.
 */
export function useMediaQuery(query: string): boolean | null {
  // Stable per query, so React doesn't resubscribe on every render.
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => null,
  );
}
