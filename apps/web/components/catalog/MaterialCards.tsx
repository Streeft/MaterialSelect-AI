import Link from "next/link";
import { ORIGIN_ATTRIBUTE, markContainerOrigin } from "@/lib/containerTransition";
import type { MaterialListItem } from "@/lib/types";
import { ptBR } from "@/lib/i18n";
import { classVisual } from "@/lib/design/palette";
import { Badge, Bar, Card, CardBody, Checkbox } from "@/components/ui";
import { QualityBar, SortValueCell } from "@/components/catalog/MaterialRows";
import { DesignationCodes } from "./DesignationCodes";
import { HighlightText } from "./HighlightText";
import { TakeToTrayButton } from "@/components/tray/AddToTray";
import { trayDragProps, type TrayTarget } from "@/lib/tray";

const t = ptBR.catalog;

/** D-233: a box on each card, for screens that act on several at once ("Meus registros"). */
export interface CardSelection {
  isSelected: (id: number) => boolean;
  onToggle: (id: number) => void;
  /** What the box is called for a screen reader: the record's name is in it. */
  label: (name: string) => string;
}

/**
 * One material, stacked.
 *
 * The catalog table has four columns. At 375 px that's sideways scrolling
 * over small text — readable by no one. Here the same information becomes a
 * stack: name and class, coverage as a bar, and the per-state breakdown
 * `QualityBar` already gives the table — reused rather than duplicated,
 * because the card and the table row describe the same material.
 *
 * `Bar` receives `null` when no property at all is registered — a 0% bar
 * would read as a verdict on a material nobody has filled in yet.
 */
function MaterialCard({
  material,
  index,
  searchQuery,
  valueLabel,
  selection,
}: {
  material: MaterialListItem;
  index: number;
  searchQuery?: string;
  /** D-217: the property the list is ordered by; its value is shown on the card. */
  valueLabel?: string;
  selection?: CardSelection;
}) {
  const { quality } = material;
  const filled = quality.medido + quality.importado + (quality.calculado ?? 0) + quality.estimado;
  const total = filled + quality.missing;
  // D-258: a card can be carried to the tray, by dragging or by the button in its head.
  const target: TrayTarget = { kind: "material", id: material.id, name: material.name };

  return (
    <Card riseIndex={index} data-tray-carry {...trayDragProps(target)} {...{ [ORIGIN_ATTRIBUTE]: "" }}>
      <CardBody className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2">
              {selection ? (
                <Checkbox
                  // The label holds only the box, 26 px wide: the card keeps it at the 44 px target (D-206, D-254).
                  className="[&_label]:min-w-[var(--target-min)] [&_label]:justify-center"
                  label={<span className="sr-only">{selection.label(material.name)}</span>}
                  checked={selection.isSelected(material.id)}
                  onChange={() => selection.onToggle(material.id)}
                />
              ) : null}
              <Link
                href={`/app/materiais/${material.id}`}
                onClick={markContainerOrigin}
                draggable={false}
                className="break-words text-[0.9375rem] font-semibold text-brand-700"
              >
                <HighlightText text={material.name} query={searchQuery} />
              </Link>
              <TakeToTrayButton target={target} />
            </span>
            {material.subclass ? (
              <span className="text-caption text-ink-subtle">
                <HighlightText text={material.subclass} query={searchQuery} />
              </span>
            ) : null}
            <DesignationCodes designations={material.designations} searchQuery={searchQuery} />
          </div>
          <span
            className="inline-flex min-w-0 max-w-[45%] shrink-0 items-center gap-1.5 break-words rounded-seat bg-surface-sunken px-2 py-1 text-2xs text-ink-muted"
            title={material.class_name}
          >
            <span
              aria-hidden
              className="h-2 w-2 rounded-sm"
              style={{ background: classVisual(material.class_slug).color }}
            />
            {material.class_name}
          </span>
        </div>

        {valueLabel ? (
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-caption">
            <span className="text-ink-muted">{valueLabel}</span>
            <SortValueCell material={material} />
          </p>
        ) : null}

        <div className="flex items-center gap-2.5">
          <Bar
            value={total > 0 ? filled / total : null}
            delay={index * 60}
            className="h-2 flex-1"
            label={t.qualityBreakdown}
          />
          <span className="font-mono text-2xs tabular-nums text-ink-muted">
            {total > 0 ? `${filled}/${total}` : t.noValues}
          </span>
        </div>

        {/* Label written before color: the four states are ordinal by
            confidence, and a reader who can't tell green from amber needs
            the word. */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-edge-subtle pt-3">
          <QualityBar quality={quality} referenceCount={material.reference_count} />
        </div>

        {material.keywords.length > 0 && (
          <span className="flex flex-wrap gap-1">
            {material.keywords.map((kw, i) => (
              // Text plus position: a record may repeat a keyword (D-202).
              <Badge key={`${kw}:${i}`}>
                <HighlightText text={kw} query={searchQuery} />
              </Badge>
            ))}
          </span>
        )}
      </CardBody>
    </Card>
  );
}

/**
 * The catalog on narrow screens.
 *
 * Rendered alongside the table, each hidden at the other's breakpoint
 * (`sm:hidden` here, `hidden sm:block` on the table) — that's what keeps
 * markup semantically correct at each width, instead of forcing a `<table>`
 * to behave like a list via CSS.
 *
 * This duplicates the DOM nodes. Acceptable because the catalog is paginated
 * (D-217: a page of 50 at most); before that it rendered all ~680 at once.
 */
/**
 * D-209: `responsive` is the phone's stand-in for the table (hidden from `sm`
 * up, D-50); `gallery` is the "Galeria" view a reader chose, a grid at every
 * width.
 */
export function MaterialCards({
  materials,
  searchQuery,
  layout = "responsive",
  valueLabel,
  selection,
}: {
  materials: MaterialListItem[];
  searchQuery?: string;
  layout?: "responsive" | "gallery";
  valueLabel?: string;
  selection?: CardSelection;
}) {
  return (
    <ul
      className={
        layout === "gallery"
          ? "grid gap-3 sm:grid-cols-2 2xl:grid-cols-3"
          : "flex flex-col gap-3 sm:hidden"
      }
    >
      {materials.map((material, index) => (
        <li key={material.id}>
          <MaterialCard
            material={material}
            index={index}
            searchQuery={searchQuery}
            valueLabel={valueLabel}
            selection={selection}
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * D-209: the "Lista" view — one line per material, Notion's list: name,
 * family and the quality chips, nothing else. Rows are links, so the whole
 * line is the target.
 */
export function MaterialLines({
  materials,
  searchQuery,
}: {
  materials: MaterialListItem[];
  searchQuery?: string;
}) {
  return (
    <ul className="divide-y divide-line-divider rounded-card border border-line bg-panel">
      {materials.map((material) => (
        <li key={material.id} {...{ [ORIGIN_ATTRIBUTE]: "" }}>
          <Link
            href={`/app/materiais/${material.id}`}
            onClick={markContainerOrigin}
            className="m3-state flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5"
          >
            <span
              aria-hidden
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ background: classVisual(material.class_slug).color }}
            />
            <span className="min-w-0 flex-1 truncate text-body font-medium text-ink">
              <HighlightText text={material.name} query={searchQuery} />
            </span>
            <span className="text-caption text-ink-muted">{material.class_name}</span>
            <QualityBar quality={material.quality} referenceCount={material.reference_count} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
