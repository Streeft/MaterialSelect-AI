import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FAMILY_DRAWINGS } from "@/lib/familyDrawings";
import { FamilyDrawing } from "./FamilyDrawing";

describe("FamilyDrawing (D-323)", () => {
  it.each(Object.keys(FAMILY_DRAWINGS))("%s tem desenho com descrição própria", (slug) => {
    render(<FamilyDrawing slug={slug} />);
    expect(screen.getByRole("img").getAttribute("aria-label")?.length).toBeGreaterThan(20);
    expect(screen.getByText(/fora de escala/)).toBeInTheDocument();
  });

  it("família sem desenho não mostra o de outra", () => {
    const { container } = render(<FamilyDrawing slug="madeiras" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("não aceita um nome herdado de objeto como família", () => {
    const { container } = render(<FamilyDrawing slug="constructor" />);
    expect(container).toBeEmptyDOMElement();
  });
});
