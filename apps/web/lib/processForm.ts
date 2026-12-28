// Pure logic of the own-process form (D-320): drafts of text on one side, the
// API payload on the other. Nothing is computed here; the server converts.

import type { DataQuality, ProcessAttribute, ProcessAttributeValueIn, ProcessDetail } from "./types";
import { processoText as t } from "./i18n-processo";
import { toNum } from "./materialForm";

/** One attribute as typed. Every number is text until it is sent. */
export interface AttributeDraft {
  missing: boolean;
  value: string;
  min: string;
  max: string;
  typical: string;
  unit: string;
  labels: string[];
  uncertainty: string;
  condition: string;
  source: string;
  notes: string;
  quality: DataQuality;
}

export type AttributeErrors = Partial<Record<keyof AttributeDraft, string>>;

/** A stored number as a Brazilian reader types it. */
const text = (n: number | null | undefined) => n?.toString().replace(".", ",") ?? "";

/**
 * The typical value as typed. Left blank, the server stores the middle of the
 * range; showing that back would freeze it when the range is edited, so the
 * middle opens blank and is worked out again.
 */
function typicalText(min: number | null, max: number | null, typical: number | null): string {
  if (min === null || max === null || typical === null) return text(typical);
  const isMiddle = Math.abs(typical * 2 - (min + max)) <= 1e-9 * Math.abs(min + max);
  return isMiddle ? "" : text(typical);
}

export function emptyDraft(attribute: ProcessAttribute): AttributeDraft {
  return {
    missing: false,
    value: "",
    min: "",
    max: "",
    typical: "",
    unit: attribute.canonical_unit ?? "",
    labels: [],
    uncertainty: "",
    condition: "",
    source: "",
    notes: "",
    quality: "ESTIMADO",
  };
}

/** The form as it opens: what the source gave, in the unit it gave (never the canonical one). */
export function draftsOf(
  attributes: ProcessAttribute[],
  detail?: ProcessDetail,
): Record<string, AttributeDraft> {
  const stored = new Map((detail?.attributes ?? []).map((v) => [v.attribute_slug, v]));
  return Object.fromEntries(
    attributes.map((attribute) => {
      const draft = emptyDraft(attribute);
      const v = stored.get(attribute.slug);
      if (!v) return [attribute.slug, draft];
      return [
        attribute.slug,
        {
          missing: v.is_missing,
          value: text(v.value_scalar),
          min: text(v.value_min),
          max: text(v.value_max),
          typical: typicalText(v.value_min, v.value_max, v.value_typical),
          unit: v.original_unit ?? draft.unit,
          labels: v.labels,
          uncertainty: text(v.uncertainty),
          condition: v.measurement_condition ?? "",
          source: v.source_label ?? "",
          notes: v.notes ?? "",
          quality: v.data_quality,
        },
      ];
    }),
  );
}

const written = (s: string) => s.trim() !== "";

/** Whether the reader said anything about this attribute. A blank one is not recorded. */
export function isFilled(attribute: ProcessAttribute, d: AttributeDraft): boolean {
  if (d.missing) return true;
  if (attribute.kind === "DISCRETO") return d.labels.length > 0;
  if (attribute.kind === "ENVELOPE") return written(d.min) || written(d.max) || written(d.typical);
  return written(d.value);
}

/** What stops this attribute from being sent; the server checks again. */
export function draftErrors(attribute: ProcessAttribute, d: AttributeDraft): AttributeErrors {
  if (d.missing || !isFilled(attribute, d)) return {};
  const errors: AttributeErrors = {};
  const number = (key: "value" | "min" | "max" | "typical" | "uncertainty", required: boolean) => {
    if (!written(d[key])) {
      if (required) errors[key] = t.required;
    } else if (toNum(d[key]) === null) errors[key] = t.notANumber;
  };
  if (attribute.kind === "DISCRETO") return errors;
  if (attribute.kind === "ENVELOPE") {
    number("min", true);
    number("max", true);
    number("typical", false);
    const [min, max] = [toNum(d.min), toNum(d.max)];
    if (min !== null && max !== null && min > max) errors.min = t.minAboveMax;
  } else {
    number("value", true);
  }
  number("uncertainty", false);
  if (!written(d.unit)) errors.unit = t.required;
  return errors;
}

export function toProcessValues(
  attributes: ProcessAttribute[],
  drafts: Record<string, AttributeDraft>,
): ProcessAttributeValueIn[] {
  return attributes.flatMap((attribute) => {
    const d = drafts[attribute.slug];
    if (!d || !isFilled(attribute, d)) return [];
    const common = {
      attribute_slug: attribute.slug,
      is_missing: d.missing,
      measurement_condition: d.condition.trim() || null,
      notes: d.notes.trim() || null,
      source_label: d.source.trim() || null,
      data_quality: d.quality,
    };
    if (d.missing) return [common];
    if (attribute.kind === "DISCRETO") return [{ ...common, labels: d.labels }];
    const measured = { ...common, unit: d.unit, uncertainty: toNum(d.uncertainty) };
    return attribute.kind === "ENVELOPE"
      ? [
          {
            ...measured,
            value_min: toNum(d.min),
            value_max: toNum(d.max),
            value_typical: toNum(d.typical),
          },
        ]
      : [{ ...measured, value: toNum(d.value) }];
  });
}
