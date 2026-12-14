import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { SavedView } from "@/lib/types";

const stored: SavedView[] = [];
const createSavedView = vi.fn((payload: Record<string, unknown>) => Promise.resolve(payload));

vi.mock("@/lib/api", () => ({
  listSavedViews: (scope: string) => Promise.resolve(stored.filter((v) => v.scope === scope)),
  createSavedView: (payload: Record<string, unknown>) => createSavedView(payload),
  updateSavedView: () => Promise.resolve({}),
  deleteSavedView: () => Promise.resolve(),
}));

const { LayoutBlocks } = await import("./OverviewBlocks");

function mount(customise?: { open: string; close: string }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LayoutBlocks
        scope="inicio"
        label="Blocos do Início"
        hint="Arraste para mudar a ordem."
        resetLabel="Voltar ao padrão"
        emptyLabel={(name) => `${name}: nada por enquanto.`}
        customise={customise}
        blocks={[
          { id: "a", name: "Bloco A", node: <p>conteúdo A</p> },
          { id: "vazio", name: "Bloco vazio", node: null },
          { id: "b", name: "Bloco B", node: <p>conteúdo B</p> },
        ]}
      />
    </QueryClientProvider>,
  );
}

describe("LayoutBlocks no Início (D-232b)", () => {
  it("segue a ordem guardada na conta, sob o escopo do Início", async () => {
    stored.splice(0, stored.length, {
      id: 1,
      scope: "inicio",
      name: "Layout",
      kind: "layout",
      config: { filters: {}, blocks: ["b", "a"], hidden: [] },
      position: 0,
      created_at: "2026-11-13T00:00:00Z",
      updated_at: "2026-11-13T00:00:00Z",
    });
    mount();
    await waitFor(() => {
      const texts = screen.getAllByText(/conteúdo [AB]/).map((n) => n.textContent);
      expect(texts).toEqual(["conteúdo B", "conteúdo A"]);
    });
  });

  it("um bloco sem nada a mostrar fica no lugar e diz isso numa linha", () => {
    stored.splice(0, stored.length);
    const { container } = mount();
    const empty = Array.from(container.querySelectorAll(".ds-block-body")).filter(
      (b) => b.childElementCount === 0,
    );
    expect(empty).toHaveLength(1);
    expect(empty[0]).toHaveAttribute("data-empty", "Bloco vazio: nada por enquanto.");
  });

  it("mover com Alt+↓ grava o layout do Início na conta", async () => {
    stored.splice(0, stored.length);
    createSavedView.mockClear();
    mount();
    fireEvent.keyDown(screen.getByRole("button", { name: /Mover Bloco A/ }), {
      key: "ArrowDown",
      altKey: true,
    });
    await waitFor(() => expect(createSavedView).toHaveBeenCalled());
    expect(createSavedView.mock.calls[0]?.[0]).toMatchObject({
      scope: "inicio",
      kind: "layout",
      config: { blocks: ["vazio", "a", "b"], hidden: [] },
    });
  });

  describe("com o botão Personalizar (D-275)", () => {
    const customise = { open: "Personalizar", close: "Concluir" };

    it("em repouso marca a seção como quieta e não desenha bloco oculto", async () => {
      stored.splice(0, stored.length, {
        id: 2,
        scope: "inicio",
        name: "Layout",
        kind: "layout",
        config: { filters: {}, blocks: ["a", "vazio", "b"], hidden: ["b"] },
        position: 0,
        created_at: "2026-12-12T00:00:00Z",
        updated_at: "2026-12-12T00:00:00Z",
      });
      mount(customise);
      const section = screen.getByRole("region", { name: "Blocos do Início" });
      expect(section).toHaveAttribute("data-quiet");
      await waitFor(() => expect(screen.queryByText("conteúdo B")).not.toBeInTheDocument());
      expect(screen.getByText("conteúdo A")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Voltar ao padrão" })).not.toBeInTheDocument();
    });

    it("Personalizar traz os blocos ocultos, o voltar ao padrão e a explicação", async () => {
      mount(customise);
      const toggle = screen.getByRole("button", { name: "Personalizar" });
      expect(toggle).toHaveAttribute("aria-pressed", "false");
      fireEvent.click(toggle);
      const section = screen.getByRole("region", { name: "Blocos do Início" });
      expect(section).not.toHaveAttribute("data-quiet");
      expect(screen.getByRole("button", { name: "Concluir" })).toHaveAttribute("aria-pressed", "true");
      await waitFor(() => expect(screen.getAllByRole("button", { name: /Bloco B/ }).length).toBeGreaterThan(0));
      expect(await screen.findByRole("button", { name: "Voltar ao padrão" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Mais informações" })).toBeInTheDocument();
    });
  });
});
