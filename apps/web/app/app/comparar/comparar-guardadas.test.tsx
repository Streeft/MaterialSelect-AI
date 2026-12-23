import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { savedCompareText as t } from "@/lib/i18n-saved-compare";
import { describeViolations, findA11yViolations } from "@/lib/testing/axe";
import type { ComparisonRequest, SavedView, SavedViewIn } from "@/lib/types";

vi.mock("react-plotly.js", () => ({ default: () => null }));

const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/app/comparar",
}));

const requests: ComparisonRequest[] = [];
const store = vi.hoisted(() => ({ views: [] as SavedView[] }));

function kept(id: number, name: string, address: string): SavedView {
  return {
    id,
    scope: "comparador",
    name,
    kind: "table",
    config: { address },
    position: id,
    created_at: "2026-12-23T10:00:00Z",
    updated_at: "2026-12-23T10:00:00Z",
  };
}

vi.mock("@/lib/api", () => {
  const property = (slug: string, name: string) => ({
    slug,
    name,
    canonical_unit: "Pa",
    better_direction: "HIGHER",
    value_count: 2,
  });
  return {
    ApiError: class ApiError extends Error {},
    evaluateIndex: vi.fn(),
    getComparison: (request: ComparisonRequest) => {
      requests.push(request);
      return new Promise(() => {});
    },
    getMyRecords: () => Promise.resolve({ favorites: [], recents: [], own_records: [] }),
    getLatestSelectionRun: () => Promise.resolve(null),
    listPerformanceIndices: () => Promise.resolve([]),
    listMaterials: () =>
      Promise.resolve([
        { id: 1, name: "Aço", class_name: "Metais", class_slug: "metais" },
        { id: 2, name: "Alumínio", class_name: "Metais", class_slug: "metais" },
      ]),
    listProperties: () =>
      Promise.resolve([property("modulo_young", "Módulo de Young"), property("dureza", "Dureza")]),
    listSavedViews: () => Promise.resolve([...store.views]),
    createSavedView: (payload: SavedViewIn) => {
      const view = kept(store.views.length + 10, payload.name, payload.config?.address ?? "");
      store.views.push(view);
      return Promise.resolve(view);
    },
    updateSavedView: (id: number, patch: Partial<SavedView>) => {
      store.views = store.views.map((view) => (view.id === id ? { ...view, ...patch } : view));
      return Promise.resolve(store.views.find((view) => view.id === id));
    },
    deleteSavedView: (id: number) => {
      store.views = store.views.filter((view) => view.id !== id);
      return Promise.resolve();
    },
  };
});

import ComparePage from "./page";

function open(query: string) {
  nav.query = query;
  window.history.replaceState(null, "", `/app/comparar${query ? `?${query}` : ""}`);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ComparePage />
    </QueryClientProvider>,
  );
}
const strip = () => screen.findByRole("region", { name: t.title });

beforeEach(() => {
  requests.length = 0;
  store.views = [];
});

describe("comparações guardadas (D-303)", () => {
  it("shows nothing when there is nothing kept and nothing to keep", async () => {
    open("");
    await waitFor(() => expect(screen.queryByRole("region", { name: t.title })).toBeNull());
  });

  it("keeps the comparison on screen by name, as its link", async () => {
    open("materiais=1,2&propriedades=dureza&visao=radar");
    const region = await strip();
    await userEvent.click(await within(region).findByRole("button", { name: t.save }));
    await userEvent.type(screen.getByRole("textbox", { name: t.name }), "Aço x alumínio");
    await userEvent.click(screen.getByRole("button", { name: t.confirm }));

    const tab = await within(region).findByRole("button", { name: "Aço x alumínio" });
    expect(tab).toHaveAttribute("aria-pressed", "true");
    const address = new URLSearchParams(store.views[0]?.config.address ?? "");
    expect(address.get("materiais")).toBe("1,2");
    expect(address.get("propriedades")).toBe("dureza");
    expect(address.get("visao")).toBe("radar");
    // What is on screen is already kept: nothing left to save.
    expect(within(region).queryByRole("button", { name: t.save })).toBeNull();
  });

  it("opens a kept comparison whole, and the address follows", async () => {
    store.views = [kept(5, "Só o aço", "materiais=1&propriedades=dureza&normalizacao=vector")];
    const { container } = open("materiais=2&propriedades=modulo_young&limiar=10");
    const region = await strip();
    await userEvent.click(await within(region).findByRole("button", { name: "Só o aço" }));

    await waitFor(() =>
      expect(requests.at(-1)).toMatchObject({
        material_ids: [1],
        property_slugs: ["dureza"],
        normalization: "vector",
        highlight_threshold_pct: null,
      }),
    );
    await waitFor(() => expect(window.location.search).toContain("materiais=1"));
    expect(window.location.search).not.toContain("limiar");
    const violations = await findA11yViolations(container);
    expect(violations, describeViolations(violations)).toEqual([]);
  });

  it("offers to update the kept one after a change", async () => {
    store.views = [kept(5, "Metais", "materiais=1%2C2&propriedades=dureza")];
    open("materiais=1,2&propriedades=dureza");
    const region = await strip();
    await userEvent.click(await within(region).findByRole("button", { name: "Metais" }));
    await userEvent.click(await screen.findByRole("button", { name: /Remover.*Alumínio/ }));

    await userEvent.click(await screen.findByRole("button", { name: t.update("Metais") }));
    await waitFor(() =>
      expect(new URLSearchParams(store.views[0]?.config.address ?? "").get("materiais")).toBe("1"),
    );
  });

  it("deletes the kept one and leaves the comparison on screen", async () => {
    store.views = [kept(5, "Metais", "materiais=1%2C2&propriedades=dureza")];
    open("materiais=1,2&propriedades=dureza");
    const region = await strip();
    await userEvent.click(await within(region).findByRole("button", { name: t.actions("Metais") }));
    await userEvent.click(await screen.findByRole("menuitem", { name: t.remove }));
    await waitFor(() => expect(store.views).toEqual([]));
    expect(window.location.search).toContain("materiais=1");
  });
});
