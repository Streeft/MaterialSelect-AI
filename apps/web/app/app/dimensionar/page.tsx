"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import {
  enumCodec,
  isStringRecord,
  jsonCodec,
  textCodec,
  useUrlState,
  type UrlCodec,
  type UrlSpec,
} from "@/lib/urlState";
import Link from "next/link";
// D-205: the index as a fraction (D-191), never the slug `modulo_young / densidade`.
import { ExpressionLabel } from "@/components/expression/ExpressionLabel";
import { useQuery } from "@tanstack/react-query";
import { useLiveResult } from "@/lib/useLiveResult";
import { describeApiError } from "@/lib/errors";
import type {
  DefaultsResult,
  LoadCase,
  SolveRequest,
  SolveResult,
  SolverObjective,
  SuggestAction,
} from "@/lib/types";
import { listLoadCases, solveBrief } from "@/lib/api";
import { ptBR } from "@/lib/i18n";
import { formatNumber, prettyUnit } from "@/lib/format";
import { encodeIdList, parseIdList } from "@/lib/idList";
import {
  MAX_LIST_MATERIALS,
  listForSelection,
  selectionHrefForMaterials,
} from "@/lib/selectionList";
import { classVisual } from "@/lib/design/palette";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  ClassBadge,
  EmptyState,
  ErrorState,
  ButtonLink,
  CopyLinkItem,
  InfoTip,
  NumberInput,
  PageHeader,
  SheetSkeleton,
  Select,
  SelectOption,
  StepCard,
  TBody,
  THead,
  DetailRow,
  DetailTh,
  PropertyList,
  Table,
  TableCaption,
  TableScroll,
  Td,
  Th,
  Tr,
} from "@/components/ui";
import { AISuggestPanel } from "@/components/ai/AISuggestPanel";
import { aiField, revealField } from "@/lib/ai/revealField";
import { suggestText } from "@/lib/i18n-suggest";
import { DefaultsGate } from "@/components/layout/DefaultsGate";
import { ParamsPanel, ParamsResultLayout, ResultPanel } from "@/components/layout/ParamsResult";
import { LoadCaseDiagram } from "@/components/solver/LoadCaseDiagram";
import { SolveResultChart } from "@/components/solver/SolveResultChart";
import { TrayStrip } from "@/components/tray/TrayStrip";
import { useAnnounce } from "@/components/ui/Announcer";
import { trayMaterials, useTray, useTrayDrop } from "@/lib/tray";
import { STUDY_ORIGIN, caseForIndex } from "@/lib/studyLinks";

const t = ptBR.solver;

interface SolverBrief {
  /** "" means the first case the API lists (derived, never written by an effect). */
  caseKey: string;
  inputs: Record<string, string>;
  objective: SolverObjective;
  /**
   * D-270: the materials this sizing runs over — the tray's, or a selection's candidates. Empty
   * means the whole visible catalogue, which is what the screen did before.
   */
  materials: number[];
  /**
   * D-270: the expression of the index of the selection that opened this screen. While no case is
   * chosen it picks the case (and the objective) whose catalogued index it is; any edit writes the
   * case down and clears it.
   */
  studyIndex: string;
}

/** The pool as it travels (`1-3,7`, D-187): once each, at most the list stage's cap (D-232). */
const materialsCodec: UrlCodec<number[]> = {
  parse: (raw) => listForSelection(parseIdList(raw)).ids,
  serialize: (ids) => encodeIdList(ids),
};

/**
 * The brief in the URL (D-212): a link reopens the same case, numbers and
 * objective. The objective a screen opens on is the server's (`GET /api/padroes`,
 * D-216), not a literal here.
 */
function solverUrlSpec(defaults: DefaultsResult["dimensionar"]): UrlSpec<SolverBrief> {
  return {
    caseKey: { param: "caso", codec: textCodec, defaultValue: "" },
    inputs: { param: "entradas", codec: jsonCodec(isStringRecord), defaultValue: {} },
    objective: {
      param: "objetivo",
      codec: enumCodec<SolverObjective>(["massa", "custo"]),
      defaultValue: defaults.objective,
    },
    materials: { param: "materiais", codec: materialsCodec, defaultValue: [] },
    studyIndex: { param: "indice", codec: textCodec, defaultValue: "" },
  };
}

/** How many names of the pool are written out before "e mais N". */
const POOL_NAMES_SHOWN = 12;

/**
 * The materials this sizing is restricted to (D-270), each removable, and the way back to the
 * whole catalogue. Names come from what the screen already holds (the tray, the last result);
 * a material known only by its id says so rather than inventing a name.
 */
function PoolCard({
  ids,
  nameOf,
  onRemove,
  onClear,
}: {
  ids: number[];
  nameOf: (id: number) => string;
  onRemove: (id: number) => void;
  onClear: () => void;
}) {
  const shown = ids.slice(0, POOL_NAMES_SHOWN);
  const hidden = ids.length - shown.length;
  return (
    <div role="group" aria-label={t.poolTitle(ids.length)} className="well flex flex-col gap-2">
      <p className="text-support text-ink-muted">
        <span className="font-semibold text-ink">{t.poolTitle(ids.length)}.</span>{" "}
        <InfoTip label={t.poolTitle(ids.length)} className="-my-1">
          {t.poolHint}
        </InfoTip>
      </p>
      <ul className="flex flex-wrap gap-2">
        {shown.map((id) => (
          <li key={id} className="ds-tray-chip">
            <span className="min-w-0 break-words">{nameOf(id)}</span>
            <Button size="sm" variant="ghost" aria-label={t.poolRemove(nameOf(id))} onClick={() => onRemove(id)}>
              ×
            </Button>
          </li>
        ))}
        {hidden > 0 ? <li className="text-support text-ink-muted">{t.poolMore(hidden)}</li> : null}
      </ul>
      <div>
        <Button size="sm" variant="tonal" onClick={onClear}>
          {t.poolClear}
        </Button>
      </div>
    </div>
  );
}

/**
 * The starting numbers for a case.
 *
 * A support condition fills its own variable with a catalogued constant, so
 * that variable starts at the first condition's value and is edited through the
 * named choice rather than typed as a bare number — the constant is what makes
 * two identical briefs differ, and a reader has to see which one ran.
 * Everything else starts empty: a pre-filled load or span would be the tool
 * inventing a design brief, which is the one thing it must never do.
 */
function initialInputs(loadCase: LoadCase): Record<string, string> {
  const inputs: Record<string, string> = {};
  for (const variable of loadCase.variables) {
    const support = loadCase.supports.find(
      (s) => s.variable_key === variable.key,
    );
    inputs[variable.key] = support ? String(support.value) : "";
  }
  return inputs;
}

function Facet({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-caption font-semibold text-ink-muted">
        {label}
      </span>
      <span className="text-body text-ink">{children}</span>
    </div>
  );
}

function CaseFacts({ loadCase }: { loadCase: LoadCase }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body text-ink-muted">{loadCase.summary}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Facet label={t.facetFunction}>{loadCase.function_label}</Facet>
        {/* Both readings, because the objective is a choice in step 2 now
            (D-65) and naming only the mass here would contradict it. */}
        <Facet label={t.facetObjective}>
          {loadCase.objective_label} {t.facetObjectiveOr}{" "}
          {loadCase.cost_objective_label.toLocaleLowerCase("pt-BR")}
        </Facet>
        <Facet label={t.facetConstraint}>{loadCase.constraint_label}</Facet>
        <Facet label={t.facetFree}>{loadCase.free_variable_label}</Facet>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-caption font-semibold text-ink-muted">
          {t.facetFixed}
        </span>
        <div className="flex flex-wrap gap-1">
          {loadCase.fixed_labels.map((label) => (
            <Badge key={label}>{label}</Badge>
          ))}
        </div>
      </div>

      {/* D-91: two readings side by side, split by a hairline — not two boxes
          inside the card. */}
      <div className="subsection grid gap-4 md:grid-cols-2 md:divide-x md:divide-line-divider md:[&>*+*]:pl-4">
        <div className="flex flex-col gap-2">
          <span className="text-caption font-semibold text-ink-muted">
            {t.indexTitle}
          </span>
          <div className="flex flex-wrap items-baseline gap-2">
            <Link
              className="text-body font-medium text-accent underline underline-offset-2"
              href={`/app/mapas?indice=${encodeURIComponent(loadCase.index_slug)}`}
            >
              {loadCase.index_name ?? loadCase.index_slug}
            </Link>
            {loadCase.index_expression ? (
              <ExpressionLabel expression={loadCase.index_expression} className="text-body text-ink" />
            ) : null}
          </div>
        </div>

        {/* The cost twin (D-65). Shown beside the mass index rather than behind
            the objective toggle: the point of the item is that these are two
            readings of one derivation, and a reader who cannot see both at once
            has no way to notice that the structural factor never moved. */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <span className="text-caption font-semibold text-ink-muted">
              {t.costIndexTitle}
            </span>
            <InfoTip label={t.costIndexTitle}>{t.costIndexHint}</InfoTip>
          </div>
          <div className="flex flex-wrap items-baseline gap-2">
            <Link
              className="text-body font-medium text-accent underline underline-offset-2"
              href={`/app/mapas?indice=${encodeURIComponent(loadCase.cost_index_slug)}`}
            >
              {loadCase.cost_index_name ?? loadCase.cost_index_slug}
            </Link>
            {loadCase.cost_index_expression ? (
              <ExpressionLabel expression={loadCase.cost_index_expression} className="text-body text-ink" />
            ) : null}
          </div>
        </div>
      </div>

      <details className="group">
        <summary className="cursor-pointer text-body font-medium text-ink">
          {t.derivationTitle}
        </summary>
        <p className="mt-2 text-caption text-ink-muted">{t.derivationHint}</p>
        <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 text-body text-ink">
          {loadCase.derivation.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-2 text-caption text-ink-muted">{loadCase.reference}</p>
      </details>
    </div>
  );
}

function ResultTable({ result }: { result: SolveResult }) {
  if (result.solved.length === 0) {
    return <EmptyState title={t.resultEmpty} />;
  }
  // A cost answer is not a mass, so the column says so — and the estimate link
  // is a mass link: passing a cost to /app/custo as `massa` would hand the
  // estimator a number in the wrong quantity and it would not notice.
  const isCost = result.objective === "custo";
  const objectiveColumn = isCost ? t.columnObjectiveCost : t.columnObjective;
  return (
    <TableScroll label={t.resultStep}>
      <Table>
        <TableCaption>
          {t.structuralFactor}: {formatNumber(result.structural_factor)} ·{" "}
          {result.objective_note ?? t.unitNote}
        </TableCaption>
        <THead>
          <Tr>
            <Th scope="col">#</Th>
            <Th scope="col">{t.columnMaterial}</Th>
            <Th scope="col">{`${objectiveColumn} (${result.objective_unit})`}</Th>
            <Th scope="col">{`${result.case.free_variable_label} (${result.free_unit})`}</Th>
            <DetailTh />
          </Tr>
        </THead>
        <TBody>
          {result.solved.map((record) => (
            // D-264: the row answers "how heavy, and how thick"; the index that ordered it and
            // where to take the mass next are its details.
            <DetailRow
              key={record.record_id}
              name={record.name}
              columns={4}
              details={
                <PropertyList
                  dense
                  items={[
                    { label: t.columnIndex, value: formatNumber(record.index_value) },
                    ...(isCost
                      ? []
                      : [
                          {
                            label: t.columnNext,
                            // The mass this row just computed is exactly the number both the
                            // cost estimate and the eco audit need, so the links carry it (B1).
                            // Both are absent on a cost run: they carry `massa=`, and a cost
                            // there is a different quantity.
                            value: (
                              <span className="flex flex-wrap gap-3">
                                <Link
                                  className="text-accent underline underline-offset-2"
                                  href={`/app/custo?material=${record.record_id}&massa=${record.objective_value}&origem=dimensionar`}
                                >
                                  {ptBR.cost.fromSolver}
                                </Link>
                                <Link
                                  className="text-accent underline underline-offset-2"
                                  href={`/app/eco?material=${record.record_id}&massa=${record.objective_value}`}
                                >
                                  {ptBR.eco.fromSolver}
                                </Link>
                              </span>
                            ),
                          },
                        ]),
                  ]}
                />
              }
            >
              <Td className="tabular-nums">{record.rank}</Td>
              <Td>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    className="font-medium text-accent underline underline-offset-2"
                    // A record's page is /app/materiais/[id]; /app/catalogo/[slug]
                    // is a *family*, and an id there lands on a family that
                    // does not exist.
                    href={`/app/materiais/${record.record_id}`}
                  >
                    {record.name}
                  </Link>
                  <ClassBadge
                    name={record.class_name}
                    color={classVisual(record.class_slug).color}
                  />
                </div>
              </Td>
              <Td className="tabular-nums">{formatNumber(record.objective_value)}</Td>
              <Td className="tabular-nums">{formatNumber(record.free_value)}</Td>
            </DetailRow>
          ))}
        </TBody>
      </Table>
    </TableScroll>
  );
}

export default function DimensionarPage() {
  return (
    <DefaultsGate label={t.title}>
      {(defaults) => <DimensionarScreen defaults={defaults.dimensionar} />}
    </DefaultsGate>
  );
}

function DimensionarScreen({ defaults }: { defaults: DefaultsResult["dimensionar"] }) {
  const cases = useQuery({ queryKey: ["load-cases"], queryFn: listLoadCases });
  const spec = useMemo(() => solverUrlSpec(defaults), [defaults]);
  const [brief, setBrief] = useUrlState(spec);
  const { caseKey: chosenKey, inputs: typed, materials, studyIndex } = brief;
  const fromStudy = useSearchParams().get("origem") === STUDY_ORIGIN;

  // D-270: a selection's index names the case whose catalogued index it is — only while the
  // reader has not chosen one. A comparison of the server's two expressions, never a formula here.
  const studyCase = useMemo(
    () => (chosenKey === "" && studyIndex !== "" && cases.data ? caseForIndex(cases.data, studyIndex) : null),
    [chosenKey, studyIndex, cases.data],
  );
  const objective: SolverObjective = studyCase?.objective ?? brief.objective;

  // An empty choice *means* the first case: the <select> already shows it as
  // chosen, and a screen that painted it selected while holding "" rendered
  // nothing under it until the reader picked another case and came back.
  // Derived, not written by an effect (same reasoning as /app/sintetizar).
  const caseKey = chosenKey || studyCase?.caseKey || cases.data?.[0]?.key || "";
  // Every edit writes down the case and the objective on screen, so a case the study's index
  // picked survives the first keystroke, and the index has done its one job.
  const pinned = { caseKey, objective, studyIndex: "" };
  const selected = useMemo(
    () => cases.data?.find((item) => item.key === caseKey) ?? null,
    [cases.data, caseKey],
  );
  const inputs = useMemo(
    () =>
      chosenKey === "" && selected
        ? { ...initialInputs(selected), ...typed }
        : typed,
    [chosenKey, selected, typed],
  );

  // The support the reader picked (a catalogued condition), so the sketch of
  // the case shows it. Absent for cases that have none (the tie).
  const supportChosen = useMemo(() => {
    for (const variable of selected?.variables ?? []) {
      const chosen = selected?.supports.find(
        (s) => s.variable_key === variable.key && String(s.value) === inputs[variable.key],
      );
      if (chosen) return chosen;
    }
    return null;
  }, [selected, inputs]);

  function chooseCase(key: string) {
    const next = cases.data?.find((item) => item.key === key);
    setBrief({ ...pinned, caseKey: key, inputs: next ? initialInputs(next) : {} });
  }

  // One variable typed: the rest of what is on screen (the case's starting
  // numbers, when the case is still the implicit first one) goes with it.
  function setInput(key: string, value: string) {
    setBrief({ ...pinned, inputs: { ...inputs, [key]: value } });
  }

  // The first variable still missing, named: a result panel with no reason
  // reads as broken (D-86). Input validation only — the sizing is the backend's.
  const missingVariable =
    selected?.variables.find((variable) => {
      const raw = inputs[variable.key];
      return !(
        raw !== undefined &&
        raw !== "" &&
        Number.isFinite(Number(raw)) &&
        Number(raw) > 0
      );
    }) ?? null;
  const ready = selected !== null && missingVariable === null;
  const blockedReason = missingVariable
    ? t.blockedVariable(`${missingVariable.label} (${prettyUnit(missingVariable.unit)})`)
    : null;

  // D-220: the result follows the brief — asked about a moment after the reader
  // stops typing. The sizing is still the server's.
  const live = useLiveResult<SolveRequest, SolveResult>({
    key: "dimensionar-ao-vivo",
    request: ready
      ? {
          case_key: caseKey,
          inputs: Object.fromEntries(
            Object.entries(inputs).map(([key, value]) => [key, Number(value)]),
          ),
          objective,
          limit: defaults.limit,
          // D-270: only when the reader narrowed it; absent, the whole catalogue.
          ...(materials.length > 0 ? { material_ids: materials } : {}),
        }
      : null,
    fetcher: solveBrief,
  });
  const result = live.data ?? null;

  // D-220: the case's declared example, only on the reader's click — a brief
  // pre-filled on its own would be the tool inventing a design.
  function applyExample() {
    if (!selected) return;
    const next: Record<string, string> = { ...inputs };
    for (const variable of selected.variables) {
      if (variable.example != null) next[variable.key] = String(variable.example);
    }
    setBrief({ ...pinned, inputs: next });
  }
  const hasExample = selected?.variables.some((variable) => variable.example != null) ?? false;

  // D-230b: the AI's names are the request's — `objective` and `inputs.<key>`. A
  // value goes where the reader would have typed it (the URL) and the sizing
  // follows by itself. A support condition takes only one of its catalogued
  // constants, a free variable only a number; anything else is not shown.
  function inputKeyOf(name: string): string | null {
    return name.startsWith("inputs.") ? name.slice("inputs.".length) : null;
  }
  const acceptsAiAction = (action: SuggestAction): boolean => {
    if (action.type !== "set_param") return true;
    if (action.name === "objective") return action.value === "massa" || action.value === "custo";
    const key = inputKeyOf(action.name);
    const variable = key === null ? undefined : selected?.variables.find((v) => v.key === key);
    if (!variable || typeof action.value !== "number" || !Number.isFinite(action.value)) return false;
    const supports = selected?.supports.filter((s) => s.variable_key === variable.key) ?? [];
    return supports.length === 0 || supports.some((s) => s.value === action.value);
  };
  function applyAiAction(action: SuggestAction) {
    if (action.type !== "set_param" || !acceptsAiAction(action)) return;
    const key = inputKeyOf(action.name);
    if (action.name === "objective") setBrief({ ...pinned, objective: action.value as SolverObjective });
    else if (key !== null) setInput(key, String(action.value));
    revealField(action.name);
  }

  // D-270: the tray's materials (and a selection's candidates) narrow the pool. Only the brief
  // changes; who is sized, and how, is the server's answer to it.
  const announce = useAnnounce();
  const tray = useTray();
  const knownNames = useMemo(() => {
    const names = new Map<number, string>();
    for (const item of trayMaterials(tray.data)) if (item.record_id) names.set(item.record_id, item.name);
    for (const record of result?.solved ?? []) names.set(record.record_id, record.name);
    for (const item of result?.excluded ?? []) names.set(item.record_id, item.name);
    return names;
  }, [tray.data, result]);
  const nameOf = (id: number) => knownNames.get(id) ?? t.poolUnnamed(id);
  function includeCarried(id: number, name: string) {
    if (materials.includes(id) || materials.length >= MAX_LIST_MATERIALS) return;
    setBrief({ ...pinned, materials: [...materials, id] });
    announce(ptBR.tray.bench.solverAdded(name));
  }
  function removeFromPool(id: number) {
    setBrief({ ...pinned, materials: materials.filter((other) => other !== id) });
    announce(t.poolRemoved(nameOf(id)));
  }
  function toggleCarried(id: number, name: string) {
    if (materials.includes(id)) removeFromPool(id);
    else includeCarried(id, name);
  }
  const briefDrop = useTrayDrop(includeCarried);

  if (cases.isLoading) return <SheetSkeleton label={t.title} />;
  if (cases.isError) return <ErrorState error={cases.error} onRetry={() => void cases.refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.title} info={t.subtitle} overflow={<CopyLinkItem />} />

      <AISuggestPanel
        tool="dimensionar"
        // The request of the sizing the page shows, never its numbers (D-229).
        context={
          ready
            ? {
                request: {
                  case_key: caseKey,
                  inputs: Object.fromEntries(
                    Object.entries(inputs).map(([key, value]) => [key, Number(value)]),
                  ),
                  objective,
                  limit: defaults.limit,
                },
              }
            : {}
        }
        actions={["set_param", "compare", "open_route"]}
        accepts={acceptsAiAction}
        onAction={applyAiAction}
        // Comparing opens the comparison screen: a link, with the keyboard and the new tab a link has.
        linkFor={(action) =>
          action.type === "compare" ? `/app/comparar?materiais=${encodeIdList(action.ids)}` : null
        }
        disabledReason={ready ? undefined : suggestText.needsBrief}
      />

      {fromStudy ? (
        <Alert tone="info">
          {t.fromStudy}{" "}
          {studyCase ? t.fromStudyCase : chosenKey === "" && studyIndex !== "" ? t.fromStudyNoCase : null}
        </Alert>
      ) : null}

      <ParamsResultLayout>
        <ParamsPanel>
          <TrayStrip
            hint={ptBR.tray.bench.solverHint}
            actions={[
              {
                label: ptBR.tray.bench.solverAdd,
                describe: ptBR.tray.bench.solverAddNamed,
                run: toggleCarried,
                pressed: (id) => materials.includes(id),
                disabledReason: (id) =>
                  !materials.includes(id) && materials.length >= MAX_LIST_MATERIALS
                    ? ptBR.tray.bench.solverFull
                    : undefined,
              },
            ]}
          />
          {materials.length > 0 ? (
            <PoolCard
              ids={materials}
              nameOf={nameOf}
              onRemove={removeFromPool}
              onClear={() => {
                setBrief({ ...pinned, materials: [] });
                announce(t.poolCleared);
              }}
            />
          ) : null}
          <div className="flex flex-col gap-6 rounded-card" data-drop-zone {...briefDrop}>
          <StepCard title={t.caseStep} info={t.caseHint}>
            <Select
              label={t.caseLabel}
              value={caseKey}
              onChange={(event) =>
                chooseCase((event.target as HTMLSelectElement).value)
              }
            >
              {(cases.data ?? []).map((item) => (
                <SelectOption key={item.key} value={item.key}>
                  {item.label}
                </SelectOption>
              ))}
            </Select>
            {selected ? (
              <LoadCaseDiagram
                caseKey={selected.key}
                supportKey={supportChosen?.key ?? null}
                supportLabel={supportChosen?.label ?? null}
              />
            ) : null}
            {selected ? <CaseFacts loadCase={selected} /> : null}
          </StepCard>

          {selected ? (
            <StepCard
              title={t.inputsStep}
              info={t.inputsHint}
              footer={
                hasExample ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="tonal" size="sm" onClick={applyExample}>
                      {t.useExample}
                    </Button>
                    <InfoTip label={t.useExample}>{t.exampleHint}</InfoTip>
                  </div>
                ) : undefined
              }
            >
              {/* The support condition stays in view, never folded: it is the
                  constant that makes two identical briefs differ (D-64). */}
              {selected.variables.map((variable) => {
                const support = selected.supports.filter(
                  (s) => s.variable_key === variable.key,
                );
                if (support.length > 0) {
                  return (
                    <Select
                      key={variable.key}
                      {...aiField(`inputs.${variable.key}`)}
                      label={t.supportLabel}
                      hint={variable.help_text}
                      value={inputs[variable.key] ?? ""}
                      onChange={(event) =>
                        setInput(variable.key, (event.target as HTMLSelectElement).value)
                      }
                    >
                      {support.map((condition) => (
                        <SelectOption
                          key={condition.key}
                          value={String(condition.value)}
                        >
                          {condition.note
                            ? `${condition.label} — ${condition.note}`
                            : condition.label}
                        </SelectOption>
                      ))}
                    </Select>
                  );
                }
                return (
                  <NumberInput
                    key={variable.key}
                    {...aiField(`inputs.${variable.key}`)}
                    label={variable.label}
                    unit={prettyUnit(variable.unit)}
                    hint={variable.help_text}
                    value={inputs[variable.key] ?? ""}
                    min={0}
                    step="any"
                    onChange={(event) => setInput(variable.key, event.target.value)}
                  />
                );
              })}
              <Select
                label={t.objectiveLabel}
                {...aiField("objective")}
                hint={t.objectiveHint}
                value={objective}
                onChange={(event) =>
                  setBrief({
                    ...pinned,
                    objective: (event.target as HTMLSelectElement).value as SolverObjective,
                  })
                }
              >
                <SelectOption value="massa">{t.objectiveMass}</SelectOption>
                <SelectOption value="custo">
                  {selected.cost_objective_label}
                </SelectOption>
              </Select>
            </StepCard>
          ) : null}
          </div>
        </ParamsPanel>

        {/* The result card is on screen before there is a result (D-80): a card
            that says what will appear reads as the next step. */}
        <ResultPanel busy={live.updating}>
          <StepCard
            title={t.resultStep}
            info={result ? t.structuralFactorHint : undefined}
            actions={
              live.updating ? (
                <span className="text-caption text-ink-muted">{ptBR.ui.updating}</span>
              ) : undefined
            }
          >
            {live.error ? (
              <Alert tone="danger">{describeApiError(live.error, t.title)}</Alert>
            ) : null}
            {result ? (
              <>
                {/* Which index produced these numbers, on the result and not read
                    off the case: a case carries two, and showing the other one
                    would make the screen disagree with the column under it. */}
                <p className="text-caption text-ink-muted">
                  {result.objective_label} · {t.indexRan}:{" "}
                  <Link
                    className="text-accent underline underline-offset-2"
                    href={`/app/mapas?indice=${encodeURIComponent(result.index_slug)}`}
                  >
                    {result.index_name ?? result.index_slug}
                  </Link>
                  {result.index_expression ? (
                    <ExpressionLabel expression={result.index_expression} className="ml-2 text-ink" />
                  ) : null}
                </p>
                <ResultTable result={result} />
                <SolveResultChart result={result} />
                {result.solved.length > 1 ? (
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap gap-2">
                      <ButtonLink
                        variant="secondary"
                        href={`/app/comparar?materiais=${encodeIdList(result.solved.map((r) => r.record_id))}`}
                      >
                        {t.compareBest(result.solved.length)}
                      </ButtonLink>
                      {/* D-232: the same shortlist, as a list stage — the study is
                          restricted to these and the reader's limits narrow from there. */}
                      <ButtonLink
                        variant="secondary"
                        href={selectionHrefForMaterials(result.solved.map((r) => r.record_id))}
                      >
                        {t.openCandidatesInSelection(
                          listForSelection(result.solved.map((r) => r.record_id)).ids.length,
                        )}
                      </ButtonLink>
                      <InfoTip>{t.compareBestHint}</InfoTip>
                    </div>
                    {listForSelection(result.solved.map((r) => r.record_id)).truncated ? (
                      <p className="text-caption text-ink-muted">
                        {t.openCandidatesCapped(MAX_LIST_MATERIALS)}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {result.excluded.length > 0 ? (
                  <Card>
                    <CardBody className="flex flex-col gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-body font-medium text-ink">
                          {t.excludedTitle}
                        </span>
                        <InfoTip label={t.excludedTitle}>{t.excludedHint}</InfoTip>
                      </div>
                      <ul className="flex flex-col gap-1 text-body text-ink">
                        {result.excluded.map((item) => (
                          <li key={item.record_id}>
                            {item.name}
                            {item.missing_labels.length > 0
                              ? ` — ${item.missing_labels.join(", ")}`
                              : ` — ${item.reason}`}
                          </li>
                        ))}
                      </ul>
                    </CardBody>
                  </Card>
                ) : null}
              </>
            ) : live.error ? null : (
              <EmptyState title={t.resultIdleTitle} description={blockedReason ?? t.resultIdleHint} />
            )}
          </StepCard>
        </ResultPanel>
      </ParamsResultLayout>
    </div>
  );
}
