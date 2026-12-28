import { describe, expect, it } from "vitest";
import { draftErrors, draftsOf, emptyDraft, toProcessValues } from "./processForm";
import type { ProcessAttribute, ProcessDetail } from "./types";

const attribute = (over: Partial<ProcessAttribute>): ProcessAttribute => ({
  id: 1,
  name: "Faixa de massa",
  slug: "faixa-massa",
  symbol: null,
  description: null,
  kind: "ENVELOPE",
  variable: "faixa_massa",
  physical_dimension: "[mass]",
  canonical_unit: "kg",
  accepted_units: ["kg", "g"],
  allowed_labels: [],
  better_direction: "NEUTRO" as ProcessAttribute["better_direction"],
  ...over,
});
const mass = attribute({});
const batch = attribute({ slug: "lote", name: "Lote", kind: "ESCALAR", canonical_unit: "1" });
const shape = attribute({
  slug: "forma",
  name: "Forma",
  kind: "DISCRETO",
  canonical_unit: null,
  allowed_labels: ["chapa", "sólido"],
});
const all = [mass, batch, shape];

describe("processForm (D-320)", () => {
  it("leaves out what nobody filled, and never sends a zero for it", () => {
    expect(toProcessValues(all, draftsOf(all))).toEqual([]);
  });

  it("sends the shape of each kind, with the unit as typed", () => {
    const drafts = {
      "faixa-massa": { ...emptyDraft(mass), min: "0,5", max: "20", unit: "g", source: " Livro " },
      lote: { ...emptyDraft(batch), value: "100" },
      forma: { ...emptyDraft(shape), labels: ["chapa"] },
    };
    const [m, l, f] = toProcessValues(all, drafts);
    expect(m).toMatchObject({ value_min: 0.5, value_max: 20, value_typical: null, unit: "g" });
    expect(m?.source_label).toBe("Livro");
    expect(l).toMatchObject({ value: 100, is_missing: false });
    expect(f).toMatchObject({ labels: ["chapa"] });
    expect(f).not.toHaveProperty("unit");
  });

  it("a declared absence carries no number even if one was typed before", () => {
    const drafts = { "faixa-massa": { ...emptyDraft(mass), min: "1", max: "2", missing: true } };
    const [m] = toProcessValues([mass], drafts);
    expect(m?.is_missing).toBe(true);
    expect(m).not.toHaveProperty("value_min");
  });

  it("points at text that is not a number, a missing bound and a swapped range", () => {
    const d = emptyDraft(mass);
    expect(draftErrors(mass, d)).toEqual({});
    expect(Object.keys(draftErrors(mass, { ...d, min: "abc" }))).toEqual(["min", "max"]);
    expect(draftErrors(mass, { ...d, min: "5", max: "1" })).toHaveProperty("min");
    expect(draftErrors(batch, { ...emptyDraft(batch), value: "1", uncertainty: "x" })).toHaveProperty(
      "uncertainty",
    );
  });

  it("opens the middle the server worked out as blank, and a typed typical as typed", () => {
    const stored = (typical: number) =>
      ({
        attributes: [
          { attribute_slug: "faixa-massa", value_min: 0.1, value_max: 90, value_typical: typical },
        ],
      }) as unknown as ProcessDetail;
    expect(draftsOf(all, stored(45.05))["faixa-massa"]).toMatchObject({ min: "0,1", typical: "" });
    expect(draftsOf(all, stored(12.5))["faixa-massa"]?.typical).toBe("12,5");
  });

  it("opens a stored value in the unit the source used", () => {
    const detail = {
      attributes: [
        {
          attribute_slug: "faixa-massa",
          value_min: 100,
          value_max: 2000,
          original_unit: "g",
          normalized_min: 0.1,
          labels: [],
          data_quality: "MEDIDO",
          is_missing: false,
        },
      ],
    } as unknown as ProcessDetail;
    expect(draftsOf(all, detail)["faixa-massa"]).toMatchObject({
      min: "100",
      max: "2000",
      unit: "g",
      quality: "MEDIDO",
    });
  });
});
