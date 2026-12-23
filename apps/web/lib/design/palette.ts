/**
 * The bridge between the CSS tokens and the chart layer.
 *
 * Plotly cannot read Tailwind classes, so without this module the figures would
 * carry a second, hand-maintained palette that drifts from the interface — and
 * that drift is exactly what makes a report look like it came from two tools.
 *
 * Nothing here computes chart *geometry*. Slopes, envelopes and normalised
 * scores come from the backend in data coordinates (ADR 0004); this file only
 * decides what colour and what marker shape draws them.
 */

import type { Layout } from "plotly.js";

/**
 * The symbol and dash are typed as the literal unions the arrays below already
 * guarantee, not as `string`: Plotly's own props accept only its vocabulary, and
 * a widened type here would force a cast at every call site — which is exactly
 * where a typo would stop being a compile error.
 */
export type ClassSymbol = (typeof SYMBOLS)[number];
export type ClassDash = (typeof DASHES)[number];

/** Material classes, as one shape-and-colour pair per class. */
export interface ClassVisual {
  /** CSS colour, safe to hand to Plotly. */
  color: string;
  /** Plotly marker symbol. The greyscale- and CVD-safe half of the encoding. */
  symbol: ClassSymbol;
  /** Dash pattern for envelope outlines, so class survives a mono printout. */
  dash: ClassDash;
}

/**
 * Okabe–Ito, the reference palette for colour-vision deficiency. Every pair in
 * it stays distinguishable under deuteranopia and protanopia, which is why the
 * obvious red/green choice is absent.
 *
 * Greyscale is a separate problem: five hues cannot all separate by luminance
 * on a monochrome print. The marker *shape* carries the class there, and every
 * legend entry is written out in words. Colour is never the only cue.
 */
export const OKABE_ITO = [
  "#0072B2", // azul
  "#E69F00", // laranja
  "#009E73", // verde-azulado
  "#CC79A7", // roxo-rosado
  "#D55E00", // vermelhão
  "#56B4E9", // azul-céu
  "#F0E442", // amarelo
] as const;

const SYMBOLS = ["circle", "square", "diamond", "triangle-up", "x", "star", "hexagon"] as const;

const DASHES = ["solid", "dash", "dot", "dashdot", "longdash", "longdashdot", "solid"] as const;

/**
 * Fixed seats for the seeded taxonomy, so the demo dataset looks deliberate
 * rather than hashed. Anything outside this map still gets a stable seat — see
 * `classVisual` — because the catalogue is user-extensible.
 */
const SEATED: Record<string, number> = {
  metais: 0,
  polimeros: 1,
  ceramicas: 2,
  compositos: 3,
  elastomeros: 4,
};

/** Small, stable string hash. Same slug ⇒ same seat, across pages and sessions. */
function seat(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i += 1) {
    h = (h * 31 + slug.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % OKABE_ITO.length;
}

/**
 * The colour, marker and dash for a material class.
 *
 * Keyed by slug rather than by position in a list: a class added to the
 * catalogue must not repaint every other class in a report the user already
 * printed.
 */
export function classVisual(slug: string): ClassVisual {
  const i = SEATED[slug] ?? seat(slug);
  return {
    color: OKABE_ITO[i] ?? OKABE_ITO[0],
    symbol: SYMBOLS[i] ?? SYMBOLS[0],
    dash: DASHES[i] ?? DASHES[0],
  };
}

/** How far each tone step moves a class colour: as is, toward white, toward black. */
const TONE_STEPS = [0, 0.34, -0.3] as const;

/** Mix `#rrggbb` toward white (`amount` > 0) or black (`amount` < 0). */
function shade(hex: string, amount: number): string {
  if (amount === 0 || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const target = amount > 0 ? 255 : 0;
  const weight = Math.abs(amount);
  const channel = (offset: number) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16);
    return Math.round(value + (target - value) * weight)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

/**
 * The look of the `index`-th material of one class among many (D-187).
 *
 * With a few materials a class is one colour and one shape. With hundreds,
 * thirty of them share it and a line cannot be told from its neighbour. The
 * k-th of a class takes one of three tones of the class colour and, every three,
 * the next marker shape: 21 looks per class before one repeats. The first
 * material keeps the class look unchanged, and the hue never leaves the class's
 * own seat, so "which class" still reads at a glance. Identity beyond that is the
 * legend, the hover and the table, never colour alone.
 */
export function classVariant(
  visual: ClassVisual,
  index: number,
): { color: string; symbol: ClassSymbol } {
  if (index <= 0) return { color: visual.color, symbol: visual.symbol };
  const tone = TONE_STEPS[index % TONE_STEPS.length] ?? 0;
  const base = SYMBOLS.indexOf(visual.symbol);
  const shift = Math.floor(index / TONE_STEPS.length);
  return {
    color: shade(visual.color, tone),
    symbol: SYMBOLS[(Math.max(0, base) + shift) % SYMBOLS.length] ?? visual.symbol,
  };
}

/** Every seat, in order — for legends and for the style showcase. */
export function paletteSeats(): ClassVisual[] {
  return OKABE_ITO.map((_, i) => ({
    color: OKABE_ITO[i] ?? OKABE_ITO[0],
    symbol: SYMBOLS[i] ?? SYMBOLS[0],
    dash: DASHES[i] ?? DASHES[0],
  }));
}

// --- Reading the live theme -------------------------------------------------

export type ResolvedTheme = "light" | "dark";

/**
 * Fallbacks for the server render and for jsdom, which has no computed styles.
 *
 * Both themes are listed because the fallback has to answer the same question
 * the stylesheet would: a figure rendered before hydration under the dark theme
 * with light-theme fallbacks flashes a white chart on a dark page.
 */
const FALLBACK: Record<ResolvedTheme, Record<string, string>> = {
  light: {
    "--surface": "248 249 250",
    "--surface-raised": "255 255 255",
    "--edge": "218 220 224",
    "--edge-strong": "189 193 198",
    "--ink": "32 33 36",
    "--ink-muted": "68 71 70",
    "--ink-subtle": "95 99 104",
    "--accent": "21 101 192",
    "--danger": "217 48 37",
    "--quality-medido": "14 107 99",
    "--quality-importado": "106 27 154",
    "--quality-calculado": "13 71 161",
    "--quality-estimado": "146 64 14",
    "--quality-ausente": "95 99 104",
  },
  dark: {
    "--surface": "19 19 20",
    "--surface-raised": "30 31 32",
    "--edge": "48 49 52",
    "--edge-strong": "68 71 70",
    "--ink": "227 227 227",
    "--ink-muted": "196 199 197",
    "--ink-subtle": "154 160 166",
    "--accent": "138 180 248",
    "--danger": "242 139 130",
    "--quality-medido": "94 234 212",
    "--quality-importado": "206 147 216",
    "--quality-calculado": "144 202 249",
    "--quality-estimado": "252 211 77",
    "--quality-ausente": "196 199 197",
  },
};

/**
 * Read a design token as a CSS colour.
 *
 * Returns `rgb(r, g, b)` (or `rgba(…)` with an alpha) because that is what
 * Plotly accepts; callers that need alpha pass one. `theme` only decides which
 * fallback applies — whenever the document is available, the document wins.
 */
export function token(name: string, alpha = 1, theme: ResolvedTheme = "light"): string {
  let triple = FALLBACK[theme][name] ?? FALLBACK.light[name] ?? "0 0 0";
  if (typeof window !== "undefined") {
    const read = window.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (read) triple = read;
  }
  // Comma syntax on purpose: Plotly parses some colours itself (tinycolor),
  // and the space-separated `rgb(r g b / a)` of CSS Color 4 is not one of the
  // forms it reads — a modebar colour written that way silently falls back.
  const [r = "0", g = "0", b = "0"] = triple.split(/[\s,]+/).filter(Boolean);
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Everything a figure needs from the theme, read once per render. */
export interface ChartTheme {
  /** Plotly layout fragment. Presentation only — no range, no slope. */
  layout: Partial<Layout>;
  /** The colour that marks "this is the material you asked about". */
  highlight: string;
  /** The same colour as a translucent fill (a selected region's ground). */
  highlightFill: string;
  /** Outline around a marker, so overlapping points stay countable. */
  markerEdge: string;
  /** Point labels and other secondary text drawn inside the figure. */
  label: string;
  /** Foreground ink, for lines the backend computed (index levels). */
  ink: string;
  /** The section accent (D-49/D-73): index guide line, highlight halo, region. */
  accent: string;
  /** The accent as a translucent fill, for a selected region's ground. */
  accentFill: string;
  /** The card's own surface: the ring that separates overlapping markers. */
  surface: string;
  /** The rail's dark ground and ink — the hover label, as on the showcase map. */
  tooltipBg: string;
  tooltipInk: string;
  /** The app's monospace face, by name, for tick labels. */
  monoFamily: string;
}

/**
 * The app's sans-serif, as the family name the page actually loaded.
 *
 * `next/font` publishes it as `--font-sans` on `<html>` (`'Public Sans',
 * 'Public Sans Fallback'`). Plotly draws into an SVG and cannot resolve a
 * custom property, so the family is read here and handed over by name, with
 * the same fallback chain `tailwind.config.ts` uses. Before D-80 this named
 * Inter — a face the app never loaded — so every Plotly figure was set in the
 * system fallback beside a Public Sans table.
 */
/** The app's monospace (`--font-mono`), resolved by name like {@link chartFontFamily}. */
export function chartMonoFamily(): string {
  const fallback = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  if (typeof window === "undefined") return `'IBM Plex Mono', ${fallback}`;
  const loaded = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue("--font-mono")
    .trim();
  return `${loaded || "'IBM Plex Mono'"}, ${fallback}`;
}

export function chartFontFamily(): string {
  const fallback = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
  if (typeof window === "undefined") return `'Public Sans', ${fallback}`;
  const loaded = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue("--font-sans")
    .trim();
  return `${loaded || "'Public Sans'"}, ${fallback}`;
}

/**
 * The chart-side view of the current theme, in MSDS clothing (D-80).
 *
 * Takes the resolved theme rather than reading it, for two reasons: it decides
 * the fallback when there is no document to measure, and it makes the value a
 * real input, so a component that re-renders on theme change also rebuilds its
 * figure instead of keeping the colours it computed on first paint.
 *
 * What MSDS's `ScatterMap` asks of a figure, mapped onto Plotly:
 * gridlines in `--edge-subtle` and no box (D-95, the AI Studio grid), the rule in
 * `--edge`, tick labels in `--ink-subtle` and axis titles in
 * `--ink-muted`; markers outlined in a thin dark ring (`rgba(0,0,0,0.25)`, the
 * MSDS `Marker`); the hover label as `.msds-tooltip` (ink ground, surface text,
 * the app's face at 12px); and the modebar on the card's own surface instead of
 * a grey strip, in ink-subtle with the section accent for the active tool.
 */
export function chartTheme(theme: ResolvedTheme): ChartTheme {
  const read = (name: string, alpha = 1) => token(name, alpha, theme);
  const ink = read("--ink");
  const muted = read("--ink-muted");
  const subtle = read("--ink-subtle");
  // D-95: the AI Studio grid — hairlines one step fainter, and no box around
  // the plot; the ticks and the grid are enough to read a position.
  const grid = read("--edge-subtle");
  const rule = read("--edge");
  const family = chartFontFamily();
  const axis = {
    gridcolor: grid,
    zerolinecolor: rule,
    linecolor: rule,
    showline: false,
    tickfont: { color: subtle, size: 11, family },
    title: { font: { color: muted, size: 12, family } },
  };
  return {
    highlight: read("--danger"),
    highlightFill: read("--danger", 0.12),
    markerEdge: "rgba(0,0,0,0.25)",
    label: muted,
    ink,
    accent: read("--accent"),
    accentFill: read("--accent", 0.1),
    surface: read("--surface-raised"),
    tooltipBg: read("--rail"),
    tooltipInk: read("--rail-ink"),
    monoFamily: chartMonoFamily(),
    layout: {
      // Transparent, so the figure sits on the card instead of punching a white
      // rectangle through it.
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      font: { family, color: ink, size: 12 },
      xaxis: axis,
      yaxis: axis,
      legend: { font: { color: muted, family } },
      hoverlabel: {
        bgcolor: ink,
        bordercolor: ink,
        font: { color: read("--surface"), family, size: 12 },
      },
      modebar: {
        bgcolor: "rgba(0,0,0,0)",
        color: read("--ink-subtle", 0.75),
        activecolor: read("--accent"),
      },
    },
  };
}
