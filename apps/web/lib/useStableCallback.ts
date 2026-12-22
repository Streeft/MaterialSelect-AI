import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * A function that never changes identity and always calls the latest `fn`
 * (D-300): what a memoized child needs, so a parent's render does not become
 * the child's. For events only — never call it while rendering.
 */
export function useStableCallback<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}
