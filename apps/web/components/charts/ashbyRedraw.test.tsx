import { describe, expect, it, vi } from "vitest";
import { act } from "@testing-library/react";
import { renderWithQuery as render } from "@/lib/testing/queryWrapper";
import type { PropertyMap } from "@/lib/types";
import { AshbyMap } from "./AshbyMap";

/**
 * D-300: a redraw of the figure is what made every click on Mapas slow, and
 * `react-plotly.js` redraws whenever it renders with a new `config`, `data` or
 * `layout`. So the figure must not render at all for a state it does not draw.
 */
const plot = vi.hoisted(() => ({ renders: 0, props: null as Record<string, unknown> | null }));
vi.mock("react-plotly.js", () => ({
  default: (props: Record<string, unknown>) => {
    plot.renders += 1;
    plot.props = props;
    return <div data-testid="plotly-mock" />;
  },
}));

const axis = (slug: string, name: string, unit: string) => ({
  property_slug: slug,
  property_name: name,
  symbol: null,
  unit,
  is_index: false,
});

const MAP = {
  scale: "log",
  x_axis: axis("densidade", "Densidade", "g/cm**3"),
  y_axis: axis("modulo", "Módulo de Young", "GPa"),
  points: [
    {
      material_id: 7,
      material_name: "Aço 1020",
      class_name: "Metais",
      class_slug: "metais",
      is_demo: true,
      x: 7.8,
      y: 207,
      x_min: null,
      x_max: null,
      y_min: null,
      y_max: null,
      x_uncertainty: null,
      y_uncertainty: null,
      x_is_interval: false,
      y_is_interval: false,
      x_quality: "MEDIDO",
      y_quality: "MEDIDO",
      index_value: null,
      index_undefined_reason: null,
    },
  ],
  envelopes: [],
  ellipses: [],
  excluded: [],
  index: null,
  notes: [],
} as unknown as PropertyMap;

describe("AshbyMap — a figura só é redesenhada quando muda (D-300)", () => {
  it("nem o mouse sobre um ponto nem um novo render da página redesenham a figura", async () => {
    const onHoverPoint = vi.fn();
    const ui = (handler: (id: number | null) => void) => <AshbyMap map={MAP} onHoverPoint={handler} />;
    const { findByTestId, getByText, rerender, container } = render(ui((id) => onHoverPoint(id)));
    await findByTestId("plotly-mock");
    const drawn = plot.renders;

    act(() => (plot.props?.onHover as (e: unknown) => void)({ points: [{ customdata: 0 }] }));
    expect(onHoverPoint).toHaveBeenLastCalledWith(7);
    expect(container.querySelector(".chart-tooltip-title")).toHaveTextContent("Aço 1020");

    // The page rendering again hands over new closures: the latest is the one called.
    const later = vi.fn();
    rerender(ui((id) => later(id)));
    act(() => (plot.props?.onUnhover as () => void)());
    expect(later).toHaveBeenLastCalledWith(null);

    expect(plot.renders).toBe(drawn);
    expect(getByText("Metais", { selector: "[data-legend-label]" })).toBeInTheDocument();
  });
});
