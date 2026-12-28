"use client";

import { TakeToTrayButton } from "@/components/tray/AddToTray";
import { TrayDropZone, TrayStrip } from "@/components/tray/TrayStrip";
import { Drawer } from "@/components/workshop/FileCabinet";
import { useAnnounce } from "@/components/ui/Announcer";
import { useAmbience } from "@/lib/ambience";
import { trayDragProps } from "@/lib/tray";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getProcessMatrix, listProcessClasses, listProcesses } from "@/lib/api";
import { ProcessCompare } from "@/components/process/ProcessCompare";
import { ProcessMatrix } from "@/components/process/ProcessMatrix";
import {
  MASS_UNITS,
  MAX_COMPARE_PROCESSES,
  PROCESSES_URL,
  THICKNESS_UNITS,
  type ProcessMode,
} from "@/lib/processesUrl";
import { useDebounced } from "@/lib/useDebounced";
import { matchesQuery } from "@/lib/search";
import { useUrlState } from "@/lib/urlState";
import type { Process, ProcessClass } from "@/lib/types";
import { ptBR } from "@/lib/i18n";
import { processoText } from "@/lib/i18n-processo";
import { AISuggestPanel } from "@/components/ai/AISuggestPanel";
import { descendantSlugs, roots } from "@/lib/taxonomy";
import { GROUP_FROM, groupBySubfamily } from "@/lib/processGroups";
import { useDatabaseView } from "@/lib/savedViews";
import { useTableSort } from "@/lib/useTableSort";
import {
  Alert,
  ButtonLink,
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Card,
  CardBody,
  Checkbox,
  Disclosure,
  EmptyState,
  ErrorState,
  FilterBar,
  InfoTip,
  Input,
  ListSkeleton,
  Select,
  SelectOption,
  PageHeader,
  RowHeader,
  SavedViewsBar,
  Section,
  SortTh,
  Table,
  TableScroll,
  TBody,
  Td,
  Th,
  THead,
  Tr,
  VIEW_KIND_LABEL,
  type FilterField,
} from "@/components/ui";

const t = ptBR.processes;

/**
 * The process universe's front door (P1-4).
 *
 * It had none: the second universe was reachable only from inside a selection
 * stage and from a material's datasheet, which made it something you *use* and
 * never something you *browse* — the gap the method's browse step is about.
 *
 * Grouped by root family rather than listed flat, because the family is the
 * first question the method asks about a process ("conforma, une ou trata?"),
 * and because a flat list of thirteen is already a list nobody reads.
 */
export default function ProcessesView() {
  // `useSearchParams` (inside `useUrlState`) needs a boundary, or `next build` refuses the page.
  return (
    <Suspense fallback={<ListSkeleton variant="rows" count={4} />}>
      <ProcessesPageContent />
    </Suspense>
  );
}

type FilterKey = "familia" | "subfamilia" | "uso";

function ProcessesPageContent() {
  const [url, setUrl] = useUrlState(PROCESSES_URL);
  const ambience = useAmbience();
  const announce = useAnnounce();
  const classes = useQuery({
    queryKey: ["process-classes"],
    queryFn: listProcessClasses,
  });
  const processes = useQuery({
    queryKey: ["processes"],
    queryFn: listProcesses,
  });

  // D-209: a database of processes. The family cards are the "Galeria", the
  // default; "Tabela" and "Lista" read the same rows flat. Filters narrow the
  // list the server sent (family, sub-family, whether any material uses it)
  // and live in the reader's saved views.
  // D-219: the filters, the kind and the search now live in the address.
  const view = useDatabaseView<FilterKey>({
    scope: "processos",
    initialFilters: { familia: null, subfamilia: null, uso: null },
    defaultKind: "gallery",
    store: {
      filters: {
        familia: url.familia || null,
        subfamilia: url.subfamilia || null,
        uso: url.uso || null,
      },
      updateFilters: (update) =>
        setUrl((current) => {
          const next = update({
            familia: current.familia || null,
            subfamilia: current.subfamilia || null,
            uso: current.uso || null,
          });
          return {
            familia: next.familia ?? "",
            subfamilia: next.subfamilia ?? "",
            uso: (next.uso ?? "") as "" | "com" | "sem",
          };
        }),
      kind: url.visao,
      setKind: (kind) => setUrl({ visao: kind }),
    },
  });

  // D-219: capability filters are answered by the backend (it converts the unit
  // and compares the envelope); the lists below keep what it kept.
  const capQuery = {
    massa: url.massa,
    massaUnidade: url.massaUn,
    espessura: url.espessura,
    espessuraUnidade: url.espessuraUn,
    lote: url.lote,
  };
  const debouncedCap = useDebounced(JSON.stringify(capQuery), 400);
  const capActive = [url.massa, url.espessura, url.lote].some((v) =>
    /^\d+([.,]\d+)?$/.test(v.trim()),
  );
  const matrixOn = url.modo === "matriz" || capActive;
  const matrix = useQuery({
    queryKey: ["process-matrix", debouncedCap],
    queryFn: () => getProcessMatrix(JSON.parse(debouncedCap)),
    enabled: matrixOn,
    placeholderData: (previous) => previous,
  });
  const keptSlugs = useMemo(
    () =>
      capActive && matrix.data
        ? new Set(matrix.data.rows.map((r) => r.process.slug))
        : null,
    [capActive, matrix.data],
  );
  const toggleCompare = (slug: string) =>
    setUrl((current) => ({
      comparar: current.comparar.includes(slug)
        ? current.comparar.filter((s) => s !== slug)
        : current.comparar.length < MAX_COMPARE_PROCESSES
          ? [...current.comparar, slug]
          : current.comparar,
    }));

  const loading = classes.isLoading || processes.isLoading;
  const failed = classes.isError || processes.isError;
  const allClasses = useMemo(() => classes.data ?? [], [classes.data]);
  const rootOf = useMemo(() => {
    const map = new Map<string, ProcessClass>();
    for (const root of roots(allClasses)) {
      for (const slug of descendantSlugs(root.slug, allClasses))
        map.set(slug, root);
    }
    return map;
  }, [allClasses]);

  const needle = url.busca.trim();
  const shown = (processes.data ?? []).filter((p) => {
    if (
      view.filters.familia &&
      rootOf.get(p.class_slug)?.slug !== view.filters.familia
    )
      return false;
    if (view.filters.subfamilia && p.class_slug !== view.filters.subfamilia)
      return false;
    if (view.filters.uso === "com" && p.material_count === 0) return false;
    if (view.filters.uso === "sem" && p.material_count > 0) return false;
    // While the backend has not answered yet, keep the list rather than flash it empty.
    if (keptSlugs && !keptSlugs.has(p.slug)) return false;
    return matchesQuery(needle, p.name);
  });
  const filtered =
    Boolean(needle) ||
    capActive ||
    Object.values(view.filters).some((value) => value !== null);
  // Filtered, a family with nothing left stays off the grid
  // instead of showing an empty card that reads as "no data".
  const shownFamilies = roots(allClasses).filter(
    (root) => !filtered || shown.some((p) => rootOf.get(p.class_slug)?.slug === root.slug),
  );

  // D-298: a process of the tray joins the side-by-side comparison.
  const slugOf = (id: number) => (processes.data ?? []).find((p) => p.id === id)?.slug;
  const compareReason = (id: number) => {
    const slug = slugOf(id);
    if (!slug) return ptBR.tray.unavailable;
    if (url.comparar.includes(slug)) return ptBR.tray.bench.alreadyCompared;
    return url.comparar.length >= MAX_COMPARE_PROCESSES ? ptBR.tray.bench.compareFull : undefined;
  };
  const compareCarried = (id: number, name: string) => {
    const reason = compareReason(id);
    if (reason) {
      announce(reason);
      return;
    }
    toggleCompare(slugOf(id)!);
    announce(ptBR.tray.bench.compared(name));
  };

  const clearAll = () => {
    view.clearFilters();
    setUrl({ busca: "", massa: "", espessura: "", lote: "" });
  };

  const familyClasses = view.filters.familia
    ? allClasses.filter(
        (c) =>
          c.slug !== view.filters.familia &&
          rootOf.get(c.slug)?.slug === view.filters.familia,
      )
    : allClasses.filter((c) => c.parent_id !== null);
  const fields: FilterField[] = [
    {
      id: "familia",
      label: t.filterFamily,
      pinned: true,
      value: view.filters.familia,
      options: roots(allClasses).map((c) => ({ value: c.slug, label: c.name })),
    },
    {
      id: "subfamilia",
      label: t.filterClass,
      value: view.filters.subfamilia,
      options: familyClasses.map((c) => ({ value: c.slug, label: c.name })),
    },
    {
      id: "uso",
      label: t.filterUse,
      value: view.filters.uso,
      options: [
        { value: "com", label: t.useWith },
        { value: "sem", label: t.useWithout },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={false}
        title={t.title}
        info={t.subtitle}
        actions={
          <ButtonLink href="/app/processos/novo" variant="primary" size="sm">
            {processoText.create}
          </ButtonLink>
        }
      />
      <AISuggestPanel
        tool="processos"
        context={{ slug: null }}
        actions={["search", "open_route"]}
        // D-229: the family the AI proposes goes into the same box the reader types in.
        onAction={(action) => {
          if (action.type === "search") setUrl({ busca: action.q });
        }}
      />

      <div className="flex flex-col gap-3">
        <SavedViewsBar
          views={view.saved.views}
          activeId={view.activeId}
          onSelect={view.select}
          onCreate={(kind) =>
            view.create(
              kind,
              `${VIEW_KIND_LABEL[kind]} ${view.saved.views.length + 1}`,
            )
          }
          onRename={view.rename}
          onDelete={view.remove}
          dirty={view.dirty}
          onSaveChanges={view.saveChanges}
        />
        <Input
          label={t.searchLabel}
          type="search"
          value={url.busca}
          placeholder={t.searchPlaceholder}
          onChange={(event) => setUrl({ busca: event.target.value })}
        />
        <ButtonGroup label={t.modeLabel}>
          {(["lista", "matriz"] as ProcessMode[]).map((mode) => (
            <ButtonGroupItem
              key={mode}
              selected={url.modo === mode}
              label={mode === "lista" ? t.modeList : t.modeMatrix}
              onClick={() => setUrl({ modo: mode })}
            />
          ))}
        </ButtonGroup>
        <FilterBar
          fields={fields}
          onChange={(id, value) => {
            view.setFilter(id as "familia" | "subfamilia" | "uso", value);
            // A sub-family belongs to one family: changing the family drops it.
            if (id === "familia") view.setFilter("subfamilia", null);
          }}
          onClear={clearAll}
        />
        <fieldset className="flex min-w-0 flex-col gap-2 rounded-card border border-line p-3">
          <legend className="px-1 text-body font-medium text-ink">
            <span className="inline-flex items-center gap-1">
              {t.capabilityTitle}
              <InfoTip label={t.capabilityTitle}>{t.capabilityHint}</InfoTip>
            </span>
          </legend>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex min-w-0 items-end gap-2">
              <Input
                label={t.capMass}
                inputMode="decimal"
                className="min-w-0 flex-1"
                value={url.massa}
                onChange={(e) => setUrl({ massa: e.target.value })}
              />
              <Select
                label={t.capUnit}
                value={url.massaUn}
                onChange={(e) =>
                  setUrl({
                    massaUn: e.target.value as (typeof MASS_UNITS)[number],
                  })
                }
              >
                {MASS_UNITS.map((u) => (
                  <SelectOption key={u} value={u}>
                    {u}
                  </SelectOption>
                ))}
              </Select>
            </div>
            <div className="flex min-w-0 items-end gap-2">
              <Input
                label={t.capThickness}
                inputMode="decimal"
                className="min-w-0 flex-1"
                value={url.espessura}
                onChange={(e) => setUrl({ espessura: e.target.value })}
              />
              <Select
                label={t.capUnit}
                value={url.espessuraUn}
                onChange={(e) =>
                  setUrl({
                    espessuraUn: e.target
                      .value as (typeof THICKNESS_UNITS)[number],
                  })
                }
              >
                {THICKNESS_UNITS.map((u) => (
                  <SelectOption key={u} value={u}>
                    {u}
                  </SelectOption>
                ))}
              </Select>
            </div>
            <Input
              label={t.capBatch}
              hint={t.capBatchHint}
              inputMode="numeric"
              value={url.lote}
              onChange={(e) => setUrl({ lote: e.target.value })}
            />
          </div>
          <p className="text-support text-ink-subtle">{t.capNoTolerance}</p>
          {capActive && matrix.data
            ? (
                [
                  ["massa", t.capMass],
                  ["espessura", t.capThickness],
                  ["lote", t.capBatch],
                ] as const
              ).map(([key, name]) => {
                const n = matrix.data.without_data[key] ?? 0;
                return n > 0 ? (
                  <Alert key={key} tone="info">
                    {t.withoutData(name.toLocaleLowerCase("pt-BR"), n)}
                  </Alert>
                ) : null;
              })
            : null}
        </fieldset>
      </div>

      {loading && <ListSkeleton variant="rows" count={4} label={t.loading} />}
      {failed && (
        <ErrorState
          title={t.error}
          onRetry={() => {
            void classes.refetch();
            void processes.refetch();
          }}
        />
      )}

      {classes.data && processes.data && (
        <Section
          id="processos"
          title={
            view.kind === "gallery" && !filtered
              ? t.familiesTitle
              : t.shownCount(shown.length)
          }
        >
          {classes.data.length === 0 ? (
            <EmptyState title={t.empty} />
          ) : shown.length === 0 ? (
            <EmptyState
              title={t.emptyFiltered}
              action={
                <Button size="sm" onClick={clearAll}>
                  {t.clearFilters}
                </Button>
              }
            />
          ) : url.modo === "matriz" ? (
            matrix.isError ? (
              <ErrorState
                title={t.matrixError}
                error={matrix.error}
                onRetry={() => void matrix.refetch()}
              />
            ) : !matrix.data ? (
              <ListSkeleton variant="rows" count={4} label={t.loading} />
            ) : (
              <div className="flex min-w-0 flex-col gap-2">
                <p className="text-support text-ink-muted">{t.matrixHint}</p>
                <ProcessMatrix
                  matrix={{
                    ...matrix.data,
                    rows: matrix.data.rows.filter((r) =>
                      shown.some((p) => p.slug === r.process.slug),
                    ),
                  }}
                  selected={url.comparar}
                  onToggle={toggleCompare}
                />
              </div>
            )
          ) : view.kind === "table" ? (
            <ProcessTable
              processes={shown}
              rootOf={rootOf}
              selected={url.comparar}
              onToggle={toggleCompare}
            />
          ) : view.kind === "list" ? (
            <ProcessLines
              processes={shown}
              rootOf={rootOf}
              selected={url.comparar}
              onToggle={toggleCompare}
            />
          ) : ambience === "oficina" ? (
            <ProcessCabinet
              families={shownFamilies}
              classes={classes.data}
              processes={shown}
              selected={url.comparar}
              onToggle={toggleCompare}
              filtered={filtered}
            />
          ) : (
            // A grid, not a stack: three families at full width were three
            // thin strips of tiny badges with the right half of each empty.
            <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shownFamilies.map((root) => (
                  <FamilyCard
                    key={root.slug}
                    family={root}
                    classes={classes.data}
                    processes={shown}
                    selected={url.comparar}
                    onToggle={toggleCompare}
                    filtered={filtered}
                  />
                ))}
            </div>
          )}
        </Section>
      )}

      <TrayDropZone kind="process" onMaterial={compareCarried} className="flex flex-col gap-3 rounded-card">
        <TrayStrip
          kind="process"
          hint={ptBR.tray.bench.processHint}
          actions={[
            {
              label: ptBR.tray.bench.compare,
              describe: ptBR.tray.bench.compareNamed,
              run: compareCarried,
              disabledReason: compareReason,
            },
          ]}
        />
        {url.comparar.length > 0 ? (
          <ProcessCompare
            slugs={url.comparar}
            onRemove={toggleCompare}
            onClear={() => setUrl({ comparar: [] })}
          />
        ) : null}
      </TrayDropZone>
    </div>
  );
}

/** Selection for "Comparação lado a lado", shared by every view (D-246). */
interface CompareProps {
  selected: string[];
  onToggle: (slug: string) => void;
}

/**
 * The checkbox that puts a process in the side-by-side comparison — the same
 * control the matrix has, so the table, the list and the gallery offer it too.
 * Past the limit an unchecked box is disabled, never silently ignored.
 */
function CompareCheck({
  process,
  selected,
  onToggle,
}: CompareProps & { process: Process }) {
  const checked = selected.includes(process.slug);
  return (
    <Checkbox
      // The label holds only the box (its text is sr-only), so on its own it
      // is 26 px wide: the cell keeps it at the 44 px touch target (D-206).
      className="[&_label]:min-w-[var(--target-min)] [&_label]:justify-center"
      label={<span className="sr-only">{t.compareRow(process.name)}</span>}
      checked={checked}
      disabled={!checked && selected.length >= MAX_COMPARE_PROCESSES}
      onChange={() => onToggle(process.slug)}
    />
  );
}

function ProcessTable({
  processes,
  rootOf,
  selected,
  onToggle,
}: CompareProps & {
  processes: Process[];
  rootOf: Map<string, ProcessClass>;
}) {
  // D-254: the head sorts what is on screen — names and the count the server sent.
  const columns = useMemo(
    () => ({
      process: (p: Process) => p.name,
      family: (p: Process) => rootOf.get(p.class_slug)?.name ?? p.class_name,
      class: (p: Process) => p.class_name,
      materials: (p: Process) => p.material_count,
    }),
    [rootOf],
  );
  const sorted = useTableSort(processes, columns);
  return (
    <TableScroll label={t.title}>
      <Table>
        <THead>
          <Tr>
            <Th>
              <span className="sr-only">{t.columnCompare}</span>
            </Th>
            <SortTh label={t.columnProcess} {...sorted.head("process")} />
            <SortTh label={t.columnFamily} {...sorted.head("family")} />
            <SortTh label={t.columnClass} {...sorted.head("class")} />
            <SortTh numeric label={t.columnMaterials} {...sorted.head("materials")} />
          </Tr>
        </THead>
        <TBody>
          {sorted.rows.map((process) => (
            <Tr key={process.slug}>
              <Td>
                <CompareCheck process={process} selected={selected} onToggle={onToggle} />
              </Td>
              <RowHeader>
                <Link
                  href={`/app/processos/${process.slug}`}
                  className="font-medium text-brand-700"
                >
                  {process.name}
                </Link>
              </RowHeader>
              <Td className="text-ink-muted">
                {rootOf.get(process.class_slug)?.name ?? process.class_name}
              </Td>
              <Td className="text-ink-muted">{process.class_name}</Td>
              <Td numeric className="text-ink-muted">
                {process.material_count}
              </Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </TableScroll>
  );
}

function ProcessLines({
  processes,
  rootOf,
  selected,
  onToggle,
}: CompareProps & {
  processes: Process[];
  rootOf: Map<string, ProcessClass>;
}) {
  return (
    // D-252b: the M3 Expressive segmented list — each process its own segment.
    <ul className="m3-list-segmented">
      {processes.map((process) => (
        // The checkbox sits beside the link, never inside it: a control
        // nested in a link is the axe `nested-interactive` failure.
        <li
          key={process.slug}
          className="flex items-center gap-1 pl-3"
          // D-258: a process can be carried to the tray, as a tool.
          data-tray-carry
          {...trayDragProps({ kind: "process", id: process.id, name: process.name })}
        >
          <CompareCheck process={process} selected={selected} onToggle={onToggle} />
          <Link
            draggable={false}
            href={`/app/processos/${process.slug}`}
            // `touch-target`: beside the checkbox the link is no longer the
            // item's only child, which the global rule needs to give it the
            // invisible 44 px hit area on a touch screen (D-226).
            className="m3-state touch-target flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 py-2.5 pl-1 pr-4"
          >
            <span className="min-w-0 flex-1 truncate text-body font-medium text-ink">
              {process.name}
            </span>
            <span className="text-caption text-ink-muted">
              {rootOf.get(process.class_slug)?.name ?? process.class_name}
            </span>
            <span className="text-caption text-ink-muted">
              {t.materialsServed(process.material_count)}
            </span>
          </Link>
          <span className="pr-2">
            <TakeToTrayButton target={{ kind: "process", id: process.id, name: process.name }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The families as the drawers of a tool chest (D-298, "Oficina"): the same card inside, so the two
 * ambiences hold the same processes. While a search or a filter is on, the drawers with a result
 * open by themselves; otherwise the reader opens the ones they want.
 */
function ProcessCabinet({
  families,
  classes,
  processes,
  filtered,
  ...compare
}: CompareProps & {
  families: ProcessClass[];
  classes: ProcessClass[];
  processes: Process[];
  filtered: boolean;
}) {
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  return (
    <div className="oficina-cabinet">
      {families.map((family) => {
        const open = toggled[family.slug] ?? filtered;
        const subtree = descendantSlugs(family.slug, classes);
        return (
          <Drawer
            key={family.slug}
            name={family.name}
            count={t.countProcesses(processes.filter((p) => subtree.has(p.class_slug)).length)}
            open={open}
            onToggle={() => setToggled((current) => ({ ...current, [family.slug]: !open }))}
          >
            <FamilyCard
              family={family}
              classes={classes}
              processes={processes}
              filtered={filtered}
              {...compare}
            />
          </Drawer>
        );
      })}
    </div>
  );
}

/** One process as a row of a family card: the box to compare it and the link to its sheet. */
function ProcessRow({ process, selected, onToggle }: CompareProps & { process: Process }) {
  return (
    <li className="flex items-center gap-1">
      <CompareCheck process={process} selected={selected} onToggle={onToggle} />
      <Link
        href={`/app/processos/${process.slug}`}
        className="touch-target flex min-w-0 flex-1 items-center justify-between gap-2 rounded-control px-2 py-1.5 text-body text-ink transition hover:bg-brand-50 hover:text-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span>{process.name}</span>
        <span aria-hidden className="text-ink-subtle">
          →
        </span>
      </Link>
    </li>
  );
}

function FamilyCard({
  family,
  classes,
  processes,
  selected,
  onToggle,
  filtered = false,
}: CompareProps & {
  family: ProcessClass;
  classes: ProcessClass[];
  processes: Process[];
  /** A search or a filter is on: the sections open, because the result is what the reader came for. */
  filtered?: boolean;
}) {
  // Everything under this root, the root included — the reader wants the
  // family's processes, not only the ones that happen to be filed at its top.
  const subtree = descendantSlugs(family.slug, classes);
  const inFamily = processes.filter((p) => subtree.has(p.class_slug));
  // D-254: a family with many processes is grouped by sub-family, each section
  // folding ("Conformação" alone has over a hundred). Closed to begin with — the
  // reader opens the one they want — and open while a search or filter is on.
  const groups = useMemo(
    () => (inFamily.length > GROUP_FROM ? groupBySubfamily(family.slug, classes, processes) : []),
    [family.slug, classes, processes, inFamily.length],
  );
  const grouped = groups.length > 1;
  // Only the sections the reader has touched are stored; the rest follow `filtered`.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isOpen = (key: string) => toggled[key] ?? filtered;
  const groupKey = (slug: string | null) => slug ?? "__direct";
  const allOpen = groups.every((g) => isOpen(groupKey(g.slug)));
  const setAll = (open: boolean) =>
    setToggled(Object.fromEntries(groups.map((g) => [groupKey(g.slug), open])));

  return (
    <Card>
      <CardBody className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Link
            href={`/app/processos/familia/${family.slug}`}
            className="rounded-control text-base font-semibold text-ink underline-offset-2 hover:text-brand-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {family.name}
          </Link>
          <span className="text-body text-ink-muted">
            {t.countProcesses(inFamily.length)}
          </span>
        </div>

        {inFamily.length === 0 ? (
          // Written out, never a blank card: an empty family is a state.
          <p className="text-body text-ink-muted">{t.emptyFolder}</p>
        ) : grouped ? (
          <div role="group" aria-label={t.groupsRegion(family.name)} className="flex flex-col gap-1">
            <Button
              size="sm"
              variant="ghost"
              className="self-start"
              onClick={() => setAll(!allOpen)}
            >
              {allOpen ? t.groupsCloseAll : t.groupsOpenAll}
            </Button>
            {groups.map((group) => {
              const key = groupKey(group.slug);
              const marked = group.processes.filter((p) => selected.includes(p.slug)).length;
              return (
                <Disclosure
                  key={key}
                  flush
                  open={isOpen(key)}
                  onOpenChange={(open) => setToggled((current) => ({ ...current, [key]: open }))}
                  summary={
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span>{group.name ?? t.groupDirect}</span>{" "}
                      <span className="text-caption font-normal text-ink-muted">
                        {t.countProcesses(group.processes.length)}
                        {marked > 0 ? ` · ${t.groupMarked(marked)}` : ""}
                      </span>
                    </span>
                  }
                >
                  <ul className="-mx-2 flex flex-col">
                    {group.processes.map((process) => (
                      <ProcessRow
                        key={process.slug}
                        process={process}
                        selected={selected}
                        onToggle={onToggle}
                      />
                    ))}
                  </ul>
                </Disclosure>
              );
            })}
          </div>
        ) : (
          <ul className="-mx-2 flex flex-col">
            {inFamily.map((process) => (
              <ProcessRow
                key={process.slug}
                process={process}
                selected={selected}
                onToggle={onToggle}
              />
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
