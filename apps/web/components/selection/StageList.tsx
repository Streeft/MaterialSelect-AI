"use client";

import { describeApiError } from "@/lib/errors";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { convertMapBox, getPropertyMap, listMaterials } from "@/lib/api";
import { fromMapBox, toMapBox } from "@/lib/mapBox";
import type {
  ChartAxisIn,
  ChartStageIn,
  ConstraintGroupIn,
  Goal,
  MaterialClass,
  OrdinalProperty,
  Process,
  ProcessAttribute,
  ProcessClass,
  PropertyDefinition,
  SelectionUniverse,
  StageIn,
} from "@/lib/types";
import { ptBR } from "@/lib/i18n";
import { selectionExtras } from "@/lib/i18n-extras";
import {
  Alert,
  Badge,
  type BadgeTone,
  Button,
  CONTROL,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Field,
  IconButton,
  InfoTip,
  Input,
  RemovableChip,
  Select,
  SelectOption,
  Textarea,
  useReorder,
  useWiring,
} from "@/components/ui";
import { flowText } from "@/lib/i18n-flow";
import { IconGrip } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { prettyUnit } from "@/lib/format";
import { DEFAULT_DEPTH_LEVEL, optionsAtLevel, type DepthLevel } from "@/lib/depth";
import {
  ConstraintEditor,
  type ConstraintGroupState,
  type SelectableAttribute,
  emptyGroup,
  nextEditorId,
  toConstraintPayload,
} from "./ConstraintEditor";
import { ExpressionBuilder } from "@/components/expression/ExpressionBuilder";
import { AshbyMap, type BoxSelection } from "@/components/charts/AshbyMap";

const t = ptBR.selection;

/** Same ceiling as the API's `MAX_NOTE_LENGTH`. */
export const MAX_NOTE_LENGTH = 2000;

/**
 * One stage as the editor holds it (P0-1).
 *
 * A discriminated union rather than one shape with both halves optional: a
 * stage is one kind of question, and the backend rejects a payload that
 * carries the other kind's fields. Making that unrepresentable here means the
 * screen cannot build one.
 */
export type StageState = StageShape & {
  /** D-122: the author's note on this stage — plain text, "" when none. */
  notes?: string;
};

type StageShape =
  | {
      id: string;
      kind: "limit";
      label: string;
      enabled: boolean;
      group: ConstraintGroupState;
    }
  | {
      id: string;
      kind: "tree";
      label: string;
      enabled: boolean;
      classSlugs: string[];
      includeDescendants: boolean;
    }
  | {
      id: string;
      kind: "process";
      label: string;
      enabled: boolean;
      processSlugs: string[];
      processClassSlugs: string[];
      includeDescendants: boolean;
    }
  | {
      id: string;
      kind: "material";
      label: string;
      enabled: boolean;
      materialClassSlugs: string[];
      includeDescendants: boolean;
    }
  | {
      id: string;
      kind: "chart";
      label: string;
      enabled: boolean;
      x: ChartAxisState;
      y: ChartAxisState;
      indexExpression: string;
      indexGoal: Goal;
      /** The level, as typed. Empty is "no line", which is not a level of 0. */
      indexLevel: string;
    }
  | {
      id: string;
      kind: "list";
      label: string;
      enabled: boolean;
      /** D-232: the materials the study is restricted to, by id, in the order they came. */
      materialIds: number[];
    };

/**
 * One axis of a chart stage, as the editor holds it (P1-2).
 *
 * `mode` is explicit rather than inferred from which of the two fields is
 * filled: a reader who types an expression, changes their mind and picks a
 * property would otherwise leave both set, which the backend refuses. Holding
 * the choice means the screen cannot build that payload.
 *
 * The bounds are **strings**, because a number input's empty state is what
 * carries "no bound" — and `Number("")` is `0`, which is a bound. Parsing
 * happens once, in `toStagePayload`, where the empty string becomes `null`.
 */
export interface ChartAxisState {
  mode: "property" | "expression";
  propertySlug: string;
  expression: string;
  min: string;
  max: string;
}

function emptyChartAxis(): ChartAxisState {
  return { mode: "property", propertySlug: "", expression: "", min: "", max: "" };
}

export function emptyLimitStage(): StageState {
  return {
    id: nextEditorId("stage"),
    kind: "limit",
    label: "",
    enabled: true,
    group: emptyGroup(nextEditorId("group")),
  };
}

export function emptyTreeStage(): StageState {
  return {
    id: nextEditorId("stage"),
    kind: "tree",
    label: "",
    enabled: true,
    classSlugs: [],
    includeDescendants: true,
  };
}

export function emptyProcessStage(): StageState {
  return {
    id: nextEditorId("stage"),
    kind: "process",
    label: "",
    enabled: true,
    processSlugs: [],
    processClassSlugs: [],
    includeDescendants: true,
  };
}

export function emptyMaterialStage(): StageState {
  return {
    id: nextEditorId("stage"),
    kind: "material",
    label: "",
    enabled: true,
    materialClassSlugs: [],
    includeDescendants: true,
  };
}

/** D-232: a list stage, as a "Abrir na Seleção" hands it over. */
export function listStage(materialIds: readonly number[]): StageState {
  return {
    id: nextEditorId("stage"),
    kind: "list",
    label: "",
    enabled: true,
    materialIds: [...materialIds],
  };
}

export function emptyChartStage(): StageState {
  return {
    id: nextEditorId("stage"),
    kind: "chart",
    label: "",
    enabled: true,
    x: emptyChartAxis(),
    y: emptyChartAxis(),
    indexExpression: "",
    indexGoal: "maximize",
    indexLevel: "",
  };
}

/**
 * Reorders a stages array by moving an item from fromIndex to toIndex immutably.
 */
export function reorderStages(
  stages: StageState[],
  fromIndex: number,
  toIndex: number,
): StageState[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    fromIndex >= stages.length ||
    toIndex < 0 ||
    toIndex >= stages.length
  ) {
    return stages;
  }
  const result = [...stages];
  const [removed] = result.splice(fromIndex, 1);
  if (removed === undefined) return stages;
  result.splice(toIndex, 0, removed);
  return result;
}

/**
 * Duplicates a stage, generating a fresh ID for the stage and all its nested
 * groups and constraints, and tagging its label with a copy indicator.
 */
export function duplicateStage(stage: StageState): StageState {
  const newId = nextEditorId("stage");
  const newLabel = stage.label.trim() ? `${stage.label} (cópia)` : "";

  if (stage.kind === "limit") {
    const cloneGroup = (g: ConstraintGroupState): ConstraintGroupState => ({
      ...g,
      id: nextEditorId("group"),
      constraints: g.constraints.map((c) => ({
        ...c,
        id: nextEditorId("constraint"),
      })),
      groups: g.groups.map(cloneGroup),
    });

    return {
      ...stage,
      id: newId,
      label: newLabel,
      group: cloneGroup(stage.group),
    };
  }

  if (stage.kind === "chart") {
    return {
      ...stage,
      id: newId,
      label: newLabel,
      x: { ...stage.x },
      y: { ...stage.y },
    };
  }

  if (stage.kind === "tree") {
    return {
      ...stage,
      id: newId,
      label: newLabel,
      classSlugs: [...stage.classSlugs],
    };
  }

  if (stage.kind === "process") {
    return {
      ...stage,
      id: newId,
      label: newLabel,
      processSlugs: [...stage.processSlugs],
      processClassSlugs: [...stage.processClassSlugs],
    };
  }

  if (stage.kind === "material") {
    return {
      ...stage,
      id: newId,
      label: newLabel,
      materialClassSlugs: [...stage.materialClassSlugs],
    };
  }

  if (stage.kind === "list") {
    return {
      ...stage,
      id: newId,
      label: newLabel,
      materialIds: [...stage.materialIds],
    };
  }

  const fallback = stage as StageState;
  return {
    ...fallback,
    id: newId,
    label: newLabel,
  };
}

/**
 * A typed bound as the API takes it: a number, or `null` for "no bound".
 *
 * Blank is null and never 0 — that is the whole reason the state holds strings.
 * A value that is not a number at all is also null rather than `NaN`: `NaN`
 * compares false against everything, so it would reject the entire catalogue
 * without a word, and the schema refuses it anyway.
 *
 * Supports comma as decimal separator (pt-BR locale) via `.replace(",", ".")`.
 */
export function toBound(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(",", ".");
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

function toAxisPayload(axis: ChartAxisState) {
  return {
    property_slug: axis.mode === "property" ? axis.propertySlug || null : null,
    expression: axis.mode === "expression" ? axis.expression.trim() || null : null,
    min_value: toBound(axis.min),
    max_value: toBound(axis.max),
  };
}

/** The plane as the API takes it — the line only when it has both halves. */
export function toChartPayload(stage: Extract<StageState, { kind: "chart" }>): ChartStageIn {
  const expression = stage.indexExpression.trim();
  const level = toBound(stage.indexLevel);
  // Neither half alone is sent: the backend refuses the pair broken, and a
  // half-written line is the reader having stopped in the middle rather than
  // having asked for something.
  const line = expression && level !== null;
  return {
    x: toAxisPayload(stage.x),
    y: toAxisPayload(stage.y),
    index_expression: line ? expression : null,
    index_goal: stage.indexGoal,
    index_level: line ? level : null,
  };
}

/**
 * A stored bound back into the editor's string field.
 *
 * `null` is an empty field and never "0": the column is nullable precisely so
 * that an absent limit and a limit of zero stay different things, and reopening
 * a saved study is exactly where that distinction would be lost.
 */
export function boundToField(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}

/**
 * One stored axis back into editor state — the inverse of `toAxisPayload``.
 *
 * Lives here rather than in the page for the reason `fromConstraintPayload`
 * lives beside `toConstraintPayload`: the two directions have to agree, and
 * they only stay in agreement while they are read together.
 */
export function chartAxisFromPayload(axis: ChartAxisIn | null | undefined): ChartAxisState {
  return {
    // Which mode it was is unambiguous, because the backend refuses an axis
    // that names both.
    mode: axis?.expression ? "expression" : "property",
    propertySlug: axis?.property_slug ?? "",
    expression: axis?.expression ?? "",
    min: boundToField(axis?.min_value),
    max: boundToField(axis?.max_value),
  };
}

/** The pipeline as the API takes it. An empty label is "not named", not `""`. */
export function toStagePayload(stage: StageState): StageIn {
  const common = {
    label: stage.label.trim() || null,
    enabled: stage.enabled,
    notes: stage.notes?.trim() || null,
  };
  if (stage.kind === "tree") {
    return {
      ...common,
      kind: "tree",
      class_slugs: stage.classSlugs,
      include_descendants: stage.includeDescendants,
    };
  }
  if (stage.kind === "material") {
    return {
      ...common,
      kind: "material",
      material_class_slugs: stage.materialClassSlugs,
      include_descendants: stage.includeDescendants,
    };
  }
  if (stage.kind === "process") {
    return {
      ...common,
      kind: "process",
      process_slugs: stage.processSlugs,
      process_class_slugs: stage.processClassSlugs,
      include_descendants: stage.includeDescendants,
    };
  }
  if (stage.kind === "chart") {
    return { ...common, kind: "chart", chart: toChartPayload(stage) };
  }
  if (stage.kind === "list") {
    return { ...common, kind: "list", material_ids: stage.materialIds };
  }
  return { ...common, kind: "limit", root_group: toConstraintPayload(stage.group) };
}

/** How many constraints the whole pipeline carries — a tree stage has none. */
export function countStageConstraints(stages: StageState[]): number {
  const inGroup = (g: ConstraintGroupIn): number =>
    g.constraints.length + g.groups.reduce((n, child) => n + inGroup(child), 0);
  return stages.reduce(
    (n, stage) => n + (stage.kind === "limit" ? inGroup(toConstraintPayload(stage.group)) : 0),
    0,
  );
}

/** True when the pipeline is the plain single limit stage the page starts on. */
export function isSingleLimitStage(stages: StageState[]): boolean {
  const only = stages[0];
  return stages.length === 1 && only !== undefined && only.kind === "limit";
}

interface Props {
  stages: StageState[];
  properties: PropertyDefinition[];
  /** The process attribute catalogue (P0-4) — what a limit stage selects on in a
   * process study. Empty while it loads, or if none is catalogued. */
  processAttributes?: ProcessAttribute[];
  /** D-126: ordinal material properties — a limit stage of a material study can
   * ask for a minimum accepted level on them. Empty while loading or if none. */
  ordinalProperties?: OrdinalProperty[];
  classes: MaterialClass[];
  /** The process universe (P0-2). Empty while it loads, or if none is catalogued. */
  processes?: Process[];
  processClasses?: ProcessClass[];
  /**
   * Which universe the study returns (P0-3). It decides two things the reader
   * would otherwise have to know by heart: which cross stage can be added, and
   * which taxonomy a tree stage lists — a tree stage always walks the study's
   * **own** universe.
   */
  universe?: SelectionUniverse;
  onChange: (stages: StageState[]) => void;
  /** D-85: the "add a stage" row; the page moves it into "Opções avançadas". */
  showAddButtons?: boolean;
  /**
   * D-85: with one plain limit stage, draw just its constraints — no stage
   * card, name field or on/off switch, which only mean something once there is
   * a pipeline. A stage with a name, switched off, or of another kind always
   * keeps its chrome: that is information already given, never hidden.
   */
  compactSingleStage?: boolean;
  /** Passed to each limit stage's editor (root E/OU, "Adicionar grupo"). */
  constraintAdvanced?: boolean;
  /**
   * D-165: the depth level trims what a selector **offers**, never what a stage
   * already names. Default 3, everything: the behaviour before the level existed.
   */
  depthLevel?: DepthLevel;
}

function groupSlugs(group: ConstraintGroupState, into: Set<string>) {
  for (const row of group.constraints) if (row.property_slug) into.add(row.property_slug);
  for (const child of group.groups) groupSlugs(child, into);
}

/** Every property a stage already names: those stay offered at any level (D-165). */
export function usedPropertySlugs(stages: readonly StageState[]): string[] {
  const used = new Set<string>();
  for (const stage of stages) {
    if (stage.kind === "limit") groupSlugs(stage.group, used);
    if (stage.kind === "chart") {
      for (const axis of [stage.x, stage.y]) {
        if (axis.mode === "property" && axis.propertySlug) used.add(axis.propertySlug);
      }
    }
  }
  return [...used];
}

/** Whether a stage carries anything its card chrome is needed to show. */
function stageNeedsChrome(stages: StageState[]): boolean {
  const only = stages[0];
  return (
    stages.length !== 1 ||
    only === undefined ||
    only.kind !== "limit" ||
    only.label.trim() !== "" ||
    (only.notes ?? "").trim() !== "" ||
    !only.enabled
  );
}

export function StageList({
  stages,
  properties,
  processAttributes = [],
  ordinalProperties = [],
  classes,
  processes = [],
  processClasses = [],
  universe = "material",
  onChange,
  showAddButtons = true,
  compactSingleStage = false,
  constraintAdvanced = true,
  depthLevel = DEFAULT_DEPTH_LEVEL,
}: Props) {
  // D-221: the app's one reorder gesture (D-206) — the grip drags, Alt+↑/↓
  // moves from the keyboard, and every move is announced.
  const reorderGesture = useReorder({
    items: stages,
    onReorder: onChange,
    nameOf: (stage, index) => stage.label.trim() || t.stageNumber(index + 1, stage.kind),
  });

  const isProcessStudy = universe === "process";
  // What a limit stage of a material study selects on: the numeric properties
  // and, after them, the ordinal ones (D-126) — no unit, a scale instead.
  const materialAttributes: SelectableAttribute[] = [
    ...optionsAtLevel(properties, depthLevel, usedPropertySlugs(stages)),
    ...ordinalProperties.map((o) => ({
      slug: o.slug,
      name: o.name,
      canonical_unit: null,
      kind: "ORDINAL" as const,
      levels: o.levels,
      scale_text: o.scale_text,
    })),
  ];
  // A tree stage selects folders of the study's own universe.
  const ownFolders = isProcessStudy ? processClasses : classes;
  const replace = (index: number, next: StageState) =>
    onChange(stages.map((s, i) => (i === index ? next : s)));

  const duplicate = (index: number) => {
    const target = stages[index];
    if (!target) return;
    const copy = duplicateStage(target);
    const next = [...stages];
    next.splice(index + 1, 0, copy);
    onChange(next);
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    const moved = stages[index];
    const displaced = stages[target];
    if (moved === undefined || displaced === undefined) return;
    const next = [...stages];
    next[index] = displaced;
    next[target] = moved;
    onChange(next);
  };

  const only = stages[0];
  if (compactSingleStage && !stageNeedsChrome(stages) && only?.kind === "limit") {
    return (
      <div className="flex flex-col gap-4">
        <Card>
          <CardBody>
            <ConstraintEditor
              root={only.group}
              properties={isProcessStudy ? processAttributes : materialAttributes}
              classes={ownFolders}
              universe={universe}
              onChange={(group) => replace(0, { ...only, group })}
              showRootCombinator={constraintAdvanced}
              showAddGroup={constraintAdvanced}
            />
          </CardBody>
        </Card>
        {showAddButtons && (
          <StageAddButtons stages={stages} universe={universe} onChange={onChange} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {stages.map((stage, index) => (
        <Card
          key={stage.id}
          data-stage-index={index}
          {...reorderGesture.itemProps(index)}
          className="transition-all duration-150 data-[drop-target]:shadow-lift data-[drop-target]:ring-2 data-[drop-target]:ring-brand-500 data-[dragged]:opacity-60"
        >
          <CardHeader
            headingLevel={3}
            title={stage.label.trim() || t.stageNumber(index + 1, stage.kind)}
            info={STAGE_INFO[stage.kind]}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <span
                  {...reorderGesture.handleProps(index)}
                  title={selectionExtras.stageDragHandle(index + 1)}
                  aria-label={selectionExtras.stageDragHandle(index + 1)}
                  className="ds-block-grip touch-target"
                  data-visible=""
                >
                  <IconGrip className="h-4 w-4" aria-hidden />
                </span>
                <Badge tone={STAGE_TONES[stage.kind]}>{STAGE_BADGES[stage.kind]}</Badge>
                {/* IconButton, not a Button with an aria-label: an arrow
                    glyph is not a name, and this is the primitive the design
                    system gives an icon-only control so the accessible name
                    cannot be forgotten. */}
                <IconButton
                  size="sm"
                  label={t.stageDuplicate(index + 1)}
                  icon={<span aria-hidden>⧉</span>}
                  onClick={() => duplicate(index)}
                />
                <IconButton
                  size="sm"
                  label={t.stageMoveUp(index + 1)}
                  icon={<span aria-hidden>↑</span>}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                />
                <IconButton
                  size="sm"
                  label={t.stageMoveDown(index + 1)}
                  icon={<span aria-hidden>↓</span>}
                  disabled={index === stages.length - 1}
                  onClick={() => move(index, 1)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  // The last stage stays: a pipeline with nothing in it is not
                  // a state the screen should be able to reach, and the backend
                  // rejects an empty `stages` list for the same reason.
                  disabled={stages.length === 1}
                  onClick={() => onChange(stages.filter((_, i) => i !== index))}
                >
                  {t.stageRemove}
                </Button>
              </div>
            }
          />
          <CardBody className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end gap-4">
              <Input
                label={t.stageLabel}
                className="min-w-[min(14rem,100%)] flex-1"
                value={stage.label}
                placeholder={t.stageLabelPlaceholder}
                onChange={(e) => replace(index, { ...stage, label: e.target.value })}
              />
              <Checkbox
                label={t.stageEnabled}
                checked={stage.enabled}
                onChange={(e) => replace(index, { ...stage, enabled: e.target.checked })}
                hint={t.stageEnabledHint}
              />
            </div>

            <Textarea
              label={flowText.notes.stageLabel}
              hint={flowText.notes.stageHint}
              rows={2}
              maxLength={MAX_NOTE_LENGTH}
              placeholder={flowText.notes.placeholder}
              value={stage.notes ?? ""}
              onChange={(e) => replace(index, { ...stage, notes: e.target.value })}
            />

            {stage.kind === "limit" && (
              <ConstraintEditor
                root={stage.group}
                // A limit stage names attributes of the study's **own** universe
                // (P0-4), the same rule a tree stage follows for folders — and
                // `in_class` inside it compares the record's own class, so the
                // folder list follows the universe too.
                properties={isProcessStudy ? processAttributes : materialAttributes}
                classes={ownFolders}
                universe={universe}
                onChange={(group) => replace(index, { ...stage, group })}
                showRootCombinator={constraintAdvanced}
                showAddGroup={constraintAdvanced}
              />
            )}
            {stage.kind === "tree" && (
              <TreeStageFields
                stage={stage}
                classes={ownFolders}
                label={isProcessStudy ? t.stageProcessClasses : t.stageClasses}
                onChange={(next) => replace(index, next)}
              />
            )}
            {stage.kind === "material" && (
              <MaterialStageFields
                stage={stage}
                classes={classes}
                onChange={(next) => replace(index, next)}
              />
            )}
            {stage.kind === "process" && (
              <ProcessStageFields
                stage={stage}
                processes={processes}
                processClasses={processClasses}
                onChange={(next) => replace(index, next)}
              />
            )}
            {stage.kind === "list" && (
              <ListStageFields stage={stage} onChange={(next) => replace(index, next)} />
            )}
            {stage.kind === "chart" && (
              <ChartStageFields
                stage={stage}
                // The plane plots attributes of the study's **own** universe,
                // the same rule a limit stage follows (P0-4): offering a
                // material property on a process study's plane would be a 404
                // waiting to happen.
                properties={isProcessStudy ? processAttributes : materialAttributes}
                universe={universe}
                onChange={(next) => replace(index, next)}
              />
            )}
          </CardBody>
        </Card>
      ))}

      {showAddButtons && (
        <StageAddButtons stages={stages} universe={universe} onChange={onChange} />
      )}
    </div>
  );
}

/**
 * Badge text and tone per stage kind (P0-2).
 *
 * Tables and not nested ternaries: with three kinds a ternary maps the third to
 * whichever branch is the fallback, so the card would be labelled wrong instead
 * of visibly unlabelled — and the type checker would not notice.
 */
const STAGE_BADGES: Record<StageState["kind"], string> = {
  limit: t.stageKindLimit,
  tree: t.stageKindTree,
  process: t.stageKindProcess,
  material: t.stageKindMaterial,
  chart: t.stageKindChart,
  list: t.stageKindList,
};

// Identity tones, not status ones: "success"/"warning" carry meaning elsewhere
// in this interface, and a stage kind is not an outcome.
const STAGE_TONES: Record<StageState["kind"], BadgeTone> = {
  limit: "neutral",
  tree: "info",
  process: "brand",
  material: "info",
  chart: "brand",
  list: "info",
};

// D-272: what a stage of each kind does, behind the "i" by the stage's title.
const STAGE_INFO: Partial<Record<StageState["kind"], string>> = {
  process: t.stageProcessesHint,
  material: t.stageMaterialsHint,
  chart: t.stageChartHint,
  list: t.stageListHint,
};

/**
 * A multiple-choice list of slugs, wired through the design system's `Field`.
 *
 * `Field` and not a hand-rolled `<label>` wrapping the control: a label that
 * wraps both the caption and the hint makes the accessible name the two of them
 * concatenated, so the control announces its own help text as part of its name.
 * `Field` gives the caption as the name and the hint as `aria-describedby`,
 * which is also what every other control on this screen does.
 */
function SlugMultiSelect({
  label,
  hint,
  options,
  selected,
  onChange,
}: {
  label: string;
  hint?: string;
  options: { slug: string; name: string }[];
  selected: string[];
  onChange: (slugs: string[]) => void;
}) {
  return (
    <Field label={label} hint={hint}>
      <MultiSelect selected={selected} onChange={onChange} options={options} />
    </Field>
  );
}

function MultiSelect({
  id,
  options,
  selected,
  onChange,
}: {
  id?: string;
  options: { slug: string; name: string }[];
  selected: string[];
  onChange: (slugs: string[]) => void;
}) {
  const w = useWiring(id);
  return (
    <select
      id={w.id}
      multiple
      aria-describedby={w.describedBy}
      aria-invalid={w.invalid || undefined}
      className={cn(CONTROL, "h-32")}
      value={selected}
      onChange={(e) => onChange(Array.from(e.target.selectedOptions, (o) => o.value))}
    >
      {options.map((o) => (
        <option key={o.slug} value={o.slug}>
          {o.name}
        </option>
      ))}
    </select>
  );
}

/**
 * A list stage's body (D-232): the materials the study is restricted to, by name.
 *
 * Names come from the catalogue list the comparator already reads (same query
 * key), never from the ids alone; an id that is not in what this reader sees is
 * said out loud and not dropped. Each material can leave the list — the stage
 * with none left cannot run, and says so, instead of quietly meaning "everyone".
 */
function ListStageFields({
  stage,
  onChange,
}: {
  stage: Extract<StageState, { kind: "list" }>;
  onChange: (stage: StageState) => void;
}) {
  const catalogue = useQuery({ queryKey: ["materials", ""], queryFn: () => listMaterials() });
  const names = useMemo(
    () => new Map((catalogue.data ?? []).map((m) => [m.id, m.name])),
    [catalogue.data],
  );
  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="text-body font-medium text-ink">
        {t.stageListCount(stage.materialIds.length)}
      </p>
      {stage.materialIds.length === 0 ? (
        <Alert tone="warning">{t.stageListEmpty}</Alert>
      ) : catalogue.isPending ? (
        <p className="text-support text-ink-muted">{t.stageListLoading}</p>
      ) : (
        <ul
          aria-label={t.stageListTitle}
          className={cn(
            "flex flex-wrap gap-2",
            stage.materialIds.length > 40 && "max-h-56 overflow-y-auto",
          )}
        >
          {stage.materialIds.map((id) => {
            const name = names.get(id);
            return (
              <li key={id}>
                <RemovableChip
                  removeLabel={t.stageListRemove}
                  onRemove={() =>
                    onChange({ ...stage, materialIds: stage.materialIds.filter((x) => x !== id) })
                  }
                >
                  {name ?? t.stageListUnknown(id)}
                </RemovableChip>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MaterialStageFields({
  stage,
  classes,
  onChange,
}: {
  stage: Extract<StageState, { kind: "material" }>;
  classes: MaterialClass[];
  onChange: (stage: StageState) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <SlugMultiSelect
        label={t.stageMaterialClasses}
        hint={t.stageClassesHint}
        options={classes}
        selected={stage.materialClassSlugs}
        onChange={(materialClassSlugs) => onChange({ ...stage, materialClassSlugs })}
      />

      <Checkbox
        label={t.stageIncludeDescendants}
        checked={stage.includeDescendants}
        onChange={(e) => onChange({ ...stage, includeDescendants: e.target.checked })}
        hint={t.stageIncludeDescendantsHint}
      />

      {/* Absence written out, never an empty control the reader has to read into. */}
      {stage.materialClassSlugs.length === 0 ? (
        <p className="text-body text-ink-muted">{t.stageNoMaterialClasses}</p>
      ) : (
        <p className="text-body text-ink-muted">{t.stageMaterialWarning}</p>
      )}
    </div>
  );
}

function ProcessStageFields({
  stage,
  processes,
  processClasses,
  onChange,
}: {
  stage: Extract<StageState, { kind: "process" }>;
  processes: Process[];
  processClasses: ProcessClass[];
  onChange: (stage: StageState) => void;
}) {
  const nothingPicked =
    stage.processSlugs.length === 0 && stage.processClassSlugs.length === 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-4">
        <div className="min-w-[min(14rem,100%)] flex-1">
          <SlugMultiSelect
            label={t.stageProcessClasses}
            hint={t.stageClassesHint}
            options={processClasses}
            selected={stage.processClassSlugs}
            onChange={(processClassSlugs) => onChange({ ...stage, processClassSlugs })}
          />
        </div>
        <div className="min-w-[min(14rem,100%)] flex-1">
          <SlugMultiSelect
            label={t.stageProcesses}
            hint={t.stageClassesHint}
            options={processes}
            selected={stage.processSlugs}
            onChange={(processSlugs) => onChange({ ...stage, processSlugs })}
          />
        </div>
      </div>

      <Checkbox
        label={t.stageIncludeProcessDescendants}
        checked={stage.includeDescendants}
        onChange={(e) => onChange({ ...stage, includeDescendants: e.target.checked })}
        hint={t.stageIncludeProcessDescendantsHint}
      />

      {/* Absence written out, never an empty control the reader has to read into. */}
      {nothingPicked ? (
        <p className="text-body text-ink-muted">{t.stageNoProcesses}</p>
      ) : (
        <p className="text-body text-ink-muted">{t.stageProcessWarning}</p>
      )}
    </div>
  );
}

/**
 * The chart stage's editor: the plane, the box and the line (P1-2).
 *
 * Two things here are deliberate and would be easy to "fix" into a bug.
 *
 * **The bounds have no unit picker**, unlike a constraint's threshold three
 * cards up. A threshold is typed by a reader who chooses the unit; these numbers
 * are read off an axis the chart already draws in canonical units, so a picker
 * would offer a conversion nothing performs. The hint names the unit instead.
 *
 * **Blank is not zero.** Each bound is held as a string precisely so the empty
 * field can mean "no bound"; `Number("")` is `0`, which is a bound, and a box
 * that silently acquired a floor at zero would narrow a selection the reader
 * never narrowed.
 */
function ChartStageFields({
  stage,
  properties,
  universe = "material",
  onChange,
}: {
  stage: Extract<StageState, { kind: "chart" }>;
  properties: { slug: string; name: string; canonical_unit?: string | null }[];
  universe?: SelectionUniverse;
  onChange: (stage: StageState) => void;
}) {
  const [showMap, setShowMap] = useState(false);

  const hasBox =
    stage.x.min !== "" || stage.x.max !== "" || stage.y.min !== "" || stage.y.max !== "";
  const hasLine = stage.indexExpression.trim() !== "" && stage.indexLevel.trim() !== "";
  const axesChosen = [stage.x, stage.y].every((axis) =>
    axis.mode === "property" ? axis.propertySlug !== "" : axis.expression.trim() !== "",
  );

  const canPlotMap =
    stage.x.mode === "property" &&
    stage.x.propertySlug !== "" &&
    stage.y.mode === "property" &&
    stage.y.propertySlug !== "";

  const mapQuery = useQuery({
    queryKey: ["stage-chart-map", universe, stage.x.propertySlug, stage.y.propertySlug],
    queryFn: () =>
      getPropertyMap({
        universe,
        x: stage.x.propertySlug,
        y: stage.y.propertySlug,
        x_index: null,
        y_index: null,
        scale: "log",
        envelope_shape: "ellipse",
        class_slugs: [],
        material_ids: null,
        include_envelopes: true,
        index: null,
        index_levels: [],
        index_level_material_ids: [],
      }),
    enabled: canPlotMap && showMap,
  });

  const currentBox = useMemo<BoxSelection | null>(() => {
    const xMin = toBound(stage.x.min);
    const xMax = toBound(stage.x.max);
    const yMin = toBound(stage.y.min);
    const yMax = toBound(stage.y.max);
    if (xMin === null && xMax === null && yMin === null && yMax === null) {
      return null;
    }
    return { xMin, xMax, yMin, yMax };
  }, [stage.x.min, stage.x.max, stage.y.min, stage.y.max]);

  // D-81: the stage's fields are canonical (kg/m³, Pa) and the map draws in
  // reading units (g/cm³, GPa, D-70). A region crosses that border through the
  // backend in both directions — never through a factor applied here.
  const boxAxes = {
    universe,
    x: stage.x.mode === "property" ? stage.x.propertySlug : null,
    y: stage.y.mode === "property" ? stage.y.propertySlug : null,
  };
  const displayBoxQuery = useQuery({
    queryKey: ["stage-chart-box", boxAxes, currentBox],
    queryFn: () =>
      convertMapBox({ ...boxAxes, box: toMapBox(currentBox!), to: "display" }),
    enabled: canPlotMap && showMap && currentBox !== null,
    // A drawn box round-trips (drawn → canonical → drawn); keeping the last
    // one on screen while it does stops the region blinking off and on.
    placeholderData: (previous) => previous,
  });
  const displayBox =
    currentBox !== null && displayBoxQuery.data ? fromMapBox(displayBoxQuery.data.box) : null;

  // The stage may change while a conversion is in flight; write onto the latest.
  const latestStage = useRef(stage);
  useEffect(() => {
    latestStage.current = stage;
  }, [stage]);
  const [boxError, setBoxError] = useState<string | null>(null);
  // Each canonical conversion is tied to the request that started it and to the
  // axes it was converted for: a response that is not the latest request, or that
  // arrives after an axis (or the universe) changed, belongs to another unit.
  const boxSeq = useRef(0);
  const axesKey = (s: Extract<StageState, { kind: "chart" }>) =>
    JSON.stringify([
      universeRef.current,
      s.x.mode,
      s.x.mode === "property" ? s.x.propertySlug : s.x.expression,
      s.y.mode,
      s.y.mode === "property" ? s.y.propertySlug : s.y.expression,
    ]);
  const universeRef = useRef(universe);
  useEffect(() => {
    universeRef.current = universe;
  }, [universe]);

  const handleSelectBox = (box: BoxSelection | null) => {
    setBoxError(null);
    const seq = ++boxSeq.current;
    if (!box) {
      onChange({
        ...stage,
        x: { ...stage.x, min: "", max: "" },
        y: { ...stage.y, min: "", max: "" },
      });
      return;
    }
    const capturedKey = axesKey(stage);
    convertMapBox({ ...boxAxes, box: toMapBox(box), to: "canonical" })
      .then(({ box: stored }) => {
        const current = latestStage.current;
        if (seq !== boxSeq.current || axesKey(current) !== capturedKey) return;
        onChange({
          ...current,
          x: {
            ...current.x,
            min: stored.x_min !== null ? String(stored.x_min) : "",
            max: stored.x_max !== null ? String(stored.x_max) : "",
          },
          y: {
            ...current.y,
            min: stored.y_min !== null ? String(stored.y_min) : "",
            max: stored.y_max !== null ? String(stored.y_max) : "",
          },
        });
      })
      .catch((error: unknown) => {
        // Never fall back to writing the drawn numbers: they are in another unit.
        if (seq !== boxSeq.current) return;
        setBoxError(describeApiError(error));
      });
  };

  const handleClearBox = () => {
    boxSeq.current += 1;
    onChange({
      ...stage,
      x: { ...stage.x, min: "", max: "" },
      y: { ...stage.y, min: "", max: "" },
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4">
        <ChartAxisFields
          axis={stage.x}
          label={t.stageChartAxisX}
          universe={universe}
          properties={properties}
          onChange={(x) => onChange({ ...stage, x })}
        />
        <ChartAxisFields
          axis={stage.y}
          label={t.stageChartAxisY}
          universe={universe}
          properties={properties}
          onChange={(y) => onChange({ ...stage, y })}
        />
      </div>

      {hasBox && (
        <div>
          <Button variant="secondary" size="sm" onClick={handleClearBox}>
            {t.stageChartClearBox}
          </Button>
        </div>
      )}

      {canPlotMap && (
        <div className="well flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1">
              <span className="text-body font-medium text-ink">{t.stageKindChart}</span>
              {showMap ? (
                <InfoTip label={t.stageKindChart}>{t.stageChartInteractiveHint}</InfoTip>
              ) : null}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowMap((prev) => !prev)}
            >
              {showMap ? t.stageChartHideMap : t.stageChartShowMap}
            </Button>
          </div>
          {showMap && (
            <div className="flex flex-col gap-3">
              {mapQuery.isLoading && (
                <p className="text-caption text-ink-muted">{ptBR.ui.loading}</p>
              )}
              {mapQuery.data && (
                <AshbyMap
                  map={mapQuery.data}
                  recordLabel={universe === "process" ? ptBR.map.columnProcess : undefined}
                  enableBoxSelect
                  selectionBox={displayBox}
                  onSelectBox={handleSelectBox}
                />
              )}
              {boxError ? <Alert tone="danger">{boxError}</Alert> : null}
            </div>
          )}
        </div>
      )}

      <div className="well flex flex-col gap-3">
        <div className="flex items-center gap-1">
          <p className="text-body font-medium text-ink">{t.stageChartLine}</p>
          <InfoTip label={t.stageChartLine}>{t.stageChartLineHint}</InfoTip>
        </div>
        <ExpressionBuilder
          label={t.stageChartExpression}
          universe={universe}
          value={stage.indexExpression}
          onChange={(next) => onChange({ ...stage, indexExpression: next })}
        />
        <div className="flex flex-wrap items-end gap-3">
          <Input
            label={t.stageChartLevel}
            className="w-40"
            inputMode="decimal"
            value={stage.indexLevel}
            onChange={(e) => onChange({ ...stage, indexLevel: e.target.value })}
          />
          <Select
            label={t.stageChartGoal}
            className="w-52"
            value={stage.indexGoal}
            onChange={(e) => onChange({ ...stage, indexGoal: e.target.value as Goal })}
          >
            <SelectOption value="maximize">{t.stageChartGoalMaximize}</SelectOption>
            <SelectOption value="minimize">{t.stageChartGoalMinimize}</SelectOption>
          </Select>
        </div>
      </div>

      {/* Absence written out, never an empty control the reader has to read
          into — and the plottability rule stated, because it is the one rule
          this stage has that no other stage has. */}
      {!axesChosen ? (
        <p className="text-body text-ink-muted">{t.stageChartNoAxes}</p>
      ) : !hasBox && !hasLine ? (
        <p className="text-body text-ink-muted">{t.stageChartPlottableOnly}</p>
      ) : (
        <p className="text-body text-ink-muted">{t.stageChartWarning}</p>
      )}

      {/* Said before the run, not after: an inverted box returns nothing and
          looks like an answer, which is the bug this whole stage's checks
          exist to prevent. The backend refuses it too. */}
      {invertedAxis(stage) !== null && (
        <p className="text-body text-danger-fg">{t.stageChartInvertedBox(invertedAxis(stage)!)}</p>
      )}
    </div>
  );
}

/** Which axis has its minimum above its maximum, if either does. */
function invertedAxis(stage: Extract<StageState, { kind: "chart" }>): string | null {
  const pairs: [ChartAxisState, string][] = [
    [stage.x, "X"],
    [stage.y, "Y"],
  ];
  for (const [axis, name] of pairs) {
    const min = toBound(axis.min);
    const max = toBound(axis.max);
    if (min !== null && max !== null && min > max) return name;
  }
  return null;
}

function ChartAxisFields({
  axis,
  label,
  universe = "material",
  properties,
  onChange,
}: {
  axis: ChartAxisState;
  label: string;
  universe?: SelectionUniverse;
  properties: { slug: string; name: string; canonical_unit?: string | null }[];
  onChange: (axis: ChartAxisState) => void;
}) {
  const chosen = properties.find((p) => p.slug === axis.propertySlug);
  // The unit is named only when it is known: inventing "na unidade canônica do
  // eixo" for an axis nobody has chosen yet would be a hint about nothing.
  const boundsHint =
    axis.mode === "property" && chosen?.canonical_unit
      ? t.stageChartBoundsHint(prettyUnit(chosen.canonical_unit))
      : t.stageChartBoundsHintPlain;

  return (
    <div className="well flex min-w-[min(18rem,100%)] flex-1 flex-col gap-3">
      <p className="text-body font-medium text-ink">{label}</p>

      <Select
        label={t.stageChartAxisKind}
        value={axis.mode}
        onChange={(e) =>
          // Switching the mode does not erase what was typed in the other one:
          // a reader comparing a property against an index toggles back and
          // forth, and only `mode` decides what is sent.
          onChange({ ...axis, mode: e.target.value as ChartAxisState["mode"] })
        }
      >
        <SelectOption value="property">{t.stageChartAxisProperty}</SelectOption>
        <SelectOption value="expression">{t.stageChartAxisExpression}</SelectOption>
      </Select>

      {axis.mode === "property" ? (
        <Select
          label={t.property}
          value={axis.propertySlug}
          onChange={(e) => onChange({ ...axis, propertySlug: e.target.value })}
        >
          <SelectOption value="">{t.selectProperty}</SelectOption>
          {properties.map((p) => (
            <SelectOption key={p.slug} value={p.slug}>
              {p.name}
            </SelectOption>
          ))}
        </Select>
      ) : (
        <ExpressionBuilder
          label={t.stageChartExpression}
          universe={universe}
          value={axis.expression}
          onChange={(next) => onChange({ ...axis, expression: next })}
        />
      )}

      <div className="flex flex-wrap gap-3">
        <Input
          label={t.stageChartMin}
          className="min-w-[8rem] flex-1"
          inputMode="decimal"
          value={axis.min}
          onChange={(e) => onChange({ ...axis, min: e.target.value })}
        />
        <Input
          label={t.stageChartMax}
          className="min-w-[8rem] flex-1"
          inputMode="decimal"
          value={axis.max}
          onChange={(e) => onChange({ ...axis, max: e.target.value })}
        />
      </div>
      <p className="text-body text-ink-muted">{boundsHint}</p>
    </div>
  );
}

function TreeStageFields({
  stage,
  classes,
  label,
  onChange,
}: {
  stage: Extract<StageState, { kind: "tree" }>;
  classes: { slug: string; name: string }[];
  label: string;
  onChange: (stage: StageState) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <SlugMultiSelect
        label={label}
        hint={t.stageClassesHint}
        options={classes}
        selected={stage.classSlugs}
        onChange={(classSlugs) => onChange({ ...stage, classSlugs })}
      />

      <Checkbox
        label={t.stageIncludeDescendants}
        checked={stage.includeDescendants}
        onChange={(e) => onChange({ ...stage, includeDescendants: e.target.checked })}
        hint={t.stageIncludeDescendantsHint}
      />

      {stage.classSlugs.length === 0 && (
        <p className="text-body text-ink-muted">{t.stageNoClasses}</p>
      )}
    </div>
  );
}

/**
 * The "add a stage" row (D-85: extracted so the page can place it inside
 * "Opções avançadas"). One cross stage per universe, and only the one that
 * applies: the backend refuses the other, so offering it would be a button
 * whose only outcome is an error message.
 */
export function StageAddButtons({
  stages,
  universe = "material",
  onChange,
}: {
  stages: StageState[];
  universe?: SelectionUniverse;
  onChange: (stages: StageState[]) => void;
}) {
  const isProcessStudy = universe === "process";
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => onChange([...stages, emptyLimitStage()])}>
        + {t.stageAddLimit}
      </Button>
      <Button size="sm" onClick={() => onChange([...stages, emptyTreeStage()])}>
        + {t.stageAddTree}
      </Button>
      {/* Offered in both universes: a process has had magnitudes since P0-4,
          so a region of one of its planes selects the same way. */}
      <Button size="sm" onClick={() => onChange([...stages, emptyChartStage()])}>
        + {t.stageAddChart}
      </Button>
      {/* One cross stage per universe, and only the one that applies: the
          backend refuses the other, so offering it would be a button whose
          only outcome is an error message. */}
      {isProcessStudy ? (
        <Button size="sm" onClick={() => onChange([...stages, emptyMaterialStage()])}>
          + {t.stageAddMaterial}
        </Button>
      ) : (
        <Button size="sm" onClick={() => onChange([...stages, emptyProcessStage()])}>
          + {t.stageAddProcess}
        </Button>
      )}
    </div>
  );
}
