"use client";

import { ptBR } from "@/lib/i18n";
import { Button } from "@/components/ui";

const t = ptBR.computedCrystals;

/**
 * D-309: says that the crystals computed by DFT were set aside, how many (the
 * server's count), and how to bring them in. Nothing shows while the catalogue
 * has none. `onInclude` is absent where a study's own stages decide.
 */
export function ComputedCrystalsNote({
  leftOut,
  included = false,
  onInclude,
  context = "study",
}: {
  leftOut: number | undefined;
  included?: boolean;
  onInclude?: (include: boolean) => void;
  /** Without a button: where the reader is, so the sentence says the right way in. */
  context?: "study" | "panel";
}) {
  if (!included && !leftOut) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-support text-ink-muted">
      <span>
        {included ? t.included : t.leftOut(leftOut ?? 0)}
        {onInclude ? "" : ` ${context === "panel" ? t.howInPanel : t.howInStudy}`}
      </span>
      {onInclude ? (
        <Button size="sm" variant="ghost" onClick={() => onInclude(!included)}>
          {included ? t.remove : t.include}
        </Button>
      ) : null}
    </p>
  );
}
