import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
  listProperties: vi.fn(() => Promise.resolve([])),
  listClasses: vi.fn(() => Promise.resolve([])),
  listPerformanceIndices: vi.fn(() => Promise.resolve([])),
  listMapPresets: vi.fn(() => Promise.resolve([])),
}));
vi.mock("@/lib/api", () => api);

const { usePrefetchMapData } = await import("./prefetch");

function wrapperWith(client: QueryClient) {
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe("pré-carregar o mapa (D-280, C7)", () => {
  it("põe no cache, com as chaves da tela de Mapas, o que ela pede antes de desenhar", async () => {
    const client = new QueryClient();
    renderHook(() => usePrefetchMapData(true), { wrapper: wrapperWith(client) });
    await waitFor(() => expect(client.getQueryData(["map-presets"])).toEqual([]));
    for (const key of [["properties"], ["classes"], ["performance-indices"]]) {
      expect(client.getQueryData(key)).toEqual([]);
    }
  });

  it("desligado, ou sem cache, não pede nada", async () => {
    vi.clearAllMocks();
    renderHook(() => usePrefetchMapData(false), { wrapper: wrapperWith(new QueryClient()) });
    renderHook(() => usePrefetchMapData(true));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(api.listProperties).not.toHaveBeenCalled();
  });
});
