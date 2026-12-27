import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
// See the note in components/layout/layout.test.tsx: MWC button roles live
// inside a shadow root, invisible to plain @testing-library/react queries.
import { screen } from "shadow-dom-testing-library";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Greeting } from "./Greeting";
import { ptBR } from "@/lib/i18n";
import type { CurrentUser } from "@/lib/types";

const getCurrentUser = vi.fn<() => Promise<CurrentUser>>();
vi.mock("@/lib/api", () => ({
  getCurrentUser: () => getCurrentUser(),
}));

function wrapper({ children }: { children: ReactNode }) {
  // No retries: a test that waits out three backoffs is a test nobody runs.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("Greeting (D-132)", () => {
  const user = (name: string): CurrentUser => ({
    id: 1,
    email: "a@example.com",
    name,
    avatar_url: null,
    project_id: 1,
  });

  it("greets by the first name only", async () => {
    getCurrentUser.mockResolvedValue(user("  Maria  de Souza "));
    render(<Greeting />, { wrapper });
    expect(await screen.findByText(ptBR.home.greeting("Maria"))).toBeInTheDocument();
  });

  it("draws nothing when the account has no name, instead of inventing one", async () => {
    getCurrentUser.mockResolvedValue(user("   "));
    const { container } = render(<Greeting />, { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(container).toBeEmptyDOMElement();
  });
});
