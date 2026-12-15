"use client";

import { useState } from "react";
import { ptBR } from "@/lib/i18n";
import { Button } from "./Button";

const t = ptBR.ui;

/** How many rows a long list draws at a time (D-280); the Comparar table uses the same. */
export const ROW_CHUNK = 100;

/**
 * D-280 (C5 of the UX plan): a long list drawn in parts. The rows past `shown` are not in the
 * document until asked for, so a ranking of thousands does not put thousands of rows on the
 * screen at once.
 *
 * Chosen over windowing (rows recycled as one scrolls) on purpose: here every drawn row is a real
 * row, so "find in page", a screen reader's row count and the keyboard all keep working, and the
 * table's "Copiar tabela" copies everything from the data, never from what is drawn.
 */
export function useRowChunks(total: number, chunk: number = ROW_CHUNK) {
  const [shown, setShown] = useState(chunk);
  return {
    shown: Math.min(shown, total),
    more: () => setShown((n) => n + chunk),
    all: () => setShown(total),
    chunk,
  };
}

export function ShowMoreRows({
  shown,
  total,
  chunk,
  onMore,
  onAll,
}: {
  shown: number;
  total: number;
  chunk: number;
  onMore: () => void;
  onAll: () => void;
}) {
  if (shown >= total) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-support text-ink-subtle">{t.rowsShown(shown, total)}</span>
      <Button size="sm" variant="secondary" onClick={onMore}>
        {t.showMore(Math.min(chunk, total - shown))}
      </Button>
      <Button size="sm" variant="link" onClick={onAll}>
        {t.showAll}
      </Button>
    </div>
  );
}
