"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, agentTurn } from "@/lib/api";
import { runRequestFor } from "@/lib/ai/plan";
import type { AgentEntry } from "@/lib/ai/planMemory";
import { useAgentConversation } from "@/lib/ai/usePlanMemory";
import { describeApiError } from "@/lib/errors";
import { agentText as t } from "@/lib/i18n-suggest";
import type {
  AgentAdjustmentId,
  AgentTurnRequest,
  AgentTurnResponse,
  ProjectPlan,
  SuggestTool,
} from "@/lib/types";

/** Automatic retries after a 503 before the panel offers "Tentar de novo". */
export const MAX_BUSY_RETRIES = 2;
const DEFAULT_WAIT_S = 2;
const MAX_WAIT_S = 10;

/** What is on its way: the person's text (shown at once) and the retry count. */
export interface AgentInFlight {
  text: string | null;
  attempt: number;
}

type TurnMeta = { asked: string | null; screen?: string };

export interface AgentFailure {
  message: string;
  busy: boolean;
  /** The call that failed, sent again as is by `retry()`. */
  call: { payload: AgentTurnRequest; user: string | null; meta: TurnMeta };
}

let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter += 1)}`;

/** Waits `seconds`, or rejects at once when the call is cancelled. */
function pause(seconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = window.setTimeout(resolve, seconds * 1000);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

/**
 * The bubble's conversation (D-266): the turns, kept in the tab, and the one call
 * to `POST /ai/agent/turn` that may be on its way. One call at a time — a new
 * one cancels the old — and `cancel()` stops it. A 503 (the server's selection
 * slots are full) is retried by itself up to {@link MAX_BUSY_RETRIES} times,
 * waiting what `Retry-After` asked; after that the failure offers "Tentar de
 * novo" and the caller keeps the text.
 */
export function useAgent() {
  const { entries, save } = useAgentConversation();
  const [inFlight, setInFlight] = useState<AgentInFlight | null>(null);
  const [failure, setFailure] = useState<AgentFailure | null>(null);
  const controller = useRef<AbortController | null>(null);
  // The latest entries, read when an answer arrives — never the ones of the click.
  const latest = useRef(entries);
  useEffect(() => {
    latest.current = entries;
  });
  useEffect(() => () => controller.current?.abort(), []);

  const run = useCallback(
    (payload: AgentTurnRequest, user: string | null, meta: TurnMeta) =>
      new Promise<boolean>((resolve) => {
        controller.current?.abort();
        const mine = new AbortController();
        controller.current = mine;
        setFailure(null);
        setInFlight({ text: user, attempt: 0 });

        const attempt = async (): Promise<AgentTurnResponse> => {
          for (let tries = 0; ; tries += 1) {
            try {
              return await agentTurn(payload, mine.signal);
            } catch (error) {
              if (error instanceof ApiError && error.status === 503 && tries < MAX_BUSY_RETRIES) {
                setInFlight({ text: user, attempt: tries + 1 });
                const wait = Math.min(error.retryAfter ?? DEFAULT_WAIT_S, MAX_WAIT_S);
                await pause(wait, mine.signal);
                continue;
              }
              throw error;
            }
          }
        };

        attempt().then(
          (response) => {
            if (controller.current !== mine) return resolve(false);
            controller.current = null;
            const added: AgentEntry[] = [];
            if (user !== null) added.push({ id: newId(), from: "user", text: user });
            added.push({ id: newId(), from: "agent", asked: meta.asked, screen: meta.screen, response });
            save([...latest.current, ...added]);
            setInFlight(null);
            resolve(true);
          },
          (error: unknown) => {
            if (mine.signal.aborted || controller.current !== mine) return resolve(false);
            controller.current = null;
            setInFlight(null);
            const busy = error instanceof ApiError && error.status === 503;
            setFailure({
              message: busy ? t.busyGaveUp : describeApiError(error, t.errorFallback),
              busy,
              call: { payload, user, meta },
            });
            resolve(false);
          },
        );
      }),
    [save],
  );

  /** A new request in words: the server answers by the rules first. */
  const send = useCallback(
    (text: string, options?: { forceModel?: boolean; tool?: SuggestTool | null }) =>
      run(
        {
          text,
          force_model: options?.forceModel ?? false,
          // D-268: the screen the student was on, for the curation log only.
          ...(options?.tool ? { tool: options.tool } : {}),
        },
        text,
        { asked: text },
      ),
    [run],
  );

  /** A ready-made adjustment of the conversation's plan: no model, no quota. */
  const adjust = useCallback(
    (action: AgentAdjustmentId, plan: ProjectPlan, label: string) =>
      run(
        { action, plan: { text: plan.text, components: plan.components.map((c) => runRequestFor(c)) } },
        label,
        { asked: null },
      ),
    [run],
  );

  /** "Sugerir para esta tela": the screen's tool and state, no text. */
  const suggest = useCallback(
    (tool: SuggestTool, context: Record<string, unknown>, screen: string, label: string) =>
      run({ tool, context }, label, { asked: null, screen }),
    [run],
  );

  /** A plan changed in place (a limit confirmed or typed over): `/ai/plan/run` answered. */
  const updatePlan = useCallback(
    (entryId: string, plan: ProjectPlan) => {
      save(
        latest.current.map((entry) =>
          entry.id === entryId && entry.from === "agent"
            ? { ...entry, response: { ...entry.response, plan } }
            : entry,
        ),
      );
    },
    [save],
  );

  /** "Tentar de novo": the call that failed, unchanged. */
  const retry = useCallback(() => {
    if (!failure) return Promise.resolve(false);
    const { payload, user, meta } = failure.call;
    return run(payload, user, meta);
  }, [failure, run]);

  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setInFlight(null);
  }, []);

  const clear = useCallback(() => {
    cancel();
    setFailure(null);
    save([]);
  }, [cancel, save]);

  return { entries, inFlight, failure, send, adjust, suggest, updatePlan, retry, cancel, clear };
}
