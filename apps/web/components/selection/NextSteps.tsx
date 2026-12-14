"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ptBR } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { IconCheck, IconChevronRight } from "@/components/ui/icons";

const t = ptBR.selection;

export interface NextStep {
  id: string;
  label: string;
  /** Null when the step cannot open yet; `blockedHint` then says why. */
  href: string | null;
  blockedHint?: string;
}

const STORAGE_PREFIX = "ms:proximos-passos:";

/** One key per set of candidates, so a new run starts with nothing ticked. */
export function nextStepsKey(ids: number[]): string {
  return STORAGE_PREFIX + ids.join(",").slice(0, 300);
}

const listeners = new Set<() => void>();
/** What was opened when storage refuses to keep it (private mode, full quota). */
const memory = new Map<string, string>();

function readRaw(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function parseOpened(raw: string): string[] {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function writeOpened(key: string, opened: string[]): void {
  const raw = JSON.stringify(opened);
  memory.set(key, raw);
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // The strip still works until the page is closed; it just forgets after.
  }
  listeners.forEach((l) => l());
}

/**
 * D-278: the path after a result, in the method's order (map, sizing, cost,
 * eco, report), as one numbered strip. A step opened from here is ticked on
 * this device for this set of candidates, so the reader sees where they are.
 */
export function NextSteps({ steps, storageKey }: { steps: NextStep[]; storageKey: string }) {
  const raw = useSyncExternalStore(subscribe, () => readRaw(storageKey), () => "");
  const opened = useMemo(() => parseOpened(raw), [raw]);

  const markOpened = (id: string) => {
    if (!opened.includes(id)) writeOpened(storageKey, [...opened, id]);
  };

  return (
    <nav aria-labelledby="proximos-passos-titulo" className="flex flex-col gap-2">
      <h3 id="proximos-passos-titulo" className="text-support font-medium text-ink">
        {t.nextSteps.title}
      </h3>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {steps.map((step, i) => {
          const done = opened.includes(step.id);
          const marker = (
            <span
              aria-hidden
              className={cn(
                "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-caption font-semibold",
                done ? "bg-success text-accent-fg" : "bg-surface-sunken text-ink-muted",
              )}
            >
              {done ? <IconCheck className="h-3.5 w-3.5" /> : i + 1}
            </span>
          );
          return (
            <li key={step.id} data-step={step.id} className="flex items-center gap-1">
              {step.href ? (
                <Link
                  href={step.href}
                  onClick={() => markOpened(step.id)}
                  className="m3-state inline-flex min-h-[40px] items-center gap-2 rounded-control border border-edge bg-surface px-3 text-body text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {marker}
                  {step.label}
                </Link>
              ) : (
                <span
                  aria-describedby={step.blockedHint ? `proximo-passo-${step.id}` : undefined}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-control border border-dashed border-edge px-3 text-body text-ink-muted"
                >
                  {marker}
                  {step.label}
                </span>
              )}
              {done ? <span className="sr-only">{t.nextSteps.opened}</span> : null}
              {i < steps.length - 1 ? (
                <IconChevronRight aria-hidden className="h-4 w-4 shrink-0 text-ink-subtle" />
              ) : null}
            </li>
          );
        })}
      </ol>
      {steps
        .filter((s) => !s.href && s.blockedHint)
        .map((s) => (
          <p key={s.id} id={`proximo-passo-${s.id}`} className="text-caption text-ink-muted">
            {s.blockedHint}
          </p>
        ))}
    </nav>
  );
}
