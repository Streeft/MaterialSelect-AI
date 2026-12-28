/** Which of the menu's lists the reader just changed (D-322); `lib/navSync.ts` listens. */
export type NavList = "pinned" | "recents" | "pinned_maps";

let handler: ((list: NavList) => void) | null = null;

export function setNavChangeHandler(next: ((list: NavList) => void) | null): () => void {
  handler = next;
  return () => {
    if (handler === next) handler = null;
  };
}

export function navChanged(list: NavList): void {
  handler?.(list);
}
