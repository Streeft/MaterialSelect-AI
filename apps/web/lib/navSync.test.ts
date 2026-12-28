import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountNavigation } from "./api";
import {
  forgetNavEntry,
  readPinned,
  readRecents,
  recordRecent,
  resetNavMemory,
  togglePinned,
} from "./navMemory";
import { NAV_SYNC_KEY, startNavSync } from "./navSync";
import { pinMap, readPinnedMaps } from "./pinnedMaps";

const entry = (n: number) => ({ href: `/app/materiais/${n}`, label: `Material ${n}` });
const nothing: AccountNavigation = { pinned: null, recents: null, pinned_maps: null };
const hrefs = (list: readonly { href: string }[]) => list.map((e) => e.href.split("/").pop());

/** The account, as the server keeps it: a list sent replaces that list alone. */
function account(start: Partial<AccountNavigation> = {}) {
  const state: AccountNavigation = { ...nothing, ...start };
  const get = vi.fn(async () => structuredClone(state));
  const put = vi.fn(async (body: Partial<AccountNavigation>) => {
    Object.assign(state, structuredClone(body));
  });
  return { state, get, put };
}

let stop: () => void = () => undefined;
const open = async (userId: number, server: Pick<ReturnType<typeof account>, "get" | "put">) => {
  stop();
  stop = startNavSync(userId, { ...server, debounceMs: 10 });
  await vi.advanceTimersByTimeAsync(50);
};
const wait = () => vi.advanceTimersByTimeAsync(50);
/** Another device: same account, empty storage. */
const otherDevice = () => {
  stop();
  stop = () => undefined;
  resetNavMemory();
  window.localStorage.clear();
};

beforeEach(() => {
  vi.useFakeTimers();
  resetNavMemory();
  window.localStorage.clear();
});
afterEach(() => {
  stop();
  stop = () => undefined;
  vi.useRealTimers();
});

describe("fixados e recentes na conta (D-322)", () => {
  it("offers what the device already had, and another device gets it", async () => {
    togglePinned(entry(1));
    recordRecent(entry(2));
    pinMap({ id: 5, name: "Vigas" });
    const server = account();
    await open(1, server);
    expect(hrefs(server.state.pinned ?? [])).toEqual(["1"]);
    otherDevice();
    await open(1, server);
    expect(hrefs(readPinned())).toEqual(["1"]);
    expect(hrefs(readRecents())).toEqual(["2"]);
    expect(readPinnedMaps()).toEqual([{ id: 5, name: "Vigas" }]);
  });

  it("sends only the list that changed", async () => {
    const server = account({ pinned: [entry(1)], recents: [], pinned_maps: [] });
    await open(1, server);
    server.put.mockClear();
    server.state.pinned = [entry(1), entry(9)]; // pinned meanwhile on the phone
    recordRecent(entry(3));
    await wait();
    expect(server.put).toHaveBeenCalledTimes(1);
    expect(Object.keys(server.put.mock.calls[0]?.[0] ?? {})).toEqual(["recents"]);
    expect(hrefs(server.state.pinned)).toEqual(["1", "9"]);
  });

  it("an unpin is not undone by the next opening, even if the send failed", async () => {
    const server = account({ pinned: [entry(1), entry(2)], recents: [], pinned_maps: [] });
    await open(1, server);
    server.put.mockRejectedValueOnce(new Error("offline"));
    togglePinned(entry(1));
    await wait();
    expect(hrefs(server.state.pinned ?? [])).toEqual(["1", "2"]);
    await open(1, server);
    expect(hrefs(readPinned())).toEqual(["2"]);
    expect(hrefs(server.state.pinned ?? [])).toEqual(["2"]);
  });

  it("never shows, nor hands over, the lists of the account that used the device before", async () => {
    const ana = account();
    togglePinned({ href: "/app/materiais/77", label: "Liga secreta da Ana" });
    await open(1, ana);
    const bruno = account();
    await open(2, bruno);
    expect(readPinned()).toEqual([]);
    expect(readPinnedMaps()).toEqual([]);
    expect(JSON.stringify(bruno.put.mock.calls)).not.toContain("secreta");
    expect(hrefs(ana.state.pinned ?? [])).toEqual(["77"]);
  });

  it("with the account out of reach, the device keeps its lists and stays an offer", async () => {
    togglePinned(entry(1));
    const down = { get: vi.fn().mockRejectedValue(new Error("x")), put: vi.fn() };
    await open(1, down);
    expect(hrefs(readPinned())).toEqual(["1"]);
    expect(down.put).not.toHaveBeenCalled();
    expect(JSON.parse(window.localStorage.getItem(NAV_SYNC_KEY) ?? "{}").owner).toBeNull();
    const server = account({ pinned: [entry(2)] });
    await open(1, server);
    expect(hrefs(server.state.pinned ?? [])).toEqual(["2", "1"]);
  });

  it("a deleted record leaves both lists, here and on the account", async () => {
    const server = account({ pinned: [entry(1)], recents: [entry(1), entry(12)], pinned_maps: [] });
    await open(1, server);
    forgetNavEntry(entry(1).href);
    await wait();
    expect(server.state.pinned).toEqual([]);
    expect(hrefs(server.state.recents ?? [])).toEqual(["12"]);
  });

  it("coming back to the tab brings what changed elsewhere", async () => {
    let clock = 0;
    const server = account({ pinned: [], recents: [], pinned_maps: [] });
    stop = startNavSync(1, { ...server, debounceMs: 10, now: () => clock });
    await wait();
    server.state.pinned = [entry(4)];
    document.dispatchEvent(new Event("visibilitychange"));
    await wait();
    expect(readPinned()).toEqual([]);
    clock = 60_000;
    document.dispatchEvent(new Event("visibilitychange"));
    await wait();
    expect(hrefs(readPinned())).toEqual(["4"]);
  });
});
