/**
 * Where the conversation bubble rests (D-266): one of the four corners of the
 * window, the one nearest to where it was dropped. Only the corner is kept, in
 * `localStorage` on this device — a pixel position would land off screen on the
 * next window size. Every storage call is guarded: a private window simply means
 * the default corner.
 */
export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

export const CORNERS: readonly Corner[] = ["top-left", "top-right", "bottom-left", "bottom-right"];
export const DEFAULT_CORNER: Corner = "bottom-right";
const KEY = "msai.agent.corner";

export function isCorner(value: unknown): value is Corner {
  return typeof value === "string" && (CORNERS as readonly string[]).includes(value);
}

/** The corner nearest to a point, in a window of `width` × `height`. */
export function nearestCorner(x: number, y: number, width: number, height: number): Corner {
  const vertical = y < height / 2 ? "top" : "bottom";
  const horizontal = x < width / 2 ? "left" : "right";
  return `${vertical}-${horizontal}`;
}

/**
 * The corner an arrow key moves to: left and right change the side, up and down
 * the edge. Any other key, or an arrow that points to where it already is, is `null`.
 */
export function cornerAfterKey(corner: Corner, key: string): Corner | null {
  const [vertical, horizontal] = corner.split("-") as ["top" | "bottom", "left" | "right"];
  let next: Corner;
  if (key === "ArrowLeft") next = `${vertical}-left`;
  else if (key === "ArrowRight") next = `${vertical}-right`;
  else if (key === "ArrowUp") next = `top-${horizontal}`;
  else if (key === "ArrowDown") next = `bottom-${horizontal}`;
  else return null;
  return next === corner ? null : next;
}

/** A movement smaller than this, in pixels, is a click and not a drag. */
export const DRAG_THRESHOLD = 6;

export function readCorner(): Corner {
  try {
    const value = window.localStorage.getItem(KEY);
    return isCorner(value) ? value : DEFAULT_CORNER;
  } catch {
    return DEFAULT_CORNER;
  }
}

export function writeCorner(corner: Corner): void {
  try {
    window.localStorage.setItem(KEY, corner);
  } catch {
    // Storage refused: the bubble stays where it was dropped until the reload.
  }
}
