import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToolLevelTag } from "@/components/layout/ToolLevelTag";
import { DEPTH_MEMORY_KEY } from "@/lib/depth";
import { ptBR } from "@/lib/i18n";
import { writeLocalString } from "@/lib/localStore";

const getDepthProfiles = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ getDepthProfiles }));

const t = ptBR.depth;

function show() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <a href="/app/eco">
        Eco <ToolLevelTag href="/app/eco" />
      </a>
      <a href="/app/baterias">
        Baterias <ToolLevelTag href="/app/baterias" />
      </a>
      <a href="/app/mapas">
        Mapas <ToolLevelTag href="/app/mapas" />
      </a>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  getDepthProfiles.mockReset();
  getDepthProfiles.mockResolvedValue({ tool_min_level: { "/app/eco": 2, "/app/baterias": 3 } });
  writeLocalString(DEPTH_MEMORY_KEY, "");
});

describe("ToolLevelTag (D-312)", () => {
  it("marks only the tools above the chosen level, and every tool still opens", async () => {
    writeLocalString(DEPTH_MEMORY_KEY, "2");
    show();
    expect(await screen.findByText(t.toolTag(3))).toBeInTheDocument();
    expect(screen.queryByText(t.toolTag(2))).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });

  it("says nothing, and asks the server nothing, for who never chose a level", async () => {
    show();
    await waitFor(() => expect(screen.getAllByRole("link")).toHaveLength(3));
    expect(getDepthProfiles).not.toHaveBeenCalled();
    expect(screen.queryByText(/Nível/)).toBeNull();
  });
});
