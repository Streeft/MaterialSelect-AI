"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ALL_ACTION_TYPES } from "@/lib/ai/suggest";
import { suggestText as t } from "@/lib/i18n-suggest";
import { atLeast } from "@/lib/design/breakpoints";
import { useWindowClass } from "@/lib/useWindowClass";
import type { SuggestAction, SuggestActionType, SuggestTool } from "@/lib/types";
import { Alert, Button, Card, CardBody, CardHeader, ConfirmDialog, InfoTip, Skeleton } from "@/components/ui";
import { useAnnounce } from "@/components/ui/Announcer";
import { IconSparkle } from "@/components/ui/icons";
import { useAgentScreen } from "@/components/agent/AgentContext";
import { SuggestionAnswer } from "./SuggestionCards";
import { useAISuggest } from "./useAISuggest";

export interface AISuggestPanelProps {
  /** Which tool's screen this is; the server only accepts the actions that fit it. */
  tool: SuggestTool;
  /**
   * What the screen shows right now: ids, slugs, parameters — never computed
   * values. Sent only when the button is pressed. A change of it after an
   * answer marks the answer as old; it never asks by itself.
   */
  context: Record<string, unknown>;
  /**
   * Applies one action the person chose. Called only from a click, never on
   * arrival of an answer. `open_route` does not come here: it is a link.
   */
  onAction: (action: SuggestAction) => void;
  /** The action types this screen can apply. Any other type is not shown. */
  actions?: readonly SuggestActionType[];
  /**
   * An action that is a plain navigation on this screen (a `search` on a page
   * with no search box, a `compare` that opens another screen) answers with
   * its internal path and is drawn as a link, with the keyboard and
   * "open in a new tab" a link has. Return `null` to use `onAction` instead.
   */
  linkFor?: (action: SuggestAction) => string | null;
  /**
   * The screen's last check of an action of a listed type (D-230b): a `set_param`
   * for a field this screen does not have, or with a value the field would not
   * take. An action it refuses is not shown, like one of an unlisted type.
   */
  accepts?: (action: SuggestAction) => boolean;
  /** The screen has nothing to ask about yet; the button is off and this says why. */
  disabledReason?: string;
  className?: string;
}

/**
 * "Sugestão da IA" (D-229): one button per tool screen, and the cards it opens.
 *
 * The button asks `POST /api/ai/suggest` only when clicked (the free quota is
 * shared). The answer is up to three cards — title, text, and buttons whose
 * labels the server wrote. A button acts only on its click, through the screen's
 * own `onAction`; nothing is applied on arrival. The panel is a disclosure: it
 * folds with the same button, and on a narrow window it folds itself after an
 * action so the result is what the person sees.
 */
export function AISuggestPanel({
  tool,
  context,
  onAction,
  actions = ALL_ACTION_TYPES,
  linkFor,
  accepts,
  disabledReason,
  className,
}: AISuggestPanelProps) {
  const { state, ask, stale, enabled } = useAISuggest(tool, context);
  const [open, setOpen] = useState(false);
  const [applied, setApplied] = useState<ReadonlySet<string>>(new Set());
  // D-234: a number the model chose (`origin: "sugestao_ia"`) waits for the person's yes.
  const [pending, setPending] = useState<{ id: string; action: SuggestAction } | null>(null);
  const announce = useAnnounce();
  const wide = atLeast(useWindowClass(), "expanded");
  const panelId = useId();
  const asked = useRef(false);
  // D-266: with the bubble on, the screen hands its tool and actions to it and
  // draws nothing here — the same props, one place to ask.
  const replaced = useAgentScreen({ tool, context, onAction, actions, linkFor, accepts, disabledReason });

  const off = !enabled;
  const blocked = off || Boolean(disabledReason);
  const reason = off ? t.off : disabledReason;

  function toggle() {
    if (blocked) return;
    const next = !open;
    setOpen(next);
    if (next && !asked.current) {
      asked.current = true;
      ask();
    }
  }

  function again() {
    setApplied(new Set());
    ask();
  }

  function apply(id: string, action: SuggestAction) {
    if (action.type === "set_param" && action.origin === "sugestao_ia") {
      setPending({ id, action });
      return;
    }
    commit(id, action);
  }

  function commit(id: string, action: SuggestAction) {
    onAction(action);
    setApplied((current) => new Set(current).add(id));
    announce(t.applied(action.label));
    // On a narrow window the panel would stand between the person and the
    // change it just made: fold it. The answer stays for the next opening.
    if (!wide) setOpen(false);
  }

  if (replaced) return null;

  return (
    <div className={cn("ai-suggest min-w-0", className)}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          size="sm"
          variant="secondary"
          icon={<IconSparkle />}
          disabled={blocked}
          loading={open && state.status === "loading"}
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-describedby={reason ? `${panelId}-hint` : undefined}
          onClick={toggle}
        >
          {t.button}
        </Button>
        {reason ? (
          <span
            id={`${panelId}-hint`}
            className="min-w-0 break-words text-caption text-ink-muted"
          >
            {reason}
          </span>
        ) : state.status === "idle" ? (
          <InfoTip label={t.button} className="-my-1">
            {t.idleHint}
          </InfoTip>
        ) : null}
      </div>

      {open && !blocked ? (
        <Card id={panelId} as="section" aria-label={t.panelTitle} className="mt-2 min-w-0 border-info/40">
          <CardHeader
            title={t.panelTitle}
            headingLevel={2}
            info={t.panelSubtitle}
            actions={
              state.status === "ready" || state.status === "error" ? (
                <Button size="sm" variant="ghost" onClick={again}>
                  {t.refresh}
                </Button>
              ) : null
            }
          />
          <CardBody className="min-w-0 space-y-3">
            {state.status === "loading" ? (
              <div role="status" aria-live="polite" className="space-y-2">
                <p className="text-support text-ink-muted">{t.loading}</p>
                <div aria-hidden className="ai-suggest-cards">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              </div>
            ) : null}

            {state.status === "error" ? (
              <Alert tone="danger" role="alert" title={state.rateLimited ? t.rateLimitedTitle : t.errorTitle}>
                <p className="min-w-0 break-words">{state.message}</p>
                <Button size="sm" variant="secondary" className="mt-2" onClick={again}>
                  {t.retry}
                </Button>
              </Alert>
            ) : null}

            {state.status === "ready" ? (
              <SuggestionAnswer
                data={state.data}
                stale={stale}
                supported={actions}
                linkFor={linkFor}
                accepts={accepts}
                applied={applied}
                onAskAgain={again}
                onApply={apply}
              />
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      <ConfirmDialog
        open={pending !== null}
        title={t.confirmTitle}
        message={pending ? t.confirmMessage(pending.action.label) : undefined}
        confirmLabel={t.confirmAction}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) commit(pending.id, pending.action);
          setPending(null);
        }}
      />
    </div>
  );
}
