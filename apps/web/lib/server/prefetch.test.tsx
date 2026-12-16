import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.hoisted(() => ({
  cookies: new Map<string, string>(),
  headers: new Map<string, string>(),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = request.cookies.get(name);
      return value === undefined ? undefined : { name, value };
    },
  }),
  headers: async () => ({
    get: (name: string) => request.headers.get(name) ?? null,
    has: (name: string) => request.headers.has(name),
  }),
}));

const { prefetchQueries, serverApiBase, serverGet } =
  await import("./prefetch");

function answer(status: number, body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

describe("onde o servidor encontra a API (D-282)", () => {
  it("prefere o alvo do proxy, depois a URL pública; nada absoluto, nada", () => {
    expect(
      serverApiBase({
        API_PROXY_TARGET: "https://api.fly.dev/",
        NEXT_PUBLIC_API_URL: "",
      }),
    ).toBe("https://api.fly.dev");
    expect(
      serverApiBase({ NEXT_PUBLIC_API_URL: "http://127.0.0.1:8011" }),
    ).toBe("http://127.0.0.1:8011");
    expect(serverApiBase({ NEXT_PUBLIC_API_URL: "" })).toBeNull();
    expect(serverApiBase({ NEXT_PUBLIC_API_URL: "/api" })).toBeNull();
  });
});

describe("serverGet (D-282)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("leva só o cookie de sessão e devolve a resposta", async () => {
    const fetchMock = vi.fn(() => answer(200, { ok: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      serverGet("/api/x", { base: "http://api", session: "abc" }),
    ).resolves.toEqual({ ok: 1 });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("http://api/api/x");
    expect(init.headers).toMatchObject({ Cookie: "msai_session=abc" });
  });

  it("sem sessão, sem endereço, recusa ou falha de rede: nada, e sem exceção", async () => {
    const fetchMock = vi.fn(() => answer(401, { detail: "x" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      serverGet("/api/x", { base: "http://api" }),
    ).resolves.toBeUndefined();
    await expect(
      serverGet("/api/x", { base: null, session: "abc" }),
    ).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(
      serverGet("/api/x", { base: "http://api", session: "abc" }),
    ).resolves.toBeUndefined();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("rede"))),
    );
    await expect(
      serverGet("/api/x", { base: "http://api", session: "abc" }),
    ).resolves.toBeUndefined();
  });
});

describe("prefetchQueries (D-282)", () => {
  beforeEach(() => {
    request.cookies.clear();
    request.headers.clear();
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api");
    vi.stubEnv("API_PROXY_TARGET", "");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const me = { key: ["me"], path: "/api/auth/me" };
  const billing = { key: ["billing-status"], path: "/api/billing/status" };

  it("põe as respostas no estado que o cliente hidrata, sob as chaves da tela", async () => {
    request.cookies.set("msai_session", "abc");
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        answer(200, url.endsWith("/me") ? { id: 1 } : { has_access: true }),
      ),
    );
    const state = await prefetchQueries([[me], [billing]]);
    expect(state?.queries.map((q) => [q.queryKey, q.state.data])).toEqual([
      [["me"], { id: 1 }],
      [["billing-status"], { has_access: true }],
    ]);
  });

  it("um grupo sem resposta para os seguintes: sem sessão confirmada, não pergunta a assinatura", async () => {
    request.cookies.set("msai_session", "abc");
    const fetchMock = vi.fn(() => answer(401, {}));
    vi.stubGlobal("fetch", fetchMock);
    await expect(prefetchQueries([[me], [billing]])).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sem cookie, ou numa navegação dentro do app, não busca nada", async () => {
    const fetchMock = vi.fn(() => answer(200, {}));
    vi.stubGlobal("fetch", fetchMock);
    await expect(prefetchQueries([[me]])).resolves.toBeNull();
    request.cookies.set("msai_session", "abc");
    request.headers.set("rsc", "1");
    await expect(prefetchQueries([[me]])).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
