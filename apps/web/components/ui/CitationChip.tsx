"use client";

import type { ReactNode } from "react";
import { ptBR } from "@/lib/i18n";
import { Popover } from "./Popover";

/**
 * A citation as a small numbered chip that opens the passage it points at.
 *
 * On top of {@link Popover}, so it is click- and keyboard-reachable, closes on
 * Escape and survives sitting inside a paragraph (the panel is portalled). The
 * chip's accessible name says which passage and which source — a bare "2"
 * announced by a screen reader would mean nothing.
 */
export function CitationChip({
  number,
  label,
  title,
  locator,
  credit,
  onOpenSource,
  openSourceLabel,
  children,
}: {
  number: number;
  /** Accessible name: "Trecho 2, de “Apostila de metais”". */
  label: string;
  /** The source's title, shown at the top of the panel. */
  title: string;
  /** Section and page, when known. */
  locator?: string | null;
  /** The credit the source's licence asks for (CC BY-SA, D-97), under the
   * passage as secondary text. Optional metadata, not a data value: when there
   * is none, nothing is drawn — never a dash or an empty line. */
  credit?: ReactNode;
  /** D-218: opens the source itself at this passage, from a button under it. */
  onOpenSource?: () => void;
  /** Its accessible name: "Abrir a fonte no trecho: “Apostila”". */
  openSourceLabel?: string;
  /** The passage itself. */
  children: ReactNode;
}) {
  return (
    <Popover
      label={label}
      className="mx-0.5 align-baseline"
      panelClassName="max-h-80"
      trigger={
        <span className="inline-grid h-5 min-w-5 place-items-center rounded-full bg-brand-100 px-1.5 text-2xs font-semibold tabular-nums text-brand-800">
          {number}
        </span>
      }
    >
      {(close) => (
      <div className="flex flex-col gap-2">
        <p className="text-caption font-semibold text-ink">{title}</p>
        {locator ? <p className="text-2xs text-ink-muted">{locator}</p> : null}
        <blockquote className="whitespace-pre-line border-l-2 border-brand-300 pl-2 text-caption text-ink">
          {children}
        </blockquote>
        {credit ? <p className="text-caption text-ink-muted">{credit}</p> : null}
        {onOpenSource ? (
          <button
            type="button"
            aria-label={openSourceLabel}
            onClick={() => {
              close();
              onOpenSource();
            }}
            className="self-start rounded-control text-caption font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-800"
          >
            {ptBR.notebooks.openAtPassage}
          </button>
        ) : null}
      </div>
      )}
    </Popover>
  );
}
