import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { screen } from "shadow-dom-testing-library";
import { FirstUseGuide, GUIDE_KEY } from "./FirstUseGuide";
import { ptBR } from "@/lib/i18n";
import { findA11yViolations, describeViolations } from "@/lib/testing/axe";

const t = ptBR.home;

beforeEach(() => window.localStorage.clear());
afterEach(() => window.localStorage.clear());

describe("FirstUseGuide (D-222)", () => {
  it("lembra o que foi marcado e some quando dispensado, só neste aparelho", async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<FirstUseGuide />);
    const first = await screen.findByLabelText(t.guideSteps[0]!.label);
    await user.click(first);
    expect(screen.getByText(t.guideProgress(1, 3))).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(GUIDE_KEY)!).done).toEqual(["funcao"]);

    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toHaveLength(0);

    unmount();
    render(<FirstUseGuide />);
    expect(await screen.findByLabelText(t.guideSteps[0]!.label)).toBeChecked();

    await user.click(await screen.findByShadowRole("button", { name: t.guideDismiss }));
    expect(screen.queryByText(t.guideTitle)).not.toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(GUIDE_KEY)!).dismissed).toBe(true);

    // D-269: dismissed is not gone — one button brings it back, ticks kept.
    await user.click(await screen.findByShadowRole("button", { name: t.guideReopen }));
    expect(await screen.findByText(t.guideTitle)).toBeInTheDocument();
    expect(await screen.findByLabelText(t.guideSteps[0]!.label)).toBeChecked();
    expect(JSON.parse(window.localStorage.getItem(GUIDE_KEY)!).dismissed).toBe(false);
  });

  it("fecha quando o último passo é marcado e reabre com os passos por fazer (D-275)", async () => {
    window.localStorage.removeItem(GUIDE_KEY);
    const user = userEvent.setup();
    render(<FirstUseGuide />);
    for (const step of t.guideSteps) {
      await user.click(await screen.findByLabelText(step.label));
    }
    expect(screen.queryByText(t.guideTitle)).not.toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(GUIDE_KEY)!)).toEqual({
      done: t.guideSteps.map((step) => step.id),
      dismissed: true,
    });

    await user.click(await screen.findByShadowRole("button", { name: t.guideReopen }));
    expect(await screen.findByText(t.guideTitle)).toBeInTheDocument();
    expect(await screen.findByLabelText(t.guideSteps[0]!.label)).not.toBeChecked();
    expect(screen.getByText(t.guideProgress(0, t.guideSteps.length))).toBeInTheDocument();
  });

  it("funciona sem armazenamento", async () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<FirstUseGuide />);
    expect(await screen.findByText(t.guideTitle)).toBeInTheDocument();
    spy.mockRestore();
  });
});
