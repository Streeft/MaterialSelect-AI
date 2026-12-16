import { describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AnnouncerProvider } from "@/components/ui/Announcer";
import { ptBR } from "@/lib/i18n";
import type { MyRecords } from "@/lib/types";
import { renderWithQuery } from "@/lib/testing/queryWrapper";

const api = vi.hoisted(() => ({
  getMyRecords: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
}));
vi.mock("@/lib/api", () => api);

const { FavoriteButton } = await import("./FavoriteButton");
const t = ptBR.myRecords;
const empty: MyRecords = { favorites: [], recents: [], own_records: [] };
const starred = {
  ...empty,
  favorites: [{ universe: "material", at: "2026-12-15T00:00:00Z", material: { id: 7 }, process: null }],
} as unknown as MyRecords;

function renderStar() {
  return renderWithQuery(
    <AnnouncerProvider>
      <FavoriteButton universe="material" recordId={7} />
    </AnnouncerProvider>,
  );
}

describe("a estrela responde no toque (D-280, C4)", () => {
  it("acende na hora, antes do servidor responder, e fica acesa com a resposta", async () => {
    api.getMyRecords.mockResolvedValue(empty);
    let answer: (value: MyRecords) => void = () => {};
    api.addFavorite.mockReturnValue(new Promise<MyRecords>((resolve) => (answer = resolve)));
    const user = userEvent.setup();
    renderStar();
    await user.click(await screen.findByRole("button", { name: t.addFavorite }));
    const star = screen.getByRole("button", { name: t.removeFavorite });
    expect(star).toHaveAttribute("aria-pressed", "true");
    // A second click while the first is in flight changes nothing.
    await user.click(star);
    expect(api.addFavorite).toHaveBeenCalledTimes(1);
    expect(api.removeFavorite).not.toHaveBeenCalled();
    await act(async () => answer(starred));
    expect(screen.getByRole("button", { name: t.removeFavorite })).toHaveAttribute("aria-pressed", "true");
  });

  it("se o servidor recusa, a estrela volta e a tela diz", async () => {
    api.getMyRecords.mockResolvedValue(empty);
    api.addFavorite.mockRejectedValue(new Error("rede"));
    const user = userEvent.setup();
    renderStar();
    await user.click(await screen.findByRole("button", { name: t.addFavorite }));
    expect(await screen.findByText(t.favoriteError)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: t.addFavorite })).toHaveAttribute("aria-pressed", "false");
  });
});
