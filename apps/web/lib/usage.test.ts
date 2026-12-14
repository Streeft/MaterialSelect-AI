import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushUsage, resetUsageQueue, routePattern, trackUsage, usageName } from "./usage";

/** jsdom's Blob has no `text()`; FileReader reads it. */
function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
  });
}

describe("routePattern (D-279)", () => {
  it("replaces ids, drops the query and keeps the screen", () => {
    expect(routePattern("/app/selecao/laudo?estudo=42")).toBe("/app/selecao/laudo");
    expect(routePattern("/app/materiais/123")).toBe("/app/materiais/[id]");
    expect(routePattern("/app/cadernos/3f2b9c1e-8a77-4d2b-9f00-1a2b3c4d5e6f")).toBe(
      "/app/cadernos/[id]",
    );
    expect(routePattern("/")).toBe("/");
    expect(routePattern("/app/estúdio")).toBe("/app/est-dio");
    expect(routePattern("/a".repeat(80)).length).toBeLessThanOrEqual(64);
  });
});

describe("usageName (D-279)", () => {
  it("is a short ascii slug, never empty", () => {
    expect(usageName("Densidade (kg/m³)")).toBe("densidade-kg-m3");
    expect(usageName("Módulo de Young")).toBe("modulo-de-young");
    expect(usageName(undefined)).toBe("sem-rotulo");
    expect(usageName("—")).toBe("sem-rotulo");
    expect(usageName("x".repeat(100))).toHaveLength(48);
  });
});

describe("trackUsage / flushUsage (D-279)", () => {
  const beacon = vi.fn((_url: string, _data?: BodyInit | null) => true);

  beforeEach(() => {
    resetUsageQueue();
    beacon.mockClear();
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
    window.history.pushState({}, "", "/app/mapas/7?x=1");
  });

  afterEach(() => {
    // @ts-expect-error -- removing the stub put on above
    delete navigator.sendBeacon;
  });

  it("queues and sends one text/plain batch with the screen, never the query", async () => {
    trackUsage("info_open", "densidade");
    trackUsage("vital", "LCP", 1234.5);
    expect(beacon).not.toHaveBeenCalled();
    flushUsage();
    expect(beacon).toHaveBeenCalledTimes(1);
    const [url, blob] = beacon.mock.calls[0]!;
    expect(url).toMatch(/\/api\/usage\/events$/);
    expect((blob as Blob).type).toBe("text/plain");
    const body = JSON.parse(await readBlob(blob as Blob));
    expect(body).toEqual({
      events: [
        { kind: "info_open", route: "/app/mapas/[id]", name: "densidade" },
        { kind: "vital", route: "/app/mapas/[id]", name: "LCP", value: 1234.5 },
      ],
    });
  });

  it("sends by itself at ten events and clamps the value", async () => {
    for (let i = 0; i < 9; i += 1) trackUsage("vital", "CLS", -1);
    expect(beacon).not.toHaveBeenCalled();
    trackUsage("vital", "LCP", 9e9);
    expect(beacon).toHaveBeenCalledTimes(1);
    const body = JSON.parse(await readBlob(beacon.mock.calls[0]![1] as Blob));
    expect(body.events).toHaveLength(10);
    expect(body.events[0].value).toBe(0);
    expect(body.events[9].value).toBe(600000);
  });

  it("flushes when the page is hidden", () => {
    trackUsage("answer", "selecao", 1);
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(beacon).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });

  it("does nothing without sendBeacon", () => {
    // @ts-expect-error -- no beacon in this browser
    delete navigator.sendBeacon;
    trackUsage("info_open", "x");
    flushUsage();
    expect(beacon).not.toHaveBeenCalled();
  });
});
