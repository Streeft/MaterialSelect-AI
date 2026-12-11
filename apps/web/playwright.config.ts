import path from "node:path";
import os from "node:os";
import { defineConfig, devices } from "@playwright/test";
import { E2E_SESSION_TOKEN } from "./e2e/session";

/**
 * End-to-end suite (Fase 7 / A4): the flows a component test cannot reach —
 * importar → selecionar → visualizar → exportar as one continuous session in
 * a real browser, against a real backend and a real (throwaway) database.
 *
 * This spins up its own API and web server rather than reusing a developer's
 * `npm run dev` / `uvicorn --reload`, on different ports and a different
 * `.next` build directory (`distDir` in `next.config.mjs`), so running the
 * suite never touches — and cannot corrupt — whatever is already running.
 */

const API_PORT = 8811;
const WEB_PORT = 3011;
const API_URL = `http://127.0.0.1:${API_PORT}`;
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;

const apiDir = path.resolve(__dirname, "../api");
// Local dev runs this against the project's own `.venv` (Windows layout); CI
// has no venv — `setup-python` puts the right interpreter on PATH directly —
// so the workflow overrides this with `E2E_API_PYTHON=python`.
const apiPython =
  process.env.E2E_API_PYTHON ?? path.join(apiDir, ".venv", "Scripts", "python.exe");
const e2eRoot = path.join(os.tmpdir(), "materialselect-e2e");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // One shared backend and one shared (rebuilt-per-run) database: tests run
  // in sequence within a file, and the suite has one spec file today. Worker
  // parallelism across files would mean two workers racing to reset the same
  // sqlite file — not worth building for a suite this size yet.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // The golden path walks four routes end to end against `next dev`, which
  // compiles each one on first visit — a heavy route like `/mapas` (the full
  // Plotly bundle) alone can take several seconds. The default 30s budget is
  // tuned for compiled apps, not this; a shared CI runner is slower still.
  timeout: 120_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // A machine whose Chromium was installed outside Playwright's own cache
        // (a container image, say) points here; CI leaves it unset.
        launchOptions: { executablePath: process.env.E2E_CHROMIUM_PATH || undefined },
      },
    },
  ],
  webServer: [
    {
      command: `"${apiPython}" scripts/e2e_server.py`,
      cwd: apiDir,
      url: `${API_URL}/api/health`,
      timeout: 90_000,
      reuseExistingServer: false,
      env: {
        DATABASE_URL: `sqlite:///${path.join(e2eRoot, "e2e.db")}`,
        UPLOAD_DIR: path.join(e2eRoot, "uploads"),
        CORS_ORIGINS: WEB_URL,
        AI_PROVIDER: "mock",
        E2E_API_PORT: String(API_PORT),
        // Login is Google-only (A5) and CI has no OAuth client to run a real
        // flow with — the seed step writes a fixed session under this token
        // instead (see `app/db/seed.py`), and `e2e/session.ts` injects it as
        // the `msai_session` cookie before each spec's first navigation.
        ENVIRONMENT: "development",
        E2E_SESSION_TOKEN,
        // D-223: the whole suite runs under one session and one IP, faster than
        // any person; the per-minute limit has its own pytest file.
        RATE_LIMIT_ENABLED: "false",
        // D-266: the conversation bubble is on in production, so it is on here
        // too — `e2e/agente.spec.ts` drives it, and the Início's box hands its
        // request to the bubble the same way the live site does.
        AGENT_ENABLED: "true",
        // D-97: outside sources, pinned so a developer's `apps/api/.env` cannot
        // change what `e2e/cadernos.spec.ts` asserts. Article and web search
        // stay off (the spec asserts their written reasons, and an E2E run
        // must never depend on the internet); the daily quota it reads is 30.
        NOTEBOOK_EXTERNAL_SOURCES: "true",
        NOTEBOOK_DAILY_FETCHES: "30",
        OPENALEX_API_KEY: "",
        WEB_SEARCH_PROVIDER: "",
      },
    },
    {
      // `--webpack` for the same reason `npm run dev` carries it: Next 16
      // defaults to Turbopack, and the Plotly alias in next.config.mjs has to
      // stay client-only (see the note there). This invokes `next` directly
      // rather than through the npm script, so the flag has to be repeated —
      // dropping it here would silently run the suite on a different bundler
      // than the one `npm run build` produces.
      command: `npx next dev --webpack -p ${WEB_PORT}`,
      cwd: __dirname,
      url: WEB_URL,
      timeout: 90_000,
      reuseExistingServer: false,
      env: {
        PLAYWRIGHT_E2E: "1",
        NEXT_PUBLIC_API_URL: API_URL,
      },
    },
  ],
});
