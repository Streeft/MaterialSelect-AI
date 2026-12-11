/**
 * Where the conversation bubble rests (D-266, Sessão 232): on the left or the
 * right edge of the window, at any height the user drops it. The height is kept
 * as a fraction of the edge's free track (0 = as high as it goes, 1 = as low),
 * so the same place holds on the next window size; the CSS turns the fraction
 * into pixels (`--agent-y` in `globals.css`). Kept in `localStorage` on this
 * device. Every storage call is guarded: a private window simply means the
 * default place.
 */
export type Side = "left" | "right";

export interface BubblePlace {
  side: Side;
  /** 0 (top of the track) … 1 (bottom of the track). */
  y: number;
}

export const DEFAULT_PLACE: BubblePlace = { side: "right", y: 1 };
const KEY = "msai.agent.place";
/** The key of the four-corner version, read once so a chosen corner is not lost. */
const LEGACY_KEY = "msai.agent.corner";

/** How far one arrow press moves the bubble along its edge. */
export const KEY_STEP = 0.1;

/** A movement smaller than this, in pixels, is a click and not a drag. */
export const DRAG_THRESHOLD = 6;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Rounded to two places, so the stored value and the CSS stay short. */
function tidy(value: number): number {
  return Math.round(clamp01(value) * 100) / 100;
}

export function isPlace(value: unknown): value is BubblePlace {
  if (!value || typeof value !== "object") return false;
  const { side, y } = value as Record<string, unknown>;
  return (side === "left" || side === "right") && typeof y === "number" && y >= 0 && y <= 1;
}

/** The side nearest to where it was dropped, in a window `width` wide. */
export function nearestSide(x: number, width: number): Side {
  return x < width / 2 ? "left" : "right";
}

/**
 * The place after a drop: the nearest side, and the height of the bubble's
 * centre (`centreY`) on that side's track, which runs from `trackTop` to
 * `trackBottom` (the bubble's top edge at y = 0 and at y = 1) for a bubble
 * `size` pixels tall.
 */
export function placeAfterDrop(
  x: number,
  centreY: number,
  width: number,
  trackTop: number,
  trackBottom: number,
  size: number,
): BubblePlace {
  const span = trackBottom - trackTop;
  const y = span > 0 ? (centreY - size / 2 - trackTop) / span : 1;
  return { side: nearestSide(x, width), y: tidy(y) };
}

/**
 * The place an arrow key moves to: left and right change the side, up and down
 * walk the edge a step at a time. Any other key, or an arrow that would not
 * move it, is `null`.
 */
export function placeAfterKey(place: BubblePlace, key: string): BubblePlace | null {
  let next: BubblePlace;
  if (key === "ArrowLeft") next = { ...place, side: "left" };
  else if (key === "ArrowRight") next = { ...place, side: "right" };
  else if (key === "ArrowUp") next = { ...place, y: tidy(place.y - KEY_STEP) };
  else if (key === "ArrowDown") next = { ...place, y: tidy(place.y + KEY_STEP) };
  else return null;
  return next.side === place.side && next.y === place.y ? null : next;
}

/** Which third of the edge the bubble is in, for the screen reader. */
export function band(y: number): "top" | "middle" | "bottom" {
  if (y < 1 / 3) return "top";
  if (y > 2 / 3) return "bottom";
  return "middle";
}

function fromLegacy(corner: string | null): BubblePlace | null {
  if (!corner) return null;
  const match = /^(top|bottom)-(left|right)$/.exec(corner);
  if (!match) return null;
  return { side: match[2] as Side, y: match[1] === "top" ? 0 : 1 };
}

export function readPlace(): BubblePlace {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const value: unknown = JSON.parse(raw);
      return isPlace(value) ? value : DEFAULT_PLACE;
    }
    return fromLegacy(window.localStorage.getItem(LEGACY_KEY)) ?? DEFAULT_PLACE;
  } catch {
    return DEFAULT_PLACE;
  }
}

export function writePlace(place: BubblePlace): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ side: place.side, y: tidy(place.y) }));
    window.localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Storage refused: the bubble stays where it was dropped until the reload.
  }
}
