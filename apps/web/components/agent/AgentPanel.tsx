"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { PLAN_MAX_CHARS } from "@/lib/ai/plan";
import { agentText as t } from "@/lib/i18n-suggest";
import { Alert, Button, ChatLog, ChatMessage, SidePeek } from "@/components/ui";
import { useAnnounce } from "@/components/ui/Announcer";
import { IconArrowRight, IconSparkle } from "@/components/ui/icons";
import { useOpenInSelection } from "@/components/ai/useOpenInSelection";
import { useAgentContext } from "./AgentContext";
import { AgentMessage } from "./AgentMessage";
import { AgentNotice } from "./AgentNotice";
import { MAX_BUSY_RETRIES, useAgent } from "./useAgent";

/**
 * The bubble's panel (D-266): the conversation, the example questions, the box
 * and, on a tool screen, "Sugerir para esta tela". It sits on `SidePeek` (focus
 * kept inside, full screen on a narrow window) and its messages on `ChatLog`.
 *
 * Typed text is always a new study; the buttons are the other two gestures (an
 * adjustment, the screen's suggestions). Nothing here decides a route or a number.
 */
export function AgentPanel() {
  const agent = useAgentContext();
  const conversation = useAgent();
  const announce = useAnnounce();
  const [text, setText] = useState("");
  const inputId = useId();
  const hintId = useId();
  // Stable: `SidePeek`'s focus trap re-runs (and takes the focus back) when `onClose` changes.
  const setOpen = agent?.setOpen;
  const close = useCallback(() => setOpen?.(false), [setOpen]);
  const selection = useOpenInSelection(close);

  const pendingAsk = agent?.pendingAsk ?? null;
  const consumeAsk = agent?.consumeAsk;
  const send = conversation.send;
  // The Início's box handed a request over: send it once, as the person's turn.
  useEffect(() => {
    if (!pendingAsk || !consumeAsk) return;
    consumeAsk(pendingAsk.id);
    void send(pendingAsk.text);
  }, [pendingAsk, consumeAsk, send]);

  const lastAnswer = [...conversation.entries].reverse().find((entry) => entry.from === "agent");
  useEffect(() => {
    if (lastAnswer && lastAnswer.from === "agent") announce(lastAnswer.response.answered_line);
  }, [lastAnswer?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!agent || !agent.enabled) return null;

  const status = agent.status;
  // `screensVersion` makes this re-read after a screen mounts or leaves.
  void agent.screensVersion;
  const current = agent.currentScreen();
  const busy = conversation.inFlight !== null;
  const examples = status?.agent_examples ?? [];
  const adjustments = status?.agent_adjustments ?? [];
  const latestPlanId = [...conversation.entries]
    .reverse()
    .find((entry) => entry.from === "agent" && entry.response.plan !== null)?.id;

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const asked = text.trim();
    if (!asked || busy) return;
    // The text stays in the box until the answer arrives: a failure keeps it.
    if (await conversation.send(asked, { tool: current?.screen.tool ?? null })) setText("");
  }

  function suggestHere() {
    if (!current || busy) return;
    const { id, screen } = current;
    void conversation.suggest(screen.tool, screen.context, id, t.suggestScreen);
  }

  return (
    <SidePeek open={agent.open} title={t.title} onClose={close}>
      <div className="flex min-h-full flex-col gap-4">
        <p className="text-support text-ink-muted">{t.intro}</p>
        <AgentNotice />
        {status && !status.enabled ? (
          <Alert tone="info" role="status">
            {t.noModel}
          </Alert>
        ) : null}

        {conversation.entries.length === 0 && !busy && examples.length > 0 ? (
          <ul aria-label={t.examplesLabel} className="flex flex-wrap gap-2">
            {examples.map((example) => (
              <li key={example.template}>
                <button
                  type="button"
                  className="m3-assist-chip"
                  aria-pressed={text === example.text}
                  onClick={() => setText(example.text)}
                >
                  {example.text}
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <ChatLog label={t.logLabel} className="min-h-0 flex-1">
          {conversation.entries.map((entry) =>
            entry.from === "user" ? (
              <ChatMessage key={entry.id} from="user" author={t.you}>
                {entry.text}
              </ChatMessage>
            ) : (
              <AgentMessage
                key={entry.id}
                entry={entry}
                latestPlan={entry.id === latestPlanId}
                busy={busy}
                adjustments={adjustments}
                screen={
                  entry.screen && agent.isRegistered(entry.screen) && current?.id === entry.screen
                    ? current.screen
                    : null
                }
                onPlanChange={(plan) => conversation.updatePlan(entry.id, plan)}
                onNotThis={(asked) =>
                  void conversation.send(asked, {
                    forceModel: true,
                    tool: current?.screen.tool ?? null,
                  })
                }
                onAdjust={(id, label) => {
                  const plan = entry.response.plan;
                  if (plan) void conversation.adjust(id, plan, label);
                }}
                onOpenInSelection={selection.open}
              />
            ),
          )}
          {conversation.inFlight?.text ? (
            <ChatMessage from="user" author={t.you}>
              {conversation.inFlight.text}
            </ChatMessage>
          ) : null}
          {busy ? (
            <div role="status" className="flex flex-wrap items-center gap-2 text-support text-ink-muted">
              <span>
                {conversation.inFlight && conversation.inFlight.attempt > 0
                  ? t.busyRetrying(conversation.inFlight.attempt, MAX_BUSY_RETRIES)
                  : t.sending}
              </span>
              <Button size="sm" variant="ghost" onClick={conversation.cancel}>
                {t.cancel}
              </Button>
            </div>
          ) : null}
        </ChatLog>

        {conversation.failure ? (
          <Alert tone="danger" role="alert" title={conversation.failure.busy ? t.busyTitle : t.errorTitle}>
            <p className="min-w-0 break-words">{conversation.failure.message}</p>
            <Button size="sm" variant="secondary" className="mt-2" onClick={() => void conversation.retry()}>
              {t.retry}
            </Button>
          </Alert>
        ) : null}

        {selection.ui}

        {current ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="tonal"
              icon={<IconSparkle />}
              disabled={busy || Boolean(current.screen.disabledReason)}
              title={current.screen.disabledReason}
              onClick={suggestHere}
            >
              {t.suggestScreen}
            </Button>
            {current.screen.disabledReason ? (
              <span className="min-w-0 break-words text-caption text-ink-muted">
                {current.screen.disabledReason}
              </span>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={submit} className="m3-composer flex flex-col gap-2">
          <label htmlFor={inputId} className="sr-only">
            {t.inputLabel}
          </label>
          <textarea
            id={inputId}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void submit();
              }
            }}
            maxLength={PLAN_MAX_CHARS}
            rows={2}
            placeholder={t.placeholder}
            aria-describedby={hintId}
            className="m3-composer-input"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p id={hintId} className="text-caption text-ink-muted">
              {t.inputHint}
            </p>
            <div className="flex flex-wrap gap-2">
              {conversation.entries.length > 0 ? (
                <Button size="sm" variant="ghost" disabled={busy} onClick={conversation.clear}>
                  {t.clear}
                </Button>
              ) : null}
              <Button
                type="submit"
                size="sm"
                variant="primary"
                icon={<IconArrowRight />}
                loading={busy}
                disabled={!text.trim()}
              >
                {busy ? t.sending : t.send}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </SidePeek>
  );
}
