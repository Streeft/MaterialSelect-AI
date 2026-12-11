"use client";

import { useId, type ReactNode } from "react";
import { InfoTip } from "@/components/ui";
import { IconChevronDown } from "@/components/ui/icons";

/**
 * D-221: one section of the map's inspector — a heading that is a button
 * (Figma's right panel, M3's expandable list item), its body mounted only while
 * open. The summary line says what a folded section holds, so closing one never
 * hides that it is in use ("Escala linear", "2 classes").
 */
export function InspectorSection({
  title,
  summary,
  info,
  open,
  onOpenChange,
  headingId,
  children,
}: {
  title: string;
  /**
   * D-272: what the section is for, behind an "i" by the chevron. Beside the
   * heading's button and not inside it: a button in a button is not a control.
   */
  info?: ReactNode;
  /** One line under a folded heading: what is set in there. */
  summary?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The heading's own id, for a region that is labelled by it. */
  headingId?: string;
  children: ReactNode;
}) {
  const bodyId = useId();
  return (
    <section className="ds-inspector-section relative" aria-labelledby={headingId}>
      {info ? (
        <InfoTip label={title} className="absolute right-11 top-2.5 z-[1]">
          {info}
        </InfoTip>
      ) : null}
      <h2 id={headingId} className="m-0">
        <button
          type="button"
          className="ds-inspector-head m3-state"
          aria-expanded={open}
          aria-controls={open ? bodyId : undefined}
          onClick={() => onOpenChange(!open)}
        >
          <span className={info ? "flex min-w-0 flex-1 flex-col pr-8" : "flex min-w-0 flex-1 flex-col"}>
            <span className="text-body font-semibold text-ink">{title}</span>
            {!open && summary ? (
              <span className="truncate text-caption text-ink-muted">{summary}</span>
            ) : null}
          </span>
          <IconChevronDown aria-hidden className="h-4 w-4 shrink-0 text-ink-muted" />
        </button>
      </h2>
      {open ? (
        <div id={bodyId} className="ds-inspector-body">
          {children}
        </div>
      ) : null}
    </section>
  );
}
