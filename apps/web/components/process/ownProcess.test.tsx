import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ptBR } from "@/lib/i18n";
import { processoText as t } from "@/lib/i18n-processo";
import type { ProcessAttribute, ProcessClass, ProcessDetail } from "@/lib/types";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, back: vi.fn() }) }));
const api = vi.hoisted(() => ({
  createProcess: vi.fn(),
  updateProcess: vi.fn(),
  duplicateProcess: vi.fn(),
  deleteProcess: vi.fn(),
  listMaterials: vi.fn(),
}));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  ...api,
}));

const { ProcessForm, familyOptions } = await import("./ProcessForm");
const { ProcessActions } = await import("./ProcessActions");

const classes = [
  { id: 1, name: "Conformação", slug: "conformacao", parent_id: null },
  { id: 2, name: "Forjamento", slug: "forjamento", parent_id: 1 },
] as ProcessClass[];
const attributes = [
  {
    id: 1,
    name: "Faixa de massa",
    slug: "faixa-massa",
    kind: "ENVELOPE",
    canonical_unit: "kg",
    accepted_units: ["kg", "g"],
    allowed_labels: [],
  },
] as unknown as ProcessAttribute[];
const own = {
  id: 9,
  name: "Prensa",
  slug: "prensa-p1",
  class_id: 2,
  class_name: "Forjamento",
  class_slug: "forjamento",
  description: null,
  is_demo: false,
  is_own_record: true,
  material_count: 1,
  attributes: [],
  materials: [{ id: 3, name: "Aço 1020" }],
} as ProcessDetail;

function mount(node: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

beforeEach(() => {
  vi.clearAllMocks();
  api.listMaterials.mockResolvedValue([]);
});

describe("formulário do processo próprio (D-320)", () => {
  it("names each family by its path", () => {
    expect(familyOptions(classes).map((f) => f.label)).toEqual([
      "Conformação",
      "Conformação › Forjamento",
    ]);
  });

  it("does not send while something is wrong, and says where", async () => {
    mount(<ProcessForm classes={classes} attributes={attributes} />);
    await userEvent.type(screen.getByLabelText(t.min), "abc");
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    expect(await screen.findByText(t.hasErrors)).toBeInTheDocument();
    expect(screen.getByText(t.notANumber)).toBeInTheDocument();
    expect(api.createProcess).not.toHaveBeenCalled();
  });

  it("creates and opens the new sheet", async () => {
    api.createProcess.mockResolvedValue(own);
    mount(<ProcessForm classes={classes} attributes={attributes} />);
    await userEvent.type(screen.getByRole("textbox", { name: new RegExp(`^${t.name}`) }), "Prensa");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: new RegExp(`^${t.family}`) }),
      "2",
    );
    await userEvent.type(screen.getByLabelText(t.min), "1");
    await userEvent.type(screen.getByLabelText(t.max), "5");
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/processos/prensa-p1"));
    const [payload] = api.createProcess.mock.calls[0] as [{ values: object[] }];
    expect(payload).toMatchObject({ name: "Prensa", class_id: 2, material_ids: [] });
    expect(payload.values[0]).toMatchObject({ value_min: 1, value_max: 5, unit: "kg" });
  });

  it("editing keeps the linked materials unless one is taken off", async () => {
    api.updateProcess.mockResolvedValue(own);
    mount(<ProcessForm classes={classes} attributes={attributes} initial={own} />);
    await userEvent.click(screen.getByRole("button", { name: ptBR.actions.save }));
    await waitFor(() => expect(api.updateProcess).toHaveBeenCalled());
    expect(api.updateProcess.mock.calls[0]).toMatchObject(["prensa-p1", { material_ids: [3] }]);
  });
});

describe("ações da ficha do processo (D-320)", () => {
  it("a catalogue process can only be duplicated", async () => {
    api.duplicateProcess.mockResolvedValue(own);
    mount(<ProcessActions process={{ ...own, slug: "forjamento", is_own_record: false }} />);
    expect(screen.queryByRole("link", { name: t.edit })).toBeNull();
    expect(screen.queryByRole("button", { name: t.remove })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: t.duplicate }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/processos/prensa-p1"));
    expect(api.duplicateProcess).toHaveBeenCalledWith("forjamento");
  });

  it("an own one is withdrawn only after confirming", async () => {
    api.deleteProcess.mockResolvedValue(undefined);
    mount(<ProcessActions process={own} />);
    await userEvent.click(screen.getByRole("button", { name: t.remove }));
    expect(api.deleteProcess).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: t.remove }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/processos"));
    expect(api.deleteProcess).toHaveBeenCalledWith("prensa-p1");
  });

  it("says why when the copy fails, and stays", async () => {
    api.duplicateProcess.mockRejectedValue(new Error("x"));
    mount(<ProcessActions process={own} />);
    await userEvent.click(screen.getByRole("button", { name: t.duplicate }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
