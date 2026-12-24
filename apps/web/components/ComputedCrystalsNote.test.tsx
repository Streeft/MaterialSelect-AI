import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ComputedCrystalsNote } from "./ComputedCrystalsNote";

describe("ComputedCrystalsNote (D-309)", () => {
  it("draws nothing while there is nothing to say", () => {
    const { container, rerender } = render(<ComputedCrystalsNote leftOut={0} onInclude={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<ComputedCrystalsNote leftOut={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("states the server's count and brings the crystals in, and back out", () => {
    const onInclude = vi.fn();
    const { rerender } = render(<ComputedCrystalsNote leftOut={2984} onInclude={onInclude} />);
    expect(screen.getByText(/2\.984 cristais/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Incluir cristais" }));
    expect(onInclude).toHaveBeenLastCalledWith(true);
    rerender(<ComputedCrystalsNote leftOut={0} included onInclude={onInclude} />);
    fireEvent.click(screen.getByRole("button", { name: "Tirar cristais" }));
    expect(onInclude).toHaveBeenLastCalledWith(false);
  });

  it("points to the class stage where a study decides", () => {
    render(<ComputedCrystalsNote leftOut={3} />);
    expect(screen.getByText(/escolha a classe JARVIS/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
