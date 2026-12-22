import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, waitFor } from "@testing-library/react";
import { screen } from "shadow-dom-testing-library";
import { renderWithQuery as render } from "@/lib/testing/queryWrapper";
import { ptBR } from "@/lib/i18n";
import { AuthGate } from "./AuthGate";

/**
 * D-301: the failure screen keeps the menu, and the menu reads the session and
 * the subscription too. Mounted over a failed check, it asked again; the gate
 * went back to "Verificando sessão…", took the menu away, failed, and started
 * over — for ever, hundreds of requests a second. The other gate tests replace
 * the menu, so here it reads what the real one reads.
 */
vi.mock("next/navigation", () => ({
  usePathname: () => "/app/selecao",
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock("@/components/layout/BottomNav", () => ({ BottomNav: () => null }));
vi.mock("@/components/layout/AppSidebar", async () => {
  const { useCurrentUser } = await import("@/lib/auth");
  const { useCanEditCatalog } = await import("@/lib/billing");
  return {
    AppSidebar: () => {
      useCurrentUser();
      useCanEditCatalog();
      return <nav aria-label="menu">menu</nav>;
    },
  };
});

const getCurrentUser = vi.fn();
const getBillingStatus = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => ({
  ApiError: (await importOriginal<typeof import("@/lib/api")>()).ApiError,
  getCurrentUser: () => getCurrentUser(),
  getBillingStatus: () => getBillingStatus(),
}));

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 150)));

describe("AuthGate — uma checagem que falha não recomeça sozinha (D-301)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getBillingStatus.mockRejectedValue(new TypeError("Failed to fetch"));
  });

  it("sessão: mostra o erro, pergunta uma vez e só repete em 'Tentar de novo'", async () => {
    getCurrentUser.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<AuthGate>página</AuthGate>);
    await settle();
    expect(getCurrentUser).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(ptBR.auth.checkingSession)).not.toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "menu" })).toBeInTheDocument();

    fireEvent.click(screen.getByShadowRole("button", { name: ptBR.ui.retry }));
    await waitFor(() => expect(getCurrentUser).toHaveBeenCalledTimes(2));
    await settle();
    expect(getCurrentUser).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("navigation", { name: "menu" })).toBeInTheDocument();
  });

  it("assinatura: a mesma regra", async () => {
    getCurrentUser.mockResolvedValue({ id: 1, email: "a@example.com", name: "A", avatar_url: null, project_id: 1 });
    render(<AuthGate>página</AuthGate>);
    await settle();
    expect(getBillingStatus).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("navigation", { name: "menu" })).toBeInTheDocument();
  });
});
