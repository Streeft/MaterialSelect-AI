"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/cn";

/**
 * LaTeX typeset by KaTeX (D-191), the only place the app turns TeX into marks.
 *
 * The TeX always comes from the backend (`/api/expressions/describe` or the
 * palette), which builds it from the parsed expression and escapes every
 * catalogue name; KaTeX runs with `trust: false`, so `\href`, `\url` and the
 * like are refused even if a name ever carried one. The figure is an image to
 * assistive technology, named by `label` — the same reading in words — so a
 * screen reader hears "Módulo de Young / Densidade" and not a TeX dump.
 */
export function MathTex({
  latex,
  label,
  display = false,
  className,
}: {
  latex: string;
  /** Accessible name: the plain-text reading of the formula. Empty: decorative (hidden). */
  label: string;
  display?: boolean;
  className?: string;
}) {
  const html = useMemo(
    () =>
      katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        output: "html",
      }),
    [latex, display],
  );
  // A formula wider than its box scrolls sideways; a scrollable region must be
  // reachable by keyboard (axe `scrollable-region-focusable`), so only then it
  // joins the tab order. Measured, never assumed: most formulas fit.
  const ref = useRef<HTMLSpanElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const measure = () => {
      if (alive) setScrolls(el.scrollWidth > el.clientWidth);
    };
    measure();
    // The box keeps its width (`max-w-full`) while the formula inside widens
    // when the KaTeX fonts arrive: watch the content too, and measure again
    // once the fonts are in.
    void document.fonts?.ready.then(measure);
    if (typeof ResizeObserver === "undefined") {
      return () => {
        alive = false;
      };
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [html]);
  return (
    <span
      ref={ref}
      tabIndex={scrolls && label ? 0 : undefined}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      // `overflow-x: auto` forces `overflow-y: auto` too, and KaTeX's sub/superscripts
      // stick out of the line box by a pixel or two: an invisible vertical scroll
      // that axe reports as a scrollable region nobody can focus. The vertical
      // overflow is hidden with a little padding (cancelled by the negative margin)
      // so nothing is cut; only a formula wider than its box scrolls, sideways.
      // The same on the sides: the last glyph's italic correction (the ρ of a
      // "/ Densidade") sticks out by a pixel, which axe also reports, so a
      // little horizontal padding, cancelled the same way, keeps it inside.
      className={cn(
        "ms-math inline-block max-w-full overflow-x-auto overflow-y-hidden py-[0.2em] -my-[0.2em] px-[0.15em] -mx-[0.15em] align-middle",
        className,
      )}
      // KaTeX output from backend-built, escaped TeX with `trust: false`.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
