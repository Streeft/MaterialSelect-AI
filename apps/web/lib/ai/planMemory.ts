/**
 * The project assistant's proposal, kept while the reader goes elsewhere and
 * comes back (D-251, the pending item of D-224).
 *
 * The proposal lives in `sessionStorage`: it survives navigating to the
 * Selection, to a material or to the comparator and back, and a reload of the
 * tab; it dies with the tab and with the logout. Nothing is sent anywhere — it is
 * what the screen already held. The server also reuses the same text for ten
 * minutes without spending quota, but the proposal the reader had EDITED (a limit
 * changed by hand) exists only here, so it is kept here.
 *
 * Every read is shape-checked and every storage call is guarded: a private
 * window, a full quota or a value from another version simply means "no
 * proposal", never an error on the screen.
 */
import type { AgentTurnResponse, ProjectPlan } from "@/lib/types";

export type PlanSlot = "inicio" | "selecao";

/** What a slot holds: the text the proposal answered, and the proposal itself. */
export interface RememberedPlan {
  text: string;
  plan: ProjectPlan;
}

const PREFIX = "msai.plan.";
/** Fired on `window` after every write, so the screens that show a slot re-read it. */
export const PLAN_MEMORY_EVENT = "msai:plan-memory";

const keyOf = (slot: PlanSlot) => `${PREFIX}${slot}`;

function isRememberedPlan(value: unknown): value is RememberedPlan {
  if (typeof value !== "object" || value === null) return false;
  const { text, plan } = value as { text?: unknown; plan?: unknown };
  if (typeof text !== "string" || typeof plan !== "object" || plan === null) return false;
  const { components } = plan as { components?: unknown };
  return Array.isArray(components) && components.length > 0;
}

/** The raw stored text of a slot, or `null`. */
export function readRaw(slot: PlanSlot): string | null {
  try {
    return window.sessionStorage.getItem(keyOf(slot));
  } catch {
    return null;
  }
}

export function parseRememberedPlan(raw: string | null): RememberedPlan | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return isRememberedPlan(value) ? value : null;
  } catch {
    return null;
  }
}

export function writePlanMemory(slot: PlanSlot, value: RememberedPlan | null): void {
  try {
    if (value === null) window.sessionStorage.removeItem(keyOf(slot));
    else window.sessionStorage.setItem(keyOf(slot), JSON.stringify(value));
  } catch {
    // Storage refused: the proposal stays on screen and is simply not kept.
  }
  window.dispatchEvent(new Event(PLAN_MEMORY_EVENT));
}

// --- The conversation bubble (D-266): the slot `agente` ---------------------

/** One turn on screen: what the person asked, or what the server answered. */
export type AgentEntry =
  | { id: string; from: "user"; text: string }
  | {
      id: string;
      from: "agent";
      /** The text this answered, for "Não é isso"; `null` for an adjustment or a suggestion. */
      asked: string | null;
      /** The screen a suggestion was for; its actions apply only while it is still open. */
      screen?: string;
      response: AgentTurnResponse;
    };

const AGENT_KEY = `${PREFIX}agente`;
/** The conversation keeps its last turns; older ones leave the tab. */
export const AGENT_MAX_ENTRIES = 40;

function isAgentEntry(value: unknown): value is AgentEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as { id?: unknown; from?: unknown; text?: unknown; response?: unknown };
  if (typeof entry.id !== "string") return false;
  if (entry.from === "user") return typeof entry.text === "string";
  if (entry.from !== "agent" || typeof entry.response !== "object" || entry.response === null) return false;
  const { route, lines } = entry.response as { route?: unknown; lines?: unknown };
  return typeof route === "string" && Array.isArray(lines);
}

export function readAgentRaw(): string | null {
  try {
    return window.sessionStorage.getItem(AGENT_KEY);
  } catch {
    return null;
  }
}

/** The stored conversation; anything of another shape is "no conversation". */
export function parseAgentConversation(raw: string | null): AgentEntry[] {
  if (raw === null) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) && value.every(isAgentEntry) ? value : [];
  } catch {
    return [];
  }
}

export function writeAgentConversation(entries: readonly AgentEntry[]): void {
  try {
    if (entries.length === 0) window.sessionStorage.removeItem(AGENT_KEY);
    else window.sessionStorage.setItem(AGENT_KEY, JSON.stringify(entries.slice(-AGENT_MAX_ENTRIES)));
  } catch {
    // Storage refused: the conversation stays on screen and is simply not kept.
  }
  window.dispatchEvent(new Event(PLAN_MEMORY_EVENT));
}

/** Forget every remembered proposal (the logout: the next reader starts clean). */
export function clearPlanMemory(): void {
  try {
    for (const slot of ["inicio", "selecao"] as const) window.sessionStorage.removeItem(keyOf(slot));
    window.sessionStorage.removeItem(AGENT_KEY);
  } catch {
    // Nothing to forget where nothing can be stored.
  }
  window.dispatchEvent(new Event(PLAN_MEMORY_EVENT));
}
