import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MathTex } from "./MathTex";

function sizes(scrollWidth: number, clientWidth: number) {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
}

afterEach(() => vi.restoreAllMocks());

describe("MathTex", () => {
  it("stays out of the tab order when the formula fits", () => {
    sizes(100, 100);
    render(<MathTex latex="\frac{E}{\rho}" label="Módulo de Young / Densidade" />);
    expect(screen.getByRole("img", { name: "Módulo de Young / Densidade" })).not.toHaveAttribute("tabindex");
  });

  it("joins the tab order when the formula scrolls sideways", () => {
    sizes(240, 120);
    render(<MathTex latex="\frac{E}{\rho}" label="Módulo de Young / Densidade" />);
    expect(screen.getByRole("img", { name: "Módulo de Young / Densidade" })).toHaveAttribute("tabindex", "0");
  });
});
