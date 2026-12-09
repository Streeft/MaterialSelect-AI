import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DemoDataBadge } from "./DemoDataBadge";

describe("DemoDataBadge (D-265)", () => {
  it("aparece quando a resposta usa dado de demonstração", () => {
    render(<DemoDataBadge includesDemo />);
    expect(screen.getByText("Dado de demonstração")).toBeTruthy();
  });

  it("some quando a resposta não usa", () => {
    const { container } = render(<DemoDataBadge includesDemo={false} />);
    expect(container.textContent).toBe("");
  });

  it("some quando o servidor não mandou o campo", () => {
    const { container } = render(<DemoDataBadge includesDemo={undefined} />);
    expect(container.textContent).toBe("");
  });
});
