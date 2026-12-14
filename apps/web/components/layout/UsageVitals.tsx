"use client";

import { useReportWebVitals } from "next/web-vitals";
import { trackUsage } from "@/lib/usage";

const VITALS = new Set(["LCP", "INP", "CLS", "FCP", "TTFB"]);

/**
 * D-279 (C1 of the UX plan): the Web Vitals of each page load, measured in the
 * reader's browser and queued with the other usage events. Lighthouse in the
 * CI is a laboratory; these say how long the screen really takes, per screen.
 */
export function UsageVitals() {
  useReportWebVitals((metric) => {
    if (VITALS.has(metric.name)) trackUsage("vital", metric.name, metric.value);
  });
  return null;
}
