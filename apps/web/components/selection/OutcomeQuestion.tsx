"use client";

import { ptBR } from "@/lib/i18n";
import { useLocalString, writeLocalString } from "@/lib/localStore";
import { trackUsage } from "@/lib/usage";
import { Button } from "@/components/ui/Button";

const t = ptBR.selection.outcome;

const STORAGE_PREFIX = "ms:pergunta-fim:";

/** One key per set of candidates: the question comes back only for a new result. */
export function outcomeKey(ids: number[]): string {
  return STORAGE_PREFIX + ids.join(",").slice(0, 300);
}

const ANSWERS = [
  { id: "sim", label: t.yes, value: 1 },
  { id: "parte", label: t.partly, value: 0.5 },
  { id: "nao", label: t.no, value: 0 },
] as const;

/**
 * D-279 (D3 of the UX plan): one line at the end of the selection, "Conseguiu
 * o que queria?". The answer goes to the usage events as a number (1, 0.5, 0)
 * with the screen and nothing else; this device remembers it was answered for
 * these candidates, so the question does not repeat on every visit.
 */
export function OutcomeQuestion({ storageKey }: { storageKey: string }) {
  const answered = useLocalString(storageKey);

  if (answered) {
    return (
      <p role="status" className="text-caption text-ink-muted">
        {t.thanks}
      </p>
    );
  }

  return (
    <div
      role="group"
      aria-labelledby="pergunta-fim-titulo"
      className="flex flex-wrap items-center gap-2"
    >
      <p id="pergunta-fim-titulo" className="text-support text-ink">
        {t.question}
      </p>
      {ANSWERS.map((a) => (
        <Button
          key={a.id}
          variant="ghost"
          size="sm"
          onClick={() => {
            trackUsage("answer", "selecao", a.value);
            writeLocalString(storageKey, a.id);
          }}
        >
          {a.label}
        </Button>
      ))}
    </div>
  );
}
