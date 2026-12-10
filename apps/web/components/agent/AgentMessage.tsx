"use client";

import { useState } from "react";
import { compareHref } from "@/lib/ai/plan";
import { ALL_ACTION_TYPES } from "@/lib/ai/suggest";
import type { AgentEntry } from "@/lib/ai/planMemory";
import { planText as p } from "@/lib/i18n-plan";
import { agentText as t, suggestText as s } from "@/lib/i18n-suggest";
import type { AgentAdjustmentId, PlanComponent, ProjectPlan, SuggestAction } from "@/lib/types";
import { Alert, Badge, Button, ButtonLink, ChatMessage, ConfirmDialog } from "@/components/ui";
import { DemoDataBadge } from "@/components/ui/DemoDataBadge";
import { useAnnounce } from "@/components/ui/Announcer";
import { IconArrowRight } from "@/components/ui/icons";
import { PlanView } from "@/components/ai/PlanView";
import { SuggestionAnswer } from "@/components/ai/SuggestionCards";
import type { AgentScreen } from "./AgentContext";

type AgentAnswer = Extract<AgentEntry, { from: "agent" }>;

/**
 * One answer of the bubble (D-266). Everything in it is what the server sent:
 * who answered (the rules or the model), the notice when the quota ran out, the
 * sentences it wrote from the run, and the plan or the screen's suggestions.
 *
 * A plan is the same `PlanView` the Início shows — the four steps, the funnel,
 * the ranking, where every limit came from — and confirming a limit reruns it
 * without the model. A suggestion's buttons act through the screen that asked,
 * and only while that screen is still open.
 */
export function AgentMessage({
  entry,
  latestPlan,
  busy,
  adjustments,
  screen,
  onPlanChange,
  onNotThis,
  onAdjust,
  onOpenInSelection,
}: {
  entry: AgentAnswer;
  /** The conversation's current plan: only it carries the ready-made adjustments. */
  latestPlan: boolean;
  busy: boolean;
  adjustments: { id: AgentAdjustmentId; label: string }[];
  /** The screen a suggestion was asked for, or `null` once it closed. */
  screen: AgentScreen | null;
  onPlanChange: (plan: ProjectPlan) => void;
  onNotThis: (text: string) => void;
  onAdjust: (id: AgentAdjustmentId, label: string) => void;
  onOpenInSelection: (component: PlanComponent) => void;
}) {
  const { response } = entry;
  const announce = useAnnounce();
  const [applied, setApplied] = useState<ReadonlySet<string>>(new Set());
  const [pending, setPending] = useState<{ id: string; action: SuggestAction } | null>(null);
  const plan = response.plan;
  const suggestions = response.suggestions;
  const byRules = response.answered_by === "rules";

  function commit(id: string, action: SuggestAction) {
    if (!screen) return;
    screen.onAction(action);
    setApplied((current) => new Set(current).add(id));
    announce(s.applied(action.label));
  }

  function apply(id: string, action: SuggestAction) {
    // D-234: a number the model chose waits for the person's yes.
    if (action.type === "set_param" && action.origin === "sugestao_ia") {
      setPending({ id, action });
      return;
    }
    commit(id, action);
  }

  const notThis = byRules && response.can_ask_model && entry.asked !== null;
  const showAdjustments = latestPlan && plan !== null && adjustments.length > 0;

  return (
    <ChatMessage
      from="assistant"
      author={t.agent}
      actions={
        notThis || showAdjustments ? (
          <>
            {notThis ? (
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                title={t.notThisHint}
                onClick={() => onNotThis(entry.asked ?? "")}
              >
                {t.notThis}
              </Button>
            ) : null}
            {showAdjustments ? (
              <ul aria-label={t.adjustmentsLabel} className="flex min-w-0 flex-wrap gap-2">
                {adjustments.map((adjustment) => (
                  <li key={adjustment.id}>
                    <button
                      type="button"
                      className="m3-assist-chip"
                      disabled={busy}
                      onClick={() => onAdjust(adjustment.id, adjustment.label)}
                    >
                      {adjustment.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : undefined
      }
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Badge tone={byRules ? "neutral" : "info"}>{byRules ? t.rulesBadge : t.modelBadge}</Badge>
        <span className="min-w-0 break-words text-caption text-ink-muted">{response.answered_line}</span>
        <DemoDataBadge includesDemo={response.includes_demo} />
      </div>

      {response.notice ? (
        <Alert tone="warning" role="status">
          <p className="min-w-0 break-words">{response.notice}</p>
        </Alert>
      ) : null}

      {response.lines.length > 0 ? (
        <div className="min-w-0 space-y-1 break-words">
          {response.lines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      ) : null}

      {plan ? (
        <PlanView
          plan={plan}
          headingLevel={3}
          onPlanChange={onPlanChange}
          renderActions={(component, rerunning) => {
            const compare = compareHref(component);
            return (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<IconArrowRight />}
                  disabled={rerunning}
                  aria-label={p.openInSelectionNamed(component.name)}
                  onClick={() => onOpenInSelection(component)}
                >
                  {t.openInSelection}
                </Button>
                {compare ? (
                  <ButtonLink size="sm" variant="ghost" href={compare} aria-label={p.compareNamed(component.name)}>
                    {p.compare}
                  </ButtonLink>
                ) : null}
              </>
            );
          }}
        />
      ) : null}

      {suggestions ? (
        <div className="min-w-0 space-y-3">
          {screen ? null : (
            <p className="min-w-0 break-words text-support text-ink-muted">{t.suggestGone}</p>
          )}
          <SuggestionAnswer
            data={suggestions}
            stale={false}
            supported={screen ? (screen.actions ?? ALL_ACTION_TYPES) : []}
            linkFor={screen?.linkFor}
            accepts={screen?.accepts}
            applied={applied}
            onAskAgain={() => undefined}
            onApply={apply}
          />
        </div>
      ) : null}

      <ConfirmDialog
        open={pending !== null}
        title={s.confirmTitle}
        message={pending ? s.confirmMessage(pending.action.label) : undefined}
        confirmLabel={s.confirmAction}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) commit(pending.id, pending.action);
          setPending(null);
        }}
      />
    </ChatMessage>
  );
}

