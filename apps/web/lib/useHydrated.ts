import { useSyncExternalStore } from "react";

function subscribe(): () => void {
  return () => {};
}

/**
 * `false` on the server and during hydration, `true` from the first render after it (D-282).
 *
 * For a part of the screen that depends on what only the browser knows (a place kept in
 * `localStorage`, the `#` of the address): it draws nothing until this is `true`, so the
 * server's HTML and the browser's first render agree, and the reader's own value is
 * used from the start instead of a default that then jumps.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
