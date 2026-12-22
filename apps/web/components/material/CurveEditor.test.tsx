import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { screen } from "shadow-dom-testing-library";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ptBR } from "@/lib/i18n";
import type { Curve, CurveKindSpec } from "@/lib/types";

const t = ptBR.curves.edit;

const api = vi.hoisted(() => ({
  listCurveKinds: vi.fn(),
  createMaterialCurve: vi.fn(),
  replaceMaterialCurve: vi.fn(),
  listSources: vi.fn(),
}));
vi.mock("@/lib/api", () => ({
  listCurveKinds: api.listCurveKinds,
  createMaterialCurve: api.createMaterialCurve,
  replaceMaterialCurve: api.replaceMaterialCurve,
  listSources: api.listSources,
}));

const { CurveEditor, parsePoints } = await import("./CurveEditor");

const units = (list: string[]) => list.map((unit) => ({ unit, label: unit }));
const specs: CurveKindSpec[] = [
  {
    kind: "TENSAO_DEFORMACAO",
    label: "Tensão–deformação",
    x_quantities: [{ key: "deformacao", name: "Deformação", reading_unit: "%", units: units(["%", "dimensionless"]) }],
    y_quantities: [{ key: "tensao", name: "Tensão", reading_unit: "MPa", units: units(["MPa", "GPa"]) }],
    parameter_quantities: [
      { key: "temperatura", name: "Temperatura", reading_unit: "degC", units: units(["degC", "K"]) },
    ],
  },
];

function mount(props: { curve?: Curve } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CurveEditor materialId={3} onDone={vi.fn()} {...props} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  api.listCurveKinds.mockReset().mockResolvedValue(specs);
  api.createMaterialCurve.mockReset().mockResolvedValue({});
  api.replaceMaterialCurve.mockReset().mockResolvedValue({});
  api.listSources.mockReset().mockResolvedValue([
    { id: 5, label: "Norma Z", is_demo: false },
    { id: 6, label: "Fonte de demonstração", is_demo: true },
  ]);
});

describe("parsePoints", () => {
  it("reads x; y with a decimal comma and the four-column band form", () => {
    expect(parsePoints("0; 0\n0,2; 400,5\n1,5; 520; 500; 540", 1)).toEqual({
      points: [
        { x: 0, y: 0 },
        { x: 0.2, y: 400.5 },
        { x: 1.5, y: 520, y_min: 500, y_max: 540 },
      ],
    });
  });

  it("does not sort, fill or drop: blank lines are skipped, a bad line is named", () => {
    expect(parsePoints("2 5\n\n1 3", 1)).toEqual({
      points: [
        { x: 2, y: 5 },
        { x: 1, y: 3 },
      ],
    });
    expect(parsePoints("1; 2\n3; abc", 2)).toEqual({ error: t.badLine(2, 2) });
    expect(parsePoints("1; 2; 3", 1)).toEqual({ error: t.badLine(1, 1) });
    expect(parsePoints("1; ", 1)).toEqual({ error: t.badLine(1, 1) });
  });
});

describe("CurveEditor (TM4-d)", () => {
  it("sends the points in the source's units and lets the server convert", async () => {
    mount();
    await userEvent.type(await screen.findByRole("textbox", { name: t.titleField }), "Tração");
    await userEvent.type(screen.getByRole("textbox", { name: ptBR.detail.edit.newSourceLabel }), "Ensaio Z");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: t.quality }), "MEDIDO");
    await userEvent.type(screen.getByRole("textbox", { name: t.points }), "0; 0{Enter}0,2; 400");
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    await waitFor(() => expect(api.createMaterialCurve).toHaveBeenCalled());
    expect(api.createMaterialCurve).toHaveBeenCalledWith(
      3,
      expect.objectContaining({
        kind: "TENSAO_DEFORMACAO",
        title: "Tração",
        x_quantity: "deformacao",
        x_unit: "%",
        y_quantity: "tensao",
        y_unit: "MPa",
        parameter_quantity: null,
        path_kind: "function",
        source_label: "Ensaio Z",
        data_quality: "MEDIDO",
        strain_measure: null,
        series: [
          {
            label: null,
            conditions: null,
            parameter: null,
            parameter_unit: null,
            points: [
              { x: 0, y: 0 },
              { x: 0.2, y: 400 },
            ],
          },
        ],
      }),
    );
  });

  it("names the wrong line instead of sending", async () => {
    mount();
    await userEvent.type(await screen.findByRole("textbox", { name: t.points }), "1; x");
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    expect(await screen.findByRole("alert")).toHaveTextContent(t.badLine(1, 1));
    expect(api.createMaterialCurve).not.toHaveBeenCalled();
  });

  it("shows the server's refusal", async () => {
    api.createMaterialCurve.mockRejectedValue(Object.assign(new Error("x tem de crescer ao longo da série"), { status: 422 }));
    mount();
    await userEvent.type(
      await screen.findByRole("textbox", { name: ptBR.detail.edit.newSourceLabel }),
      "Ensaio",
    );
    await userEvent.selectOptions(screen.getByRole("combobox", { name: t.quality }), "MEDIDO");
    await userEvent.type(screen.getByRole("textbox", { name: t.points }), "1; 1{Enter}0; 2");
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    expect(await screen.findByRole("alert")).toHaveTextContent("x tem de crescer");
  });

  it("sends a hysteresis loop as a path, in the typed order (D-118)", async () => {
    mount();
    await userEvent.type(await screen.findByRole("textbox", { name: t.titleField }), "Laço");
    await userEvent.type(screen.getByRole("textbox", { name: ptBR.detail.edit.newSourceLabel }), "Ensaio cíclico");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: t.quality }), "MEDIDO");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: t.pathKind }), "path");
    await userEvent.type(
      screen.getByRole("textbox", { name: t.points }),
      "0; 0{Enter}0,4; 300{Enter}0,2; 0{Enter}-0,2; -300",
    );
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    await waitFor(() => expect(api.createMaterialCurve).toHaveBeenCalled());
    const payload = api.createMaterialCurve.mock.calls[0]![1];
    expect(payload.path_kind).toBe("path");
    expect(payload.series[0]!.points.map((p: { x: number }) => p.x)).toEqual([0, 0.4, 0.2, -0.2]);
  });
});

describe("a origem da curva (D-299)", () => {
  const stored = {
    id: 9,
    kind: "TENSAO_DEFORMACAO",
    title: "Tração importada",
    description: null,
    x_axis: { quantity: "deformacao", original_unit: "%", title: null },
    y_axis: { quantity: "tensao", original_unit: "MPa", title: null },
    parameter: null,
    path_kind: "function",
    source_id: 5,
    source_label: "Norma Z",
    citation: null,
    data_quality: "IMPORTADO",
    strain_measure: "engineering",
    series: [
      {
        label: null,
        conditions: null,
        parameter_original: null,
        parameter_original_unit: null,
        points: [
          { x_original: 0, y_original: 0, y_min_original: null, y_max_original: null },
          { x_original: 1, y_original: 200, y_min_original: null, y_max_original: null },
        ],
      },
    ],
  } as unknown as Curve;

  it("keeps the stored source, quality and measure when only the title changes", async () => {
    mount({ curve: stored });
    await userEvent.type(await screen.findByRole("textbox", { name: t.titleField }), " 2");
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    await waitFor(() => expect(api.replaceMaterialCurve).toHaveBeenCalled());
    const payload = api.replaceMaterialCurve.mock.calls[0]![2];
    expect(payload).toMatchObject({
      source_id: 5,
      data_quality: "IMPORTADO",
      strain_measure: "engineering",
    });
    expect(payload.source_label).toBeUndefined();
  });

  it("asks for the source and the quality instead of assuming them", async () => {
    mount();
    await userEvent.type(await screen.findByRole("textbox", { name: t.points }), "0; 0{Enter}1; 2");
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    expect(await screen.findByRole("alert")).toHaveTextContent(t.sourceRequired);
    await userEvent.type(
      screen.getByRole("textbox", { name: ptBR.detail.edit.newSourceLabel }),
      "Ensaio",
    );
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    expect(await screen.findByRole("alert")).toHaveTextContent(t.qualityRequired);
    expect(api.createMaterialCurve).not.toHaveBeenCalled();
  });

  it("does not offer a demonstration source on a real material", async () => {
    mount();
    await screen.findByRole("option", { name: "Norma Z" });
    expect(screen.queryByRole("option", { name: "Fonte de demonstração" })).toBeNull();
  });
});
