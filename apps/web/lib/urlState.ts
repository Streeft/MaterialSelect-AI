import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { readUrlState, writeUrlState, type UrlPatch, type UrlSpec } from "./urlCodecs";

/**
 * A screen's inputs in the query string (D-212), generalizing what
 * `app/app/mapas/url-state.ts` already did for the map: a link carries the
 * question, a reload keeps it, and a value read back from the URL is untrusted
 * input that is kept only if it has the right shape — never repaired, never
 * thrown on (a bad parameter falls back to the screen's default).
 *
 * The window's own `location.search` is the single source of truth, read
 * through `useSyncExternalStore`, and writes go through `history.replaceState`
 * (which Next.js 14.1+ keeps in sync with its router). That makes a write
 * synchronous: a controlled `<input>` whose value lives in the URL keeps every
 * keystroke and its caret, which a `router.replace` (a transition) does not
 * guarantee. `replaceState`, not `pushState`: each keystroke is not a step the
 * Back button should walk through.
 *
 * A value equal to its default leaves the URL, so an untouched screen keeps a
 * clean address and an old link still opens with today's defaults.
 */

export * from "./urlCodecs";

// ---------------------------------------------------------------------------
// The store: `location.search`, with a notification when this module writes it.

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

const getSnapshot = () => window.location.search;

function replaceSearch(search: string) {
  if (search === window.location.search) return;
  const { pathname, hash } = window.location;
  window.history.replaceState(window.history.state, "", `${pathname}${search}${hash}`);
  emit();
}

/**
 * A screen's state, read from and written to the URL.
 *
 * `spec` must be stable (a module-level constant): it names the parameters.
 * The setter takes a patch — several fields change in one write, so an
 * archetype that fills five inputs is one history entry and one render.
 */
export function useUrlState<S>(spec: UrlSpec<S>): [S, (patch: UrlPatch<S>) => void] {
  // Next's own navigations (a <Link> to this same route with other params)
  // write the URL without telling this store; its `useSearchParams` does
  // re-render, and the effect below re-reads `location` once it has settled.
  const nextParams = useSearchParams();
  const serverSearch = nextParams ? `?${nextParams.toString()}` : "";
  const search = useSyncExternalStore(subscribe, getSnapshot, () => serverSearch);
  useEffect(() => {
    emit();
  }, [serverSearch]);

  const state = useMemo(() => readUrlState(spec, search), [spec, search]);

  const setState = useCallback(
    (patch: UrlPatch<S>) => {
      // Read the URL at write time, not the render's copy: two writes in one
      // handler must both land.
      const current = readUrlState(spec, window.location.search);
      const values = typeof patch === "function" ? patch(current) : patch;
      replaceSearch(writeUrlState(spec, window.location.search, values));
    },
    [spec],
  );

  return [state, setState];
}
