/**
 * Keeping the menu's pins and recents on the account as well as on the device (D-322).
 *
 * The device copy (`navMemory`, `pinnedMaps`) is what the menu draws. This module asks the
 * account what it has when the app opens and when the reader comes back to the tab, and sends
 * each list the reader changes, alone: a page visited here never undoes a pin made elsewhere.
 *
 * - A list not changed here since the last send: the account's copy is taken.
 * - A list changed here and not sent yet (offline, or the tab closed too soon): the pins as they
 *   are here win; the recents are joined, this device's first.
 * - A device that never synced offers what it has, joined to what the account holds.
 * - A device last used by **another account** forgets that account's lists before anything else:
 *   they name records this reader may not see.
 *
 * A failed request is silent. The device keeps working and the list goes on the next opening.
 */
import { getAccountNavigation, putAccountNavigation, type AccountNavigation } from "./api";
import { setNavChangeHandler, type NavList } from "./navChange";
import {
  adoptPinned,
  adoptRecents,
  MAX_PINNED,
  MAX_RECENTS,
  readPinned,
  readRecents,
  resetNavMemory,
} from "./navMemory";
import { adoptPinnedMaps, MAX_PINNED_MAPS, readPinnedMaps } from "./pinnedMaps";

export const NAV_SYNC_KEY = "msai.nav.sync";
const LISTS: readonly NavList[] = ["pinned", "recents", "pinned_maps"];
/** Coming back to the tab asks the account again, but not more often than this. */
const REFRESH_AFTER_MS = 30_000;

interface Meta {
  /** Whose lists this device holds. */
  owner: number | null;
  /** Changed here and not on the account yet. */
  dirty: NavList[];
}

function readMeta(): Meta {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(NAV_SYNC_KEY) ?? "null");
    if (typeof raw === "object" && raw !== null) {
      const { owner, dirty } = raw as Record<string, unknown>;
      return {
        owner: typeof owner === "number" ? owner : null,
        dirty: Array.isArray(dirty) ? LISTS.filter((l) => dirty.includes(l)) : [],
      };
    }
  } catch {
    // Unreadable or blocked: a device that never synced.
  }
  return { owner: null, dirty: [] };
}

function writeMeta(meta: Meta): void {
  try {
    window.localStorage.setItem(NAV_SYNC_KEY, JSON.stringify(meta));
  } catch {
    // Not kept: the next opening offers the lists again, which joins and loses nothing.
  }
}

function join<T>(first: readonly T[], second: readonly T[], key: (item: T) => unknown): T[] {
  const seen = new Set(first.map(key));
  return [...first, ...second.filter((item) => !seen.has(key(item)))];
}

const local = (): AccountNavigation => ({
  pinned: [...readPinned()],
  recents: [...readRecents()],
  pinned_maps: [...readPinnedMaps()],
});

export interface NavSyncDeps {
  get: () => Promise<AccountNavigation>;
  put: (body: Partial<AccountNavigation>) => Promise<unknown>;
  debounceMs: number;
  now: () => number;
}

/** Starts the sync for this reader; returns how to stop it. */
export function startNavSync(userId: number, deps: Partial<NavSyncDeps> = {}): () => void {
  const { get, put, debounceMs, now } = {
    get: getAccountNavigation,
    put: putAccountNavigation,
    debounceMs: 1500,
    now: Date.now,
    ...deps,
  };
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let sending = false;
  let lastPull = 0;

  const before = readMeta();
  if (before.owner !== null && before.owner !== userId) {
    resetNavMemory();
    adoptPinnedMaps([]);
  }
  const firstTime = before.owner === null;
  const dirty = new Set<NavList>(before.owner === userId ? before.dirty : []);
  const save = (owner: number | null) => writeMeta({ owner, dirty: [...dirty] });
  // A first-time device stays unowned until the account answered: its lists are still an offer.
  let joined = !firstTime;
  save(joined ? userId : null);

  async function push(): Promise<void> {
    if (sending || stopped || !joined || dirty.size === 0) return;
    sending = true;
    const lists = [...dirty];
    const here = local();
    dirty.clear();
    try {
      await put(Object.fromEntries(lists.map((list) => [list, here[list]])));
    } catch {
      lists.forEach((list) => dirty.add(list));
      sending = false;
      if (!stopped) save(userId);
      return;
    }
    sending = false;
    if (stopped) return;
    save(userId);
    // Changed again while this one was on its way.
    if (dirty.size > 0) schedule();
  }

  function schedule(): void {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void push(), debounceMs);
  }

  async function pull(): Promise<void> {
    lastPull = now();
    let remote: AccountNavigation;
    try {
      remote = await get();
    } catch {
      return;
    }
    // A send under way is newer than this answer.
    if (stopped || sending) return;
    const here = local();
    const offer = !joined;

    if (remote.recents === null || offer || dirty.has("recents")) {
      const all = join(here.recents ?? [], remote.recents ?? [], (e) => e.href);
      const next = all.slice(0, MAX_RECENTS);
      adoptRecents(next);
      if (next.length > 0) dirty.add("recents");
    } else adoptRecents(remote.recents);

    if (offer) {
      const pins = join(remote.pinned ?? [], here.pinned ?? [], (e) => e.href).slice(0, MAX_PINNED);
      const maps = join(remote.pinned_maps ?? [], here.pinned_maps ?? [], (m) => m.id).slice(
        0,
        MAX_PINNED_MAPS,
      );
      adoptPinned(pins);
      adoptPinnedMaps(maps);
      if (pins.length > (remote.pinned?.length ?? 0)) dirty.add("pinned");
      if (maps.length > (remote.pinned_maps?.length ?? 0)) dirty.add("pinned_maps");
    } else {
      if (!dirty.has("pinned") && remote.pinned !== null) adoptPinned(remote.pinned);
      if (!dirty.has("pinned_maps") && remote.pinned_maps !== null) {
        adoptPinnedMaps(remote.pinned_maps);
      }
    }
    joined = true;
    save(userId);
    if (dirty.size > 0) schedule();
  }

  const unregister = setNavChangeHandler((list) => {
    dirty.add(list);
    save(joined ? userId : null);
    schedule();
  });
  const onVisible = () => {
    if (document.visibilityState === "visible" && now() - lastPull >= REFRESH_AFTER_MS) void pull();
  };
  document.addEventListener("visibilitychange", onVisible);
  void pull();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
    unregister();
  };
}
