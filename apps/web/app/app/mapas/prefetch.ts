"use client";

import { useContext, useEffect } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import { listClasses, listMapPresets, listPerformanceIndices, listProperties } from "@/lib/api";

/**
 * D-280 (C7 of the UX plan): warm what the Mapas screen asks for before it can draw, while the
 * reader is still on the step before it (the selection's result). Same keys and functions as
 * `mapas/page.tsx`, so the map opens with them already in the cache. The map request itself is
 * left to the map: it depends on axes and choices only that screen assembles. The route's code
 * is already fetched by the `Link` of the step, which Next prefetches when it comes into view.
 *
 * Waits for the browser to be idle, so it never competes with the result being drawn. Without a
 * query cache (a component rendered alone) it does nothing.
 */
export function usePrefetchMapData(enabled: boolean): void {
  const client = useContext(QueryClientContext);
  useEffect(() => {
    if (!enabled || !client) return;
    const run = () => {
      void client.prefetchQuery({ queryKey: ["properties"], queryFn: listProperties });
      void client.prefetchQuery({ queryKey: ["classes"], queryFn: listClasses });
      void client.prefetchQuery({ queryKey: ["performance-indices"], queryFn: listPerformanceIndices });
      void client.prefetchQuery({
        queryKey: ["map-presets"],
        queryFn: listMapPresets,
        staleTime: Infinity,
      });
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
      .requestIdleCallback;
    if (idle) {
      const handle = idle(run);
      return () => window.cancelIdleCallback?.(handle);
    }
    const timer = setTimeout(run, 200);
    return () => clearTimeout(timer);
  }, [enabled, client]);
}
