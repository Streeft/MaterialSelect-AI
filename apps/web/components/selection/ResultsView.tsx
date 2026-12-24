"use client";

import { ComputedCrystalsNote } from "@/components/ComputedCrystalsNote";
import { useState, type ReactNode } from "react";
import type { Candidate, Contribution, RunResult } from "@/lib/types";
import Link from "next/link";
import { ptBR } from "@/lib/i18n";
import { dimensionName, formatNumber, formatScore, prettyUnit } from "@/lib/format";
import { OKABE_ITO } from "@/lib/design/palette";
import {
  Alert,
  Badge,
  Bar,
  ButtonLink,
  Card,
  ShowMoreRows,
  useRowChunks,
  CardBody,
  DemoDataBadge,
  EmptyState,
  InfoTip,
  MissingValue,
  Section,
  TBody,
  THead,
  Table,
  TableScroll,
  Td,
  Th,
  RowHeader,
  Tabs,
  Tr,
  type TabItem,
} from "@/components/ui";
import { candidatesTsv } from "@/lib/selection/copyTable";
import { funnelTsv, stagesTsv } from "@/lib/copyTables";
import { copyTablesText } from "@/lib/i18n-copy-tables";
import { encodeIdList } from "@/lib/idList";
import { mapHrefForStudy } from "@/app/app/mapas/mapUrl";
import { usePrefetchMapData } from "@/app/app/mapas/prefetch";
import { CopyTableButton } from "./CopyTableButton";
import { NextSteps, nextStepsKey, type NextStep } from "./NextSteps";
import { OutcomeQuestion, outcomeKey } from "./OutcomeQuestion";
import { FunnelRow, percent } from "./FunnelRow";
import { ExpressionLabel } from "@/components/expression/ExpressionLabel";
import { wizardText } from "@/lib/i18n-selection-wizard";
import { CandidateExplorer } from "./CandidateExplorer";
import { CandidatePeek } from "./CandidatePeek";
import { TakeManyToTrayButton } from "@/components/tray/AddToTray";
import { costHrefForStudy, ecoHrefForStudy, solverHrefForStudy } from "@/lib/studyLinks";
import { EliminatedList } from "./EliminatedList";

const t = ptBR.selection;

/** The score broken into its criteria, as widths and as written numbers. */
function Contributions({
  contributions,
  score,
}: {
  contributions: Contribution[];
  score: number;
}) {
  if (contributions.length === 0) return null;
  return (
    <div className="max-w-md">
      <span className="flex h-2 overflow-hidden rounded-full bg-surface-sunken" aria-hidden="true">
        {contributions.map((c, i) => (
          <span
            key={c.key}
            className="block h-full"
            style={{
              width: `${percent(c.contribution, score)}%`,
              backgroundColor: OKABE_ITO[i % OKABE_ITO.length],
            }}
          />
        ))}
      </span>
      {/* The bar is decoration; this list is the encoding. Colour alone would
          put the whole breakdown in the channel that fails first (D-24). */}
      <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
        {contributions.map((c, i) => (
          <div key={c.key} className="flex items-baseline gap-1 text-2xs">
            <dt className="flex items-center gap-1 text-ink-muted">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: OKABE_ITO[i % OKABE_ITO.length] }}
              />
              {c.label}
            </dt>
            <dd
              className="tabular-nums text-ink-muted"
              title={`${t.weight} ${formatScore(c.weight)} × ${formatScore(c.normalized)}`}
            >
              {formatScore(c.contribution, 3)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** One line of the provenance list, or nothing when there is nothing to say. */
function ProvenanceItem({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-edge-subtle py-2 last:border-b-0 sm:flex-row sm:gap-3">
      <dt className="text-caption font-medium text-ink-muted sm:w-56 sm:shrink-0">{term}</dt>
      <dd className="min-w-0 text-body text-ink">{children}</dd>
    </div>
  );
}


/**
 * Who won is picked by the backend (`RunResult.winner`, D-85, ADR 0004): the
 * screen, an exported report and a saved study must name the same winner, so
 * this view only reads it. The adapter below keeps the card's shape (camelCase,
 * a closed union) and reads nothing but the response.
 */
export type Winner =
  | {
      kind: "ranked";
      names: string[];
      score: number;
      method: string;
      contributions: Contribution[];
      indexValue: number | null;
    }
  | { kind: "index"; names: string[]; value: number; maximize: boolean }
  | { kind: "none"; reason: "no_candidates" | "no_objective" | "no_defined_index" };

function readWinner(result: RunResult): Winner {
  const w = result.winner;
  if (w.kind === "ranked" && w.score !== null && w.method !== null) {
    return {
      kind: "ranked",
      names: w.names,
      score: w.score,
      method: w.method,
      contributions: w.contributions,
      indexValue: w.index_value,
    };
  }
  if (w.kind === "index" && w.value !== null && w.maximize !== null) {
    return { kind: "index", names: w.names, value: w.value, maximize: w.maximize };
  }
  return { kind: "none", reason: w.reason ?? "no_objective" };
}

function WinnerCard({ result, winner }: { result: RunResult; winner: Winner }) {
  const passed = t.winnerPassed(result.initial_count, result.final_count);
  if (winner.kind === "none") {
    return (
      <Card>
        <CardBody className="space-y-1">
          <h2 className="text-base font-semibold text-ink">{t.winnerNoneTitle}</h2>
          <p className="text-body text-ink-muted">{t.winnerNone[winner.reason]}</p>
          <p className="text-caption text-ink-muted">{passed}</p>
        </CardBody>
      </Card>
    );
  }
  const title =
    winner.names.length > 1
      ? t.winnerTie(winner.names.join(" e "))
      : t.winnerTitle(winner.names[0] ?? "");
  // The criteria that weighed most, for display only: ordered, never recomputed.
  const heaviest =
    winner.kind === "ranked" && winner.method === "weighted_sum"
      ? [...winner.contributions].sort((a, b) => b.contribution - a.contribution).slice(0, 3)
      : [];
  return (
    <Card className="border-success">
      <CardBody className="space-y-2">
        <p className="text-caption font-semibold text-success-fg">
          {t.winnerEyebrow}
        </p>
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <ul className="space-y-1 text-body text-ink-muted">
          {winner.kind === "ranked" && (
            <li>
              {winner.method === "topsis"
                ? t.winnerTopsis(formatScore(winner.score, 3))
                : winner.method === "promethee"
                  ? t.winnerPromethee(formatScore(winner.score, 3))
                  : t.winnerWeighted(formatScore(winner.score, 3))}
            </li>
          )}
          {heaviest.length > 0 && (
            <li>
              {t.winnerHeaviest}{" "}
              {heaviest.map((c, i) => (
                <span key={c.key} className="whitespace-nowrap">
                  {i > 0 ? " · " : ""}
                  {c.label} <span className="tabular-nums">{formatScore(c.contribution, 3)}</span>
                </span>
              ))}
            </li>
          )}
          {winner.kind === "ranked" && winner.indexValue !== null && result.index && (
            <li>{t.winnerIndexValue(result.index.name ?? t.customIndex, formatNumber(winner.indexValue))}</li>
          )}
          {winner.kind === "index" && (
            <li>
              {t.winnerByIndex(
                result.index?.name ?? t.customIndex,
                formatNumber(winner.value),
                winner.maximize,
              )}
            </li>
          )}
          <li>{passed}</li>
        </ul>
      </CardBody>
    </Card>
  );
}

/** The first five, as the backend ordered them — the rest is in "Ranking". */
/**
 * D-269: a candidate's name. For a material it opens the sheet beside the
 * result (`CandidatePeek`), so the reader comes back to the study by closing
 * it; a process keeps its plain name.
 */
function CandidateName({
  candidate,
  universe,
  onOpen,
}: {
  candidate: Candidate;
  universe: RunResult["universe"];
  onOpen: (target: { id: number; name: string }) => void;
}) {
  if (universe !== "material") return <>{candidate.name}</>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={t.peek.open(candidate.name)}
      className="text-left font-medium text-brand-700 underline decoration-brand-700/40 underline-offset-2 hover:decoration-brand-700"
      onClick={() => onOpen({ id: candidate.record_id, name: candidate.name })}
    >
      {candidate.name}
    </button>
  );
}

function TopCandidates({
  result,
  undefinedReasonById,
  onOpen,
}: {
  result: RunResult;
  undefinedReasonById: Map<number, string | null>;
  onOpen: (target: { id: number; name: string }) => void;
}) {
  const { candidates, ranking, index } = result;
  const top = candidates.slice(0, 5);
  return (
    <TableScroll label={t.top5Title}>
      <Table>
        <THead>
          <Tr>
            {ranking && <Th numeric>{t.rank}</Th>}
            <Th>{ptBR.catalog.columnName}</Th>
            <Th>{ptBR.catalog.columnClass}</Th>
            {index && <Th numeric>{t.indexValue}</Th>}
            {ranking && <Th>{t.score}</Th>}
          </Tr>
        </THead>
        <TBody>
          {top.map((c) => {
            const reason = undefinedReasonById.get(c.record_id);
            return (
              <Tr key={c.record_id} className={c.rank === 1 ? "bg-success-soft" : undefined}>
                {ranking && (
                  <Td numeric className="font-semibold">
                    {c.rank ?? <MissingValue />}
                  </Td>
                )}
                <RowHeader className="text-brand-700">
                  <CandidateName candidate={c} universe={result.universe} onOpen={onOpen} />
                </RowHeader>
                <Td className="text-ink-muted">{c.class_name}</Td>
                {index && (
                  <Td numeric>
                    {c.index_value === null ? (
                      <span className="inline-flex flex-col items-end gap-0.5">
                        <MissingValue />
                        {reason ? (
                          <span className="text-2xs font-normal text-ink-muted">{reason}</span>
                        ) : null}
                      </span>
                    ) : (
                      formatNumber(c.index_value)
                    )}
                  </Td>
                )}
                {ranking && (
                  <Td>
                    <span className="tabular-nums text-ink-muted">
                      {c.score !== null ? formatScore(c.score, 3) : <MissingValue />}
                    </span>
                  </Td>
                )}
              </Tr>
            );
          })}
        </TBody>
      </Table>
    </TableScroll>
  );
}

/** The tabs of the results screen (D-85), in reading order. */
export type ResultsTab =
  | "resumo"
  | "ranking"
  | "material"
  | "eliminados"
  | "sensibilidade"
  | "origem";

/**
 * Where each old section address now lives. The blocks kept their ids, so a
 * link pasted before the tabs existed ("…#excluidos") still lands on the right
 * content: the hash chooses the tab, and the tab holds the block.
 */
const TAB_BY_HASH: Record<string, ResultsTab> = {
  resumo: "resumo",
  vencedor: "resumo",
  candidatos: "ranking",
  contribuicoes: "ranking",
  // D-210: why each material is standing, with map and comparator actions.
  "por-material": "material",
  funil: "eliminados",
  excluidos: "eliminados",
  sensibilidade: "sensibilidade",
  proveniencia: "origem",
};

function tabFromHash(): ResultsTab | null {
  if (typeof window === "undefined") return null;
  return TAB_BY_HASH[window.location.hash.replace(/^#/, "")] ?? null;
}

/**
 * The run's answer, summary first (D-85): who won and why, the top five, then
 * everything else in tabs — the full ranking, what was eliminated, the
 * sensitivity check and where every number came from. Nothing that was on the
 * old six-block page is gone; it is one tab away instead of one long scroll.
 */
/** The candidates in the ranking's order when there is one, else as the run listed them. */
function rankedIds(result: RunResult): number[] {
  const ranked = result.ranking?.ranked;
  if (ranked && ranked.length > 0) {
    return [...ranked].sort((a, b) => a.rank - b.rank).map((r) => r.record_id);
  }
  return result.candidates.map((c) => c.record_id);
}

/**
 * D-278: the path after this result — map, sizing, cost, eco, report — each
 * step carrying the candidates in the ranking's order (D-270). A process run
 * has no material calculators, so it goes from the map to the report.
 */
function studySteps(result: RunResult, reportStudyId: number | null): NextStep[] {
  const ids = rankedIds(result);
  const topId = result.ranking?.ranked.find((r) => r.rank === 1)?.record_id;
  const material = result.universe === "material";
  const steps: NextStep[] = [
    {
      id: "mapa",
      label: t.nextSteps.map,
      // D-269: with the study's index, the map opens with its line drawn.
      href: mapHrefForStudy(ids, topId, material ? (result.index ?? null) : null),
    },
  ];
  if (material) {
    steps.push({
      id: "dimensionar",
      label: t.continueSolver,
      href: solverHrefForStudy(ids, result.index?.expression ?? null),
    });
    const cost = costHrefForStudy(ids);
    if (cost) steps.push({ id: "custo", label: t.continueCost, href: cost });
    const eco = ecoHrefForStudy(ids);
    if (eco) steps.push({ id: "eco", label: t.continueEco, href: eco });
  }
  steps.push({
    id: "laudo",
    label: t.nextSteps.report,
    href: reportStudyId ? `/app/selecao/laudo?estudo=${reportStudyId}` : null,
    blockedHint: t.nextSteps.reportNeedsSave,
  });
  return steps;
}

export function ResultsView({
  result,
  initialTab,
  reportStudyId = null,
}: {
  result: RunResult;
  initialTab?: ResultsTab;
  /** The saved study, when there is one: the report step opens only for it. */
  reportStudyId?: number | null;
}) {
  const [tab, setTab] = useState<ResultsTab>(() => initialTab ?? tabFromHash() ?? "resumo");
  const { funnel, candidates, index, ranking } = result;
  // D-280 (C7): the map is the first next step; warm its lists while the result is read.
  usePrefetchMapData(candidates.length > 0 && result.universe === "material");
  // D-280 (C5): the ranking is drawn in parts of 100; the copy still takes every row.
  const rows = useRowChunks(candidates.length);
  // P0-1: the per-stage summary only appears when there is a pipeline to
  // summarise. For a single-stage study the funnel below already *is* the
  // pipeline, and a one-row table above it would say the same thing twice.
  const stages = result.stages.length > 1 ? result.stages : [];
  // Why an index came out undefined for a given material. The backend says so
  // per material, and an absence without its reason is just a hole in a table.
  const undefinedReasonById = new Map(
    index?.values
      .filter((v) => v.value === null)
      .map((v) => [v.record_id, v.undefined_reason] as const) ?? [],
  );

  const withContributions = ranking?.ranked.filter((r) => r.contributions.length > 0) ?? [];
  // Weights are per criterion and identical across materials, so any ranked row
  // reports them; the first one that has a breakdown at all is enough.
  const weightRows = withContributions[0]?.contributions ?? [];

  const winner = readWinner(result);
  // D-269: the candidate whose sheet is open beside the result.
  const [peek, setPeek] = useState<{ id: number; name: string } | null>(null);

  const tabs: TabItem<ResultsTab>[] = [
    { id: "resumo", label: t.tabSummary },
    { id: "ranking", label: t.tabRanking, meta: candidates.length },
    { id: "material", label: wizardText.explain.tab },
    { id: "eliminados", label: t.tabExcluded },
    { id: "sensibilidade", label: t.tabSensitivity },
    { id: "origem", label: t.tabProvenance },
  ];

  return (
    <div className="space-y-6">
      {peek ? <CandidatePeek candidate={peek} onClose={() => setPeek(null)} /> : null}
      {/* D-265: the server says whether these candidates rest on demonstration data. */}
      <DemoDataBadge includesDemo={result.includes_demo} />
      <ComputedCrystalsNote leftOut={result.computed_left_out} />
      {/* The answer first: who won, and why — or, honestly, that nobody did. */}
      <WinnerCard result={result} winner={winner} />

      <Tabs label={t.resultsTabs} items={tabs} value={tab} onChange={setTab} panelClassName="pt-4">
        {tab === "resumo" && (
          <div className="space-y-5">
            {candidates.length === 0 ? (
              <Alert tone="warning">{t.emptyResults}</Alert>
            ) : (
              <>
                <TopCandidates
                  result={result}
                  undefinedReasonById={undefinedReasonById}
                  onOpen={setPeek}
                />
                {candidates.length > 0 && (
                  <NextSteps
                    steps={studySteps(result, reportStudyId)}
                    storageKey={nextStepsKey(rankedIds(result))}
                  />
                )}
                {candidates.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    <ButtonLink
                      href={`/app/comparar?materiais=${encodeIdList(candidates.map((c) => c.record_id))}`}
                      variant="secondary"
                    >
                      {t.compareCandidates}
                    </ButtonLink>
                    {/* D-269: the candidates go to the tray, which Custo, Eco,
                        Comparar, Mapas and Dimensionar read — no retyping. */}
                    {result.universe === "material" ? (
                      <TakeManyToTrayButton ids={candidates.map((c) => c.record_id)} />
                    ) : null}
                  </div>
                )}
                {candidates.length > 0 && (
                  <OutcomeQuestion storageKey={outcomeKey(rankedIds(result))} />
                )}
              </>
            )}
            <p className="text-caption text-ink-muted">
              {t.funnelLine(result.initial_count, result.final_count)}
            </p>
          </div>
        )}

        {tab === "ranking" && (
          <div className="space-y-6">
            {candidates.length === 0 && <Alert tone="warning">{t.emptyResults}</Alert>}
      {/* Candidates + ranking */}
      {candidates.length > 0 && (
        <Section
          id="candidatos"
          title={ranking ? t.ranking : t.candidates}
          actions={<CopyTableButton getText={() => candidatesTsv(result)} />}
        >
          <TableScroll label={ranking ? t.ranking : t.candidates}>
            <Table>
              <THead>
                <Tr>
                  {ranking && <Th numeric>{t.rank}</Th>}
                  <Th>{ptBR.catalog.columnName}</Th>
                  <Th>{ptBR.catalog.columnClass}</Th>
                  {index && (
                    <Th numeric>
                      {t.indexValue}
                      {index.dimension && index.dimension !== "dimensionless" && (
                        <span className="ml-1 font-normal normal-case text-ink-subtle">
                          [{prettyUnit(index.dimension)}]
                        </span>
                      )}
                    </Th>
                  )}
                  {ranking && <Th>{t.score}</Th>}
                </Tr>
              </THead>
              <TBody>
                {candidates.slice(0, rows.shown).map((c) => {
                  const reason = undefinedReasonById.get(c.record_id);
                  return (
                    <Tr key={c.record_id} className={c.rank === 1 ? "bg-success-soft" : undefined}>
                      {ranking && (
                        <Td numeric className="font-semibold">
                          {c.rank ?? <MissingValue />}
                        </Td>
                      )}
                      <RowHeader className="text-brand-700">
                        <CandidateName candidate={c} universe={result.universe} onOpen={setPeek} />
                      </RowHeader>
                      <Td className="text-ink-muted">{c.class_name}</Td>
                      {index && (
                        <Td numeric>
                          {c.index_value === null ? (
                            <span className="inline-flex flex-col items-end gap-0.5">
                              <MissingValue />
                              {reason ? (
                                <span className="text-2xs font-normal text-ink-muted">
                                  {reason}
                                </span>
                              ) : null}
                            </span>
                          ) : (
                            formatNumber(c.index_value)
                          )}
                        </Td>
                      )}
                      {ranking && (
                        <Td>
                          <div className="flex items-center gap-2">
                            <Bar value={c.score} className="h-2 w-24" />
                            <span className="tabular-nums text-ink-muted">
                              {c.score !== null ? formatScore(c.score, 3) : <MissingValue />}
                            </span>
                          </div>
                        </Td>
                      )}
                    </Tr>
                  );
                })}
              </TBody>
            </Table>
          </TableScroll>
          <ShowMoreRows
            shown={rows.shown}
            total={candidates.length}
            chunk={rows.chunk}
            onMore={rows.more}
            onAll={rows.all}
          />
        </Section>
      )}

      {/* Where each score came from. Its own block: inside the ranking table the
          breakdown competed with the ranking for the same glance, and it is the
          part someone actually argues about. */}
      {withContributions.length > 0 && (
        <Section id="contribuicoes" title={t.contributions} info={t.contributionsHint}>
          <ul className="space-y-3">
            {withContributions.map((r) => (
              <li key={r.record_id} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-body font-medium text-ink">{r.name}</span>
                  <span className="text-2xs tabular-nums text-ink-subtle">
                    {t.score}: {formatScore(r.score, 3)}
                  </span>
                </div>
                <Contributions contributions={r.contributions} score={r.score} />
              </li>
            ))}
          </ul>
        </Section>
      )}

          </div>
        )}

        {tab === "material" && <CandidateExplorer result={result} />}

        {tab === "eliminados" && (
          <div className="space-y-6">
      <Section
        id="funil"
        title={t.funnel}
        info={t.funnelHint}
        actions={
          <>
            <span className="text-caption text-ink-muted">
              {t.candidates}: <strong className="text-brand-700">{result.final_count}</strong> {t.of}{" "}
              {result.initial_count}
            </span>
            <CopyTableButton
              ariaLabel={copyTablesText.funnel.aria}
              getText={() => funnelTsv(result.initial_count, funnel)}
            />
          </>
        }
      >
        <ol className="space-y-2">
          <FunnelRow
            label={t.initial}
            remaining={result.initial_count}
            initial={result.initial_count}
            eliminated={null}
            tone="neutral"
          />
          {funnel.map((step, i) => (
            <FunnelRow
              key={i}
              label={step.label}
              undetermined={step.undetermined ?? null}
              withoutLevel={step.without_level ?? null}
              remaining={step.remaining}
              initial={result.initial_count}
              // What this stage removed, from the counts the backend sent.
              eliminated={(funnel[i - 1]?.remaining ?? result.initial_count) - step.remaining}
            />
          ))}
        </ol>

        {stages.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <div className="mb-2 flex justify-end">
              <CopyTableButton
                ariaLabel={copyTablesText.stages.aria}
                getText={() => stagesTsv(stages)}
              />
            </div>
            {/* D-272: the caption was the explanation; the "i" sits by the first header and the table keeps a name. */}
            <table className="w-full text-body" aria-label={t.stagesTitle}>
              <thead>
                <tr className="text-left text-caption font-semibold text-ink-muted">
                  <th className="py-1 pr-3">
                    <span className="inline-flex items-center gap-1">
                      {t.stagesTitle}
                      <InfoTip label={t.stagesTitle} className="-my-1">
                        {t.stagesHint}
                      </InfoTip>
                    </span>
                  </th>
                  <th className="py-1 pr-3">{t.stagePassedAlone}</th>
                  <th className="py-1 pr-3">{t.stageRemaining}</th>
                </tr>
              </thead>
              <tbody>
                {stages.map((stage) => (
                  <tr key={stage.position} className="border-t border-edge">
                    <td className="py-1 pr-3">
                      {stage.label || t.stageNumber(stage.position + 1, stage.kind)}
                      {!stage.enabled && (
                        <span className="ml-2 text-caption text-ink-muted">({t.stageDisabled})</span>
                      )}
                    </td>
                    <td className="py-1 pr-3 tabular-nums">{formatNumber(stage.passed)}</td>
                    <td className="py-1 pr-3 tabular-nums">{formatNumber(stage.remaining)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* D-240: which material fell, and at which step. */}
      {result.eliminated && (
        <EliminatedList records={result.eliminated} universe={result.universe} />
      )}

      {/* Excluded for missing data */}
      {ranking && ranking.excluded.length > 0 && (
        <Section id="excluidos" title={t.excludedTitle} info={t.excludedHint}>
          <Alert tone="warning">
            <ul className="space-y-1">
              {ranking.excluded.map((e) => (
                <li key={e.record_id} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-medium">{e.name}</span>
                  <MissingValue />
                  <span className="text-2xs">
                    {t.missing}: {e.missing_labels.join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          </Alert>
        </Section>
      )}

          </div>
        )}

        {tab === "sensibilidade" && (
          <div className="space-y-6">
            {!(ranking && ranking.sensitivity.length > 0) && (
              <EmptyState title={t.sensitivityNone} />
            )}
      {/* Sensitivity */}
      {ranking && ranking.sensitivity.length > 0 && (
        <Section id="sensibilidade" title={t.sensitivity} info={t.sensitivityHint}>
          <TableScroll label={t.sensitivity}>
            <Table>
              <THead>
                <Tr>
                  <Th>{t.scenario}</Th>
                  <Th>{t.topMaterial}</Th>
                  <Th>
                    <span className="sr-only">{t.changed}</span>
                  </Th>
                </Tr>
              </THead>
              <TBody>
                {ranking.sensitivity.map((s, i) => (
                  <Tr key={i}>
                    <Td className="text-ink-muted">{s.description}</Td>
                    <Td>{s.top_record_name ?? <MissingValue />}</Td>
                    <Td>
                      <Badge tone={s.changed ? "warning" : "success"}>
                        {s.changed ? t.changed : t.unchanged}
                      </Badge>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </TableScroll>
        </Section>
      )}

          </div>
        )}

        {tab === "origem" && (
          <div className="space-y-6">
      {/* What produced these numbers. Everything here is echoed back from the
          run itself — nothing is recomputed, and nothing is filled in when the
          study did not use it. */}
      <Section id="proveniencia" title={t.provenanceTitle} info={t.provenanceHint}>
        <dl className="rounded-card border border-edge bg-surface-raised px-4 py-1">
          <ProvenanceItem term={t.provCombinator}>{result.combinator}</ProvenanceItem>
          <ProvenanceItem term={t.provConstraints}>
            {funnel.length === 0 ? (
              <span className="text-ink-muted">{t.noConstraints}</span>
            ) : (
              <ol className="list-decimal space-y-0.5 pl-4">
                {funnel.map((step, i) => (
                  <li key={i}>
                    {step.label}{" "}
                    <span className="tabular-nums text-ink-muted">→ {step.remaining}</span>
                  </li>
                ))}
              </ol>
            )}
          </ProvenanceItem>
          <ProvenanceItem term={t.provIndexExpression}>
            {index ? (
              <ExpressionLabel
                expression={index.expression}
                universe={result.universe}
                className="text-body"
              />
            ) : (
              <span className="text-ink-muted">{t.provNone}</span>
            )}
          </ProvenanceItem>
          {index && (
            <>
              <ProvenanceItem term={t.provIndexGoal}>
                {index.goal === "minimize" ? t.minimize : t.maximize}
              </ProvenanceItem>
              <ProvenanceItem term={t.provIndexDimension}>
                {dimensionName(index.dimension)}
              </ProvenanceItem>
              <ProvenanceItem term={t.provIndexDefined}>
                <span className="tabular-nums">
                  {index.defined_count} {t.of} {index.defined_count + index.undefined_count}
                </span>
              </ProvenanceItem>
            </>
          )}
          <ProvenanceItem term={t.method}>
            {ranking ? (
              ranking.method === "topsis" ? (
                t.methodTopsis
              ) : ranking.method === "promethee" ? (
                t.methodPromethee
              ) : (
                t.methodWeightedSum
              )
            ) : (
              <span className="text-ink-muted">{t.provNone}</span>
            )}
          </ProvenanceItem>
          {/* Normalization is only a real, separate step for weighted_sum —
              TOPSIS and PROMETHEE II fix their own internally (see
              RankingIn's docstring on the backend and `ranking.normalization`
              there being the method's own name, not an actual normalization
              choice) — so this row would otherwise claim a normalization that
              was never applied. Mirrors the objective step's own
              `method === "weighted_sum"` gate on this same input. */}
          {ranking && ranking.method === "weighted_sum" && (
            <ProvenanceItem term={t.normalization}>
              {ranking.normalization === "vector" ? t.normVector : t.normMinmax}
            </ProvenanceItem>
          )}
          <ProvenanceItem term={t.provCriteria}>
            {!ranking ? (
              <span className="text-ink-muted">{t.provNone}</span>
            ) : weightRows.length > 0 ? (
              <ul className="space-y-0.5">
                {weightRows.map((c) => (
                  <li key={c.key}>
                    {c.label}{" "}
                    <span className="tabular-nums text-ink-muted">{formatScore(c.weight)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              // No breakdown to read the weights off (every score came out 0).
              // The keys the run received are still the honest answer.
              <span>{ranking.criteria.join(", ")}</span>
            )}
          </ProvenanceItem>
        </dl>
      </Section>

          </div>
        )}
      </Tabs>
    </div>
  );
}
