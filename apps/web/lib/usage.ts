/**
 * D-279: measurement of real use, sent to our own API with nobody behind it.
 *
 * Three kinds of event, one queue: a Web Vital of the page (`vital`), an "i"
 * that stayed open long enough to be read (`info_open`) and the one-line
 * question at the end of the selection (`answer`). An event is a kind, the
 * screen (the path with its ids replaced by `[id]`, never the query string), a
 * short name and maybe a number. Nothing about the person: no id, no text
 * typed, no material picked.
 *
 * The queue goes out in one `sendBeacon` when the page is hidden or closed, or
 * when it reaches `FLUSH_AT`, so it never holds up the screen. `text/plain`
 * because a beacon cannot make a CORS preflight; the API reads the raw body.
 * Where there is no `sendBeacon` (the tests, very old browsers) nothing is sent.
 */

export type UsageKind = "vital" | "info_open" | "answer";

export interface UsageEvent {
  kind: UsageKind;
  route: string;
  name: string;
  value?: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const ENDPOINT = `${API_URL}/api/usage/events`;
/** The API takes at most 20 per batch; a page rarely queues more than a handful. */
const FLUSH_AT = 10;
const ID_SEGMENT = /^(\d+|[0-9a-f-]{16,}|[A-Za-z0-9_-]{25,})$/i;

let queue: UsageEvent[] = [];
let listening = false;

/** The screen a path names: ids become `[id]`, odd characters `-`, at most 64. */
export function routePattern(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] ?? "/";
  const segments = path
    .split("/")
    .filter(Boolean)
    .map((seg) => (ID_SEGMENT.test(seg) ? "[id]" : seg.replace(/[^A-Za-z0-9_-]/g, "-")));
  return ("/" + segments.join("/")).slice(0, 64);
}

/** A short slug of a label (`"Densidade (kg/m³)"` → `"densidade-kg-m3"`), at most 48. */
export function usageName(label: string | undefined | null): string {
  const slug = (label ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return slug || "sem-rotulo";
}

function canSend(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function";
}

/** Send what is queued, in one beacon; the queue empties whatever the browser says. */
export function flushUsage(): void {
  if (queue.length === 0 || !canSend()) return;
  const batch = queue.slice(0, 20);
  queue = queue.slice(20);
  try {
    navigator.sendBeacon(
      ENDPOINT,
      new Blob([JSON.stringify({ events: batch })], { type: "text/plain" }),
    );
  } catch {
    // A refused beacon is a lost measurement, never an error on the screen.
  }
  if (queue.length > 0) flushUsage();
}

function listen(): void {
  if (listening || typeof window === "undefined") return;
  listening = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushUsage();
  });
  window.addEventListener("pagehide", flushUsage);
}

/** Queue one event of the current screen. */
export function trackUsage(kind: UsageKind, name: string, value?: number): void {
  if (!canSend()) return;
  listen();
  const event: UsageEvent = {
    kind,
    route: routePattern(window.location.pathname),
    name,
  };
  if (value !== undefined && Number.isFinite(value)) {
    event.value = Math.min(600_000, Math.max(0, value));
  }
  queue.push(event);
  if (queue.length >= FLUSH_AT) flushUsage();
}

/** Tests only: forget the queue. */
export function resetUsageQueue(): void {
  queue = [];
}
