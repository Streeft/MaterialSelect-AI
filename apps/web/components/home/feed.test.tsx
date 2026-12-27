import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { screen } from "shadow-dom-testing-library";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ptBR } from "@/lib/i18n";
import { findA11yViolations, describeViolations } from "@/lib/testing/axe";
import { draftKey, serializeDraft, type DraftData } from "@/lib/selectionDraft";
import { MAP_URL_KEY, RECENTS_KEY, recordMapUrl, resetNavMemory } from "@/lib/navMemory";
import type { Bookmark, StudySummary } from "@/lib/types";
import { HomeBox } from "./HomeBox";
import { HomeFeed } from "./HomeFeed";

const t = ptBR.home;
const f = t.feed;

const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/app", useRouter: () => ({ push, replace: vi.fn() }) }));

const api = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  listNotebooks: vi.fn(),
  listStudies: vi.fn(),
  getMyRecords: vi.fn(),
  listCatalogReleases: vi.fn(),
  quickSearch: vi.fn(),
  getAIStatus: vi.fn(),
}));
vi.mock("@/lib/api", () => api);

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const draftData: DraftData = {
  name: "Viga de ponte",
  functionText: "",
  objectiveText: "",
  freeVariables: "",
  universe: "material",
  stages: [],
  indexMode: "",
  customExpression: "",
  indexGoal: "",
  indexConfirmed: false,
  criteria: [],
  method: "",
  normalization: "",
  useAhp: false,
};

function bookmark(name: string, id: number): Bookmark {
  return {
    universe: "material",
    at: "2026-10-15T12:00:00Z",
    process: null,
    material: {
      id,
      name,
      class_name: "Metais",
      class_slug: "metais",
      subclass: null,
      is_demo: false,
      is_own_record: false,
      keywords: [],
      designations: [],
      quality: { medido: 1, importado: 0, estimado: 0, missing: 0 },
    },
  } as Bookmark;
}

const study: StudySummary = {
  id: 7,
  name: "Painel de fuselagem",
  description: null,
  created_at: "2026-03-14T10:00:00Z",
  constraint_count: 1,
  universe: "material",
  criterion_count: 2,
  stage_count: 1,
};

const release = {
  slug: "a",
  name: "Catálogo oficial",
  release: "2026.1",
  is_demo: false,
  imported_at: "2026-10-02T12:00:00Z",
  material_count: 10,
};

beforeEach(() => {
  window.localStorage.clear();
  resetNavMemory();
  push.mockReset();
  api.getCurrentUser.mockResolvedValue({ id: 3, name: "Maria Souza", email: "m@x.br" });
  api.listNotebooks.mockResolvedValue([]);
  api.listStudies.mockResolvedValue([]);
  api.getMyRecords.mockResolvedValue({ favorites: [], recents: [], own_records: [] });
  api.listCatalogReleases.mockResolvedValue([]);
  api.getAIStatus.mockResolvedValue({ enabled: true, provider: "mock", simulated: true, disclaimer: "x" });
});
afterEach(() => window.localStorage.clear());

async function openTab(name: string) {
  await userEvent.click(screen.getByRole("tab", { name }));
}
const row = (name: RegExp) => screen.findByRole("link", { name });

describe("Início: Sugeridos (D-310)", () => {
  it("sem nada aberto, lista as tarefas, cada uma um link", async () => {
    const { container } = render(<HomeFeed />, { wrapper });
    const list = screen.getByRole("list", { name: f.tabs.sugeridos });
    expect(within(list).getAllByRole("listitem")).toHaveLength(t.tasks.length);
    expect(await row(/Importar uma planilha/)).toHaveAttribute("href", "/app/importar");
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toHaveLength(0);
  });

  it("começa pelo que ficou aberto e diz por quê", async () => {
    window.localStorage.setItem(draftKey(3), serializeDraft("limits", draftData, new Date("2026-11-10T12:00:00Z")));
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify([{ href: "/app/mapas", label: "Mapas" }]));
    window.localStorage.setItem("msai:pinned-maps", JSON.stringify([{ id: 4, name: "E × ρ" }]));
    recordMapUrl("/app/mapas?estado=eyJ4Ijoi&sel=1,2");
    api.listNotebooks.mockResolvedValue([
      { id: 1, title: "Antigo", emoji: "📘", source_count: 1, updated_at: "2026-01-01T00:00:00Z" },
      { id: 2, title: "Fadiga em eixos", emoji: "📗", source_count: 3, updated_at: "2026-11-01T00:00:00Z" },
    ]);
    api.listStudies.mockResolvedValue([study]);
    api.getMyRecords.mockResolvedValue({
      favorites: [],
      recents: [bookmark("Aço 1", 1), bookmark("Aço 2", 2), bookmark("Aço 3", 3)],
      own_records: [],
    });
    const { container } = render(<HomeFeed />, { wrapper });

    expect(await row(/Viga de ponte/)).toHaveAttribute("href", "/app/selecao");
    expect(screen.getByText(f.lastMap).closest("a")).toHaveAttribute("href", "/app/mapas?estado=eyJ4Ijoi&sel=1,2");
    expect(await row(/Fadiga em eixos/)).toHaveAttribute("href", "/app/cadernos/2");
    expect(screen.getByText(f.lastNotebook(3))).toBeInTheDocument();
    expect(screen.queryByText(/Antigo/)).not.toBeInTheDocument();
    expect(await row(/Painel de fuselagem/)).toHaveAttribute("href", "/app/selecao?estudo=7");
    expect(await row(/E × ρ/)).toHaveAttribute("href", "/app/mapas?grafico=4");
    expect(await row(/Aço 2/)).toHaveAttribute("href", "/app/materiais/2");
    expect(screen.queryByText("Aço 3")).not.toBeInTheDocument();
    // The tasks come after what was already open, never instead of it.
    expect(screen.getAllByRole("link").at(-1)).toHaveAttribute("href", "/app/importar");
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toHaveLength(0);
  });

  it("não oferece o rascunho de outra conta nem um endereço que não é do mapa", async () => {
    window.localStorage.setItem(draftKey(99), serializeDraft("limits", draftData));
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify([{ href: "/app/mapas", label: "Mapas" }]));
    window.localStorage.setItem(MAP_URL_KEY, JSON.stringify(["https://outro.site/app/mapas?x=1"]));
    render(<HomeFeed />, { wrapper });
    expect((await screen.findByText(f.lastMap)).closest("a")).toHaveAttribute("href", "/app/mapas");
    expect(screen.queryByText("Viga de ponte")).not.toBeInTheDocument();
  });
});

describe("Início: as outras abas (D-310)", () => {
  it("Recentes lista até dez e pula o registro que não existe mais", async () => {
    const gone: Bookmark = { universe: "material", at: "2026-10-15T10:00:00Z", material: null, process: null };
    const many = Array.from({ length: 12 }, (_, i) => bookmark(`Material ${i + 1}`, i + 1));
    api.getMyRecords.mockResolvedValue({ favorites: [], recents: [gone, ...many], own_records: [] });
    render(<HomeFeed />, { wrapper });
    await openTab(f.tabs.recentes);
    const list = await screen.findByRole("list", { name: f.tabs.recentes });
    expect(within(list).getAllByRole("link")).toHaveLength(10);
    expect(within(list).getAllByText("Catálogo / Metais")).toHaveLength(10);
    expect(screen.getByRole("link", { name: f.allRecords })).toHaveAttribute("href", "/app/meus-registros");
  });

  it("vazio e falha dizem coisas diferentes", async () => {
    const { unmount } = render(<HomeFeed />, { wrapper });
    await openTab(f.tabs.recentes);
    expect(await screen.findByText(t.recentEmpty)).toBeInTheDocument();
    await openTab(f.tabs.favoritos);
    expect(await screen.findByText(f.favoritesEmpty)).toBeInTheDocument();
    await openTab(f.tabs.estudos);
    expect(await screen.findByText(t.savedEmpty)).toBeInTheDocument();
    unmount();

    api.getMyRecords.mockRejectedValue(new Error("boom"));
    api.listStudies.mockRejectedValue(new Error("boom"));
    api.listCatalogReleases.mockRejectedValue(new Error("boom"));
    render(<HomeFeed />, { wrapper });
    await openTab(f.tabs.recentes);
    expect(await screen.findByText(t.recentError)).toBeInTheDocument();
    expect(screen.queryByText(t.recentEmpty)).not.toBeInTheDocument();
    await openTab(f.tabs.estudos);
    expect(await screen.findByText(t.savedError)).toBeInTheDocument();
    await openTab(f.tabs.novidades);
    expect(await screen.findByText(f.newsError)).toBeInTheDocument();
  });

  it("Estudos reabre o estudo e conta limites e critérios no número certo", async () => {
    api.listStudies.mockResolvedValue([study]);
    render(<HomeFeed />, { wrapper });
    await openTab(f.tabs.estudos);
    expect(await row(/Painel de fuselagem/)).toHaveAttribute("href", "/app/selecao?estudo=7");
    expect(screen.getByText(/1 limite, 2 critérios/)).toBeInTheDocument();
  });

  it("Novidades mostra as versões importadas, a mais nova primeiro, sem a demonstração", async () => {
    api.listCatalogReleases.mockResolvedValue([
      release,
      { ...release, slug: "b", release: "2026.2", imported_at: "2026-11-01T12:00:00Z", material_count: 12 },
      { ...release, slug: "demo", release: "demo", is_demo: true, imported_at: "2026-11-09T12:00:00Z" },
    ]);
    render(<HomeFeed />, { wrapper });
    await openTab(f.tabs.novidades);
    const list = await screen.findByRole("list", { name: f.tabs.novidades });
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveTextContent("Catálogo oficial, versão 2026.2");
    expect(links[0]).toHaveTextContent("12 materiais");
    expect(links[0]).toHaveAttribute("href", "/app/catalogo/releases");
  });
});

describe("Início: a caixa com dois modos (D-310)", () => {
  it("guarda o que foi escrito ao ir para Buscar e voltar", async () => {
    const user = userEvent.setup();
    render(<HomeBox />, { wrapper });
    await user.type(screen.getByRole("textbox", { name: t.composer.label }), "roupa de esqui");
    await user.click(screen.getByRole("button", { name: t.modes.search }));
    expect(screen.queryByRole("textbox", { name: t.composer.label })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t.modes.ask }));
    expect(screen.getByRole("textbox", { name: t.composer.label })).toHaveValue("roupa de esqui");
  });

  it("busca enquanto se digita, e Enter leva ao catálogo com o texto", async () => {
    const user = userEvent.setup();
    api.quickSearch.mockResolvedValue({
      items: [
        { kind: "material", id: 3, name: "Aço 1020", class_name: "Metais", slug: null },
        { kind: "process", id: 9, name: "Fundição", class_name: null, slug: "fundicao" },
      ],
    });
    const { container } = render(<HomeBox />, { wrapper });
    await user.click(screen.getByRole("button", { name: t.modes.search }));
    await user.type(screen.getByRole("searchbox", { name: t.search.label }), "aço c&a");
    expect(await row(/Aço 1020/)).toHaveAttribute("href", "/app/materiais/3");
    expect(await row(/Fundição/)).toHaveAttribute("href", "/app/processos/fundicao");
    expect(screen.getByText(ptBR.palette.results(2))).toBeInTheDocument();
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toHaveLength(0);

    await user.keyboard("{Enter}");
    expect(push).toHaveBeenCalledWith("/app/catalogo?busca=a%C3%A7o%20c%26a");
  });

  it("diz que a busca falhou em vez de dizer que não achou", async () => {
    const user = userEvent.setup();
    api.quickSearch.mockRejectedValue(new Error("boom"));
    render(<HomeBox />, { wrapper });
    await user.click(screen.getByRole("button", { name: t.modes.search }));
    await user.type(screen.getByRole("searchbox", { name: t.search.label }), "aço");
    await waitFor(() => expect(screen.getByText(t.search.error)).toBeInTheDocument());
    expect(screen.queryByText(ptBR.palette.results(0))).not.toBeInTheDocument();
  });
});
