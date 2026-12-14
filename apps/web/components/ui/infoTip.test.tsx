import { describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ptBR } from "@/lib/i18n";
import { CardHeader, Checkbox, Input, InfoTip, PageHeader, Section, SidePeek } from "@/components/ui";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/catalogo" }));

const trackUsage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/usage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/usage")>()),
  trackUsage,
}));

const TEXT = "Só existem valores cadastrados ou importados.";

function tipOf(button: HTMLElement): HTMLElement {
  const id = button.getAttribute("aria-describedby");
  const tip = id ? document.getElementById(id) : null;
  if (!tip) throw new Error("the button describes nothing");
  return tip;
}

function about(subject: string): HTMLElement {
  const button = screen
    .getAllByRole("button", { name: ptBR.ui.info })
    .find((candidate) => candidate.getAttribute("data-about") === subject);
  if (!button) throw new Error(`no hint about ${subject}`);
  return button;
}

describe("InfoTip (D-272)", () => {
  it("keeps the text in the document, closed, and says what it is about", () => {
    render(<InfoTip label="Catálogo">{TEXT}</InfoTip>);
    const button = about("Catálogo");
    const tip = tipOf(button);
    expect(tip).toHaveTextContent(TEXT);
    expect(tip).toHaveAttribute("role", "tooltip");
    expect(tip).toHaveClass("sr-only");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("opens on hover and closes a moment after the pointer leaves", async () => {
    render(<InfoTip>{TEXT}</InfoTip>);
    const button = screen.getByRole("button", { name: ptBR.ui.info });
    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    expect(tipOf(button)).toHaveClass("ds-info-tip-bubble");
    expect(button).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerLeave(button.parentElement as HTMLElement, { pointerType: "mouse" });
    await new Promise((resolve) => setTimeout(resolve, 220));
    expect(tipOf(button)).toHaveClass("sr-only");
  });

  it("opens on focus, and Escape closes it", async () => {
    const user = userEvent.setup();
    render(<InfoTip>{TEXT}</InfoTip>);
    await user.tab();
    const button = screen.getByRole("button", { name: ptBR.ui.info });
    expect(button).toHaveFocus();
    expect(tipOf(button)).toHaveClass("ds-info-tip-bubble");
    await user.keyboard("{Escape}");
    expect(tipOf(button)).toHaveClass("sr-only");
  });

  it("a click pins it open (how a touch screen reads it) and a press elsewhere lets go", () => {
    render(
      <div>
        <InfoTip>{TEXT}</InfoTip>
        <p>fora</p>
      </div>,
    );
    const button = screen.getByRole("button", { name: ptBR.ui.info });
    fireEvent.click(button);
    expect(tipOf(button)).toHaveClass("ds-info-tip-bubble");
    // Pinned: the pointer leaving does not close it.
    fireEvent.pointerLeave(button.parentElement as HTMLElement, { pointerType: "mouse" });
    expect(tipOf(button)).toHaveClass("ds-info-tip-bubble");
    fireEvent.pointerDown(screen.getByText("fora"));
    expect(tipOf(button)).toHaveClass("sr-only");
  });

});

describe("InfoTip inside a modal panel (D-272)", () => {
  it("Escape closes the hint first; the panel behind it stays open", async () => {
    const user = userEvent.setup();
    let closed = 0;
    render(
      <SidePeek open title="Assistente" onClose={() => (closed += 1)} info={TEXT}>
        <button type="button">dentro</button>
      </SidePeek>,
    );
    const button = about("Assistente");
    act(() => button.focus());
    expect(tipOf(button)).toHaveClass("ds-info-tip-bubble");
    await user.keyboard("{Escape}");
    expect(tipOf(button)).toHaveClass("sr-only");
    expect(closed).toBe(0);
    // With the hint closed, Escape is the panel's again.
    await user.keyboard("{Escape}");
    expect(closed).toBe(1);
  });
});

describe("the explanation moves behind the «i» (D-272)", () => {
  it("PageHeader, Section and CardHeader draw `info` as a hint and `description` as a line", () => {
    render(
      <>
        <PageHeader title="Catálogo" info="O que a tela faz." description="Estudo da viga" eyebrow={false} />
        <Section title="Filtros" info="Como filtrar.">
          <span>conteúdo</span>
        </Section>
        <CardHeader title="Resumo" info="O que o resumo mostra." />
      </>,
    );
    expect(tipOf(about("Catálogo"))).toHaveTextContent(
      "O que a tela faz.",
    );
    expect(tipOf(about("Filtros"))).toHaveTextContent(
      "Como filtrar.",
    );
    expect(tipOf(about("Resumo"))).toHaveTextContent(
      "O que o resumo mostra.",
    );
    // Data stays written on the page.
    expect(screen.getByText("Estudo da viga").tagName).toBe("P");
  });

  it("a field's hint is the «i» by its label and still describes the control", () => {
    render(<Input label="Módulo mínimo" hint="Em GPa." />);
    const input = screen.getByRole("textbox", { name: "Módulo mínimo" });
    const button = about("Módulo mínimo");
    expect(input.getAttribute("aria-describedby")).toBe(button.getAttribute("aria-describedby"));
    expect(tipOf(button)).toHaveTextContent("Em GPa.");
  });

  it("an error is written under the field, and the hint keeps its «i»", () => {
    render(<Input label="Módulo mínimo" hint="Em GPa." error="Informe um número." />);
    const input = screen.getByRole("textbox", { name: "Módulo mínimo" });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Informe um número.");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
    const button = about("Módulo mínimo");
    expect(button.getAttribute("aria-describedby")).not.toBe(alert.id);
  });

  it("a field with no visible label keeps its hint written", () => {
    render(<Input aria-label="Busca" hint="Digite um nome." />);
    expect(screen.getByText("Digite um nome.").tagName).toBe("P");
  });

  it("a checkbox's hint sits outside its label, so pressing it does not tick the box", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Incluir demonstração" hint="Dados fictícios." checked={false} onChange={() => {}} />);
    const box = screen.getByRole("checkbox", { name: "Incluir demonstração" });
    await user.click(about("Incluir demonstração"));
    expect(box).not.toBeChecked();
  });
});

describe("InfoTip: contagem de leitura (D-279)", () => {
  it("conta uma vez o \"i\" que ficou aberto para ser lido, pelo rótulo", () => {
    cleanup();
    vi.useFakeTimers();
    try {
      trackUsage.mockClear();
      render(<InfoTip label="Módulo de Young">{TEXT}</InfoTip>);
      const button = about("Módulo de Young");
      act(() => fireEvent.pointerEnter(button.parentElement as HTMLElement, { pointerType: "mouse" }));
      act(() => vi.advanceTimersByTime(300));
      expect(trackUsage).not.toHaveBeenCalledWith("info_open", "modulo-de-young");
      act(() => vi.advanceTimersByTime(600));
      expect(trackUsage).toHaveBeenCalledWith("info_open", "modulo-de-young");
      act(() => fireEvent.click(button));
      act(() => fireEvent.click(button));
      act(() => vi.advanceTimersByTime(2000));
      // Only this hint's calls: a hint left open by an earlier test may count too.
      const mine = trackUsage.mock.calls.filter((call) => call[1] === "modulo-de-young");
      expect(mine).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("um ponteiro que só passa por cima não conta", () => {
    cleanup();
    vi.useFakeTimers();
    try {
      trackUsage.mockClear();
      render(<InfoTip label="Coeficiente de Poisson">{TEXT}</InfoTip>);
      const button = about("Coeficiente de Poisson");
      const wrap = button.parentElement as HTMLElement;
      act(() => fireEvent.pointerEnter(button, { pointerType: "mouse" }));
      act(() => vi.advanceTimersByTime(200));
      act(() => fireEvent.pointerLeave(wrap, { pointerType: "mouse" }));
      // The leave closes it after its 150 ms grace; the read timer goes with it.
      act(() => vi.advanceTimersByTime(200));
      act(() => vi.advanceTimersByTime(2000));
      expect(button).toHaveAttribute("aria-expanded", "false");
      expect(trackUsage).not.toHaveBeenCalledWith("info_open", "coeficiente-de-poisson");
    } finally {
      vi.useRealTimers();
    }
  });
});
