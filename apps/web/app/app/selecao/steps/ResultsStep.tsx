"use client";

import { Button, EmptyState } from "@/components/ui";
import { ExportButtons } from "@/components/ExportButtons";
import { studyExportUrl } from "@/lib/api";
import { ResultsView } from "@/components/selection/ResultsView";
import { RunComparison } from "@/components/selection/RunComparison";
import { RunHistory } from "@/components/selection/RunHistory";
import { ptBR } from "@/lib/i18n";
import type { RunResult } from "@/lib/types";

const t = ptBR.selection;

/**
 * Step 4: the run's answer (D-85), and — once the same study has run twice in
 * this session — what changed between the two runs (D-210). A run of a saved
 * study also offers that study's history (D-245).
 */
export function ResultsStep({
  result,
  previous,
  runKey,
  canRun,
  offerRun,
  running,
  onRun,
  onGoToLimits,
  savedStudy,
  exportStudyId = null,
  onKept,
}: {
  result: RunResult | null;
  /** The run before `result`, of the same study; `null` when there is none. */
  previous: RunResult | null;
  runKey: number;
  canRun: boolean;
  /** Whether the empty state offers Run itself, or the way to the limits. */
  offerRun: boolean;
  running: boolean;
  onRun: () => void;
  onGoToLimits: () => void;
  /**
   * D-245: the saved study this result is a run of, when it is one (run from
   * "Meus estudos"). Only then is there a history to keep the run in.
   */
  savedStudy?: { id: number; name: string } | null;
  /**
   * D-269: the saved study this result can be exported from. Without one the
   * export is still on screen, off, with the reason written next to it — in
   * the test of the TCC most participants could not find how to export.
   */
  exportStudyId?: number | null;
  onKept?: (result: RunResult) => void;
}) {
  if (!result) {
    // D-202: before any run there is nothing to say about candidates — not
    // "none passed the limits" (that is a result) — only that it has not run,
    // and the way to run it from right here.
    return (
      <EmptyState
        title={t.notRunTitle}
        description={t.notRunDescription}
        action={
          offerRun ? (
            <Button variant="primary" loading={running} disabled={!canRun} onClick={onRun}>
              {running ? t.running : t.run}
            </Button>
          ) : (
            <Button variant="secondary" onClick={onGoToLimits}>
              {t.notRunGoToLimits}
            </Button>
          )
        }
      />
    );
  }
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2">
        {exportStudyId ? (
          <ExportButtons urlFor={(format) => studyExportUrl(exportStudyId, format)} />
        ) : (
          <>
            <Button variant="secondary" aria-disabled="true" title={t.exportNeedsSave}>
              {ptBR.exports.title}
            </Button>
            <span className="text-support text-ink-muted">{t.exportNeedsSave}</span>
          </>
        )}
      </div>
      <ResultsView result={result} reportStudyId={exportStudyId ?? null} />
      {previous && <RunComparison previous={previous} current={result} runKey={runKey} />}
      {savedStudy && onKept ? (
        <RunHistory studyId={savedStudy.id} studyName={savedStudy.name} onKept={onKept} />
      ) : null}
    </div>
  );
}
