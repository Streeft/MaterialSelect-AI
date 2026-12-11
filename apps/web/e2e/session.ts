import { test as base, expect, type Page } from "@playwright/test";

/**
 * Every route but `/entrar` sits behind `AuthGate` now (A5), and the suite
 * has no Google OAuth client to run a real login with in CI. Instead,
 * `scripts/e2e_server.py`'s seed step writes one fixed session server-side
 * (see `_seed_e2e_session` in `app/db/seed.py`), keyed by this same token —
 * this fixture just hands the browser that cookie before the first
 * `page.goto`, so every spec starts already logged in without any bypass
 * route exposed by the API itself.
 */
export const E2E_SESSION_TOKEN = "e2e-fixed-session-token-nao-use-em-producao";

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addCookies([
      {
        name: "msai_session",
        value: E2E_SESSION_TOKEN,
        domain: "127.0.0.1",
        path: "/",
        httpOnly: true,
        secure: false,
        sameSite: "Lax",
      },
    ]);
    await use(context);
  },
});

export { expect };

/**
 * D-266: the E2E server runs with the conversation agent on, like production,
 * and then the Início's box hands its request to the bubble. `AGENT_ENABLED`
 * still defaults to `false` in the code, and with it off the Início answers on
 * its own page — a path specs keep covering by calling this before their first
 * `page.goto`. Only what the browser reads changes (`agent_enabled` in
 * `/api/ai/status`); the server is the same for every spec.
 */
export async function withAgentOff(page: Page): Promise<void> {
  await page.route("**/api/ai/status", async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as Record<string, unknown>;
    await route.fulfill({ response, json: { ...body, agent_enabled: false } });
  });
}
