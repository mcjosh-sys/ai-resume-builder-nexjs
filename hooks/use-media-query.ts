import { useSyncExternalStore } from "react";

/**
 * Whether a CSS media query matches, kept up to date as it changes.
 *
 * Returns null on the server and during hydration, when there is no window to
 * ask, so the first client render matches the server's.
 */
export function useMediaQuery(query: string): boolean | null {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => null,
  );
}
