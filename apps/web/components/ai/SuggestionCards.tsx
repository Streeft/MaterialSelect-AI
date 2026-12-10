"use client";

import Link from "next/link";
import { isInternalPath, visibleActions } from "@/lib/ai/suggest";
import { suggestText as t } from "@/lib/i18n-suggest";
import type { SuggestAction, SuggestActionType, Suggestion, SuggestionsOut } from "@/lib/types";
import { Alert, Badge, Button, Disclosure } from "@/components/ui";

/**
 * The answer of "Sugestão da IA" (D-229): notice, summary, up to three cards with
 * their action buttons, and what the server refused. Drawn by `AISuggestPanel`
 * and, since D-266, by the conversation bubble with the handlers the screen
 * registered. A button acts only on its click, through `onApply`.
 */
export function SuggestionAnswer({
  data,
  stale,
  supported,
  linkFor,
  accepts,
  applied,
  onAskAgain,
  onApply,
}: {
  data: SuggestionsOut;
  stale: boolean;
  supported: readonly SuggestActionType[];
  linkFor?: (action: SuggestAction) => string | null;
  accepts?: (action: SuggestAction) => boolean;
  applied: ReadonlySet<string>;
  onAskAgain: () => void;
  onApply: (id: string, action: SuggestAction) => void;
}) {
  const cards = data.suggestions ?? [];
  const rejected = data.rejected ?? [];
  return (
    <>
      {data.degraded ? (
        <Alert tone="warning" role="status" title={t.degradedTitle}>
          {data.notice || t.degradedFallback}
        </Alert>
      ) : data.notice ? (
        <p className="min-w-0 break-words text-support text-ink-muted">{data.notice}</p>
      ) : null}

      {stale ? (
        <Alert tone="info" role="status">
          <p className="min-w-0 break-words">{t.stale}</p>
          <Button size="sm" variant="secondary" className="mt-2" onClick={onAskAgain}>
            {t.askAgain}
          </Button>
        </Alert>
      ) : null}

      {data.summary ? <p className="min-w-0 break-words text-body text-ink">{data.summary}</p> : null}

      {cards.length === 0 ? (
        <p className="text-support text-ink-muted">{t.empty}</p>
      ) : (
        <ul aria-label={t.listLabel} className="ai-suggest-cards">
          {cards.map((card, index) => (
            <li key={`${index}:${card.title}`} className="min-w-0">
              <SuggestionCard
                card={card}
                prefix={String(index)}
                supported={supported}
                linkFor={linkFor}
                accepts={accepts}
                applied={applied}
                onApply={onApply}
              />
            </li>
          ))}
        </ul>
      )}

      {rejected.length > 0 ? (
        <Disclosure summary={<span className="text-caption">{t.rejected(rejected.length)}</span>} flush>
          <ul className="list-disc space-y-1 pl-5 pt-2 text-caption text-ink-muted">
            {rejected.map((reason, index) => (
              <li key={`${index}:${reason}`} className="min-w-0 break-words">
                {reason}
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}

      <div className="flex min-w-0 flex-wrap items-center gap-2 text-caption text-ink-subtle">
        {data.simulated ? <Badge tone="info">{t.simulated}</Badge> : null}
        {data.cached ? <span>{t.cached}</span> : null}
        {data.disclaimer ? <span className="min-w-0 break-words">{data.disclaimer}</span> : null}
      </div>
    </>
  );
}

export function SuggestionCard({
  card,
  prefix,
  supported,
  linkFor,
  accepts,
  applied,
  onApply,
}: {
  card: Suggestion;
  prefix: string;
  supported: readonly SuggestActionType[];
  linkFor?: (action: SuggestAction) => string | null;
  accepts?: (action: SuggestAction) => boolean;
  applied: ReadonlySet<string>;
  onApply: (id: string, action: SuggestAction) => void;
}) {
  const actions = visibleActions(card, supported, accepts);
  return (
    <article className="flex h-full min-w-0 flex-col gap-2 rounded-card border border-line bg-panel p-3">
      <h3 className="min-w-0 break-words text-body font-semibold text-ink">{card.title}</h3>
      <p className="min-w-0 break-words text-support text-ink-muted">{card.body}</p>
      {actions.length > 0 ? (
        <div role="group" aria-label={t.actionsLabel(card.title)} className="mt-auto flex min-w-0 flex-wrap gap-2 pt-1">
          {actions.map((action, index) => {
            const id = `${prefix}:${index}`;
            const href = action.type === "open_route" ? action.path : (linkFor?.(action) ?? null);
            if (href !== null && isInternalPath(href)) {
              return (
                <Link
                  key={id}
                  href={href}
                  className="msds-btn msds-btn-secondary msds-btn-sm min-w-0 max-w-full break-words"
                >
                  {action.label}
                </Link>
              );
            }
            const done = applied.has(id);
            return (
              <Button
                key={id}
                size="sm"
                variant={done ? "tonal" : "secondary"}
                className="min-w-0 max-w-full"
                onClick={() => onApply(id, action)}
              >
                {action.label}
                {done ? <span className="sr-only"> ({t.appliedMark})</span> : null}
              </Button>
            );
          })}
        </div>
      ) : null}
    </article>
  );
}
