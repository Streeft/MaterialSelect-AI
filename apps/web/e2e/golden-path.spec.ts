import path from "node:path";
import type { Page } from "@playwright/test";
import { test, expect } from "./session";

/**
 * A4 (Fase 7): the one flow no unit or component test can reach on its own —
 * importar → selecionar → visualizar → exportar as a single continuous
 * session in a real browser, against the real backend and a real (throwaway)
 * database (see `playwright.config.ts`).
 *
 * The two fixture materials have a deliberately large rigidez-específica
 * (E/ρ) contrast — 200 vs 6.25 — so the ranking assertion below doesn't
 * depend on exact seed-data values, only on the two materials this test
 * itself imports.
 */

const FIXTURE_CSV = path.resolve(__dirname, "fixtures/materiais-e2e.csv");
const MATERIAL_RIGIDO = "Material E2E Rigido";
const MATERIAL_FLEXIVEL = "Material E2E Flexivel";
const STUDY_NAME = "Estudo E2E Rigidez";

async function rankOf(page: Page, materialName: string): Promise<number> {
  const row = page.getByRole("row").filter({ hasText: materialName });
  const rankText = await row.getByRole("cell").first().innerText();
  return Number(rankText.trim());
}

test("importar, selecionar, visualizar e exportar um estudo", async ({ page }) => {
  // --- Importar --------------------------------------------------------
  await page.goto("/app/importar");
  await expect(page.getByRole("heading", { name: "Importar materiais" })).toBeVisible();

  await page
    .getByLabel("Escolha um arquivo CSV ou XLSX (até 5 MB).")
    .setInputFiles(FIXTURE_CSV);

  // The upload auto-suggests every column (both headers carry a bracketed
  // unit the backend already recognises) except the class, which the fixture
  // has no column for — that one needs a default.
  await expect(page.getByRole("heading", { name: "Mapeie as colunas" })).toBeVisible();
  await page
    .getByLabel("Classe padrão (quando a coluna estiver vazia)")
    .selectOption({ label: "Metais" });

  await page.getByRole("button", { name: "Validar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Relatório de validação" })).toBeVisible();

  await page.getByRole("button", { name: /Importar linhas válidas/ }).click();
  const doneAlert = page.getByText("Importação concluída").locator("..");
  await expect(doneAlert).toContainText("2 materiais importados, 0 linhas ignoradas.");

  await page.getByRole("link", { name: "Ver no catálogo" }).click();
  // Same reasoning as the /mapas wait below: this is the first visit to
  // /catalogo in a fresh `next dev` process, which compiles the route on
  // demand — past the default 5s expect timeout on a shared CI runner.
  await page.waitForURL(/\/catalogo/, { timeout: 20_000 });
  // The responsive catalog (Task 6) renders `MaterialCards` and
  // `MaterialRows` at once and lets a `sm:` breakpoint decide which one is
  // visible on screen — Playwright's `getByText` doesn't account for CSS
  // visibility for a strict-mode match, so an unscoped locator resolves to
  // two elements for the same material name. Scope to the table, which is
  // what this desktop-width test run actually sees.
  const catalogTable = page.getByRole("table");
  await expect(catalogTable.getByText(MATERIAL_RIGIDO)).toBeVisible();
  await expect(catalogTable.getByText(MATERIAL_FLEXIVEL)).toBeVisible();

  // --- Selecionar --------------------------------------------------------
  await page.goto("/app/selecao");
  await expect(page.getByRole("heading", { name: "Seleção de materiais" })).toBeVisible();

  await page.getByLabel("Nome do estudo").fill(STUDY_NAME);

  // D-85: the action bar names the next step, and the step lives in the URL,
  // so the browser's Back button moves one step back instead of leaving.
  const actionBar = page.getByRole("group", { name: "Ações do passo" });
  const steps = page.getByRole("navigation", { name: "Etapas" });
  // D-88: Objetivo is step 2 and Limites step 3.
  await actionBar.getByRole("button", { name: "Próximo: Objetivo" }).click();
  await expect(page).toHaveURL(/etapa=objetivo/);

  // One block at a time: the index, then criteria and weights.
  await page.getByRole("radio", { name: "Rigidez específica" }).check();
  await page.getByRole("button", { name: "Continuar: critérios e pesos" }).click();
  await page.getByRole("button", { name: "Adicionar critério" }).click();
  // D-87: a single criterion carries the whole budget of 1.
  await expect(page.getByText("Total 1 de 1. Fechado.")).toBeVisible();

  await actionBar.getByRole("button", { name: "Próximo: Limites" }).click();
  await expect(page).toHaveURL(/etapa=restricoes/);
  await page.goBack();
  await expect(steps.getByRole("button", { name: /Objetivo/ })).toHaveAttribute(
    "aria-current",
    "step",
  );
  await page.goForward();
  await expect(steps.getByRole("button", { name: /Limites/ })).toHaveAttribute(
    "aria-current",
    "step",
  );

  await actionBar.getByRole("button", { name: "Ver resultados" }).click();
  // The result opens on the winner; the full ranking is one tab away.
  await expect(page.getByRole("heading", { name: /^Vencedor: / })).toBeVisible();
  await page.getByRole("tab", { name: /Ranking/ }).click();
  await expect(page.getByRole("heading", { name: "Ranking", exact: true })).toBeVisible();

  const rankRigido = await rankOf(page, MATERIAL_RIGIDO);
  const rankFlexivel = await rankOf(page, MATERIAL_FLEXIVEL);
  expect(rankRigido).toBeLessThan(rankFlexivel);

  // --- Save, then visualize on the map ------------------------------------
  await actionBar.getByRole("button", { name: "Salvar estudo" }).click();
  // Without `exact`, getByText substring-matches "Nenhum estudo salvo." too —
  // the empty-state text for the saved-studies list, visible on the same
  // page — so plain `getByText("Estudo salvo.")` is a strict-mode violation
  // whenever both happen to be in the DOM at once.
  await expect(page.getByText("Estudo salvo.", { exact: true })).toBeVisible();

  // First visit to /mapas in a fresh `next dev` process compiles that route
  // on demand — several seconds, well past a default expect timeout — before
  // the client-side transition completes.
  await page.getByRole("tab", { name: "Resumo" }).click();
  // D-278: the map is the first of the next steps; the study is saved, so the
  // report step is a link too.
  const nextSteps = page.getByRole("navigation", { name: "Próximos passos" });
  await expect(nextSteps.getByRole("link", { name: /Laudo/ })).toHaveAttribute("href", /\/app\/selecao\/laudo\?estudo=/);
  await nextSteps.getByRole("link", { name: /Ver no mapa/ }).click();
  await page.waitForURL(/\/mapas/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Mapas de propriedades" })).toBeVisible();
  await expect(page.locator(".js-plotly-plot .main-svg").first()).toBeVisible({
    timeout: 15_000,
  });

  // --- Exportar ------------------------------------------------------------
  // Fresh load: the saved study lives server-side, and this proves the
  // "Estudos salvos" list is populated from a clean page, not from wizard
  // state left over from the run above.
  await page.goto("/app/selecao");
  // Saved studies live in "Meus estudos", a panel beside the study (D-221).
  await page.getByRole("button", { name: /^Meus estudos \(/ }).click();
  const savedRow = page
    .getByRole("dialog", { name: "Estudos salvos" })
    .getByRole("listitem")
    .filter({ hasText: STUDY_NAME });
  await expect(savedRow).toBeVisible();

  // D-91: the four formats sit behind one "Exportar relatório" menu. The
  // list is portalled to <body>, so the item is found on the page.
  await savedRow.getByRole("button", { name: "Exportar relatório" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: "CSV", exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.csv$/i);

  // D-241: the laudo is a screen of its own — form, preview, issued versions.
  await savedRow.getByRole("link", { name: "Laudo de engenharia" }).click();
  await page.waitForURL(/\/app\/selecao\/laudo\?estudo=\d+/, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Laudo de engenharia", level: 1 })).toBeVisible();
  const [laudoPopup] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: "Pré-visualizar" }).click(),
  ]);
  await laudoPopup.waitForLoadState();
  expect(laudoPopup.url()).toContain("/laudo.html");
  await expect(laudoPopup.getByText("RASCUNHO — não emitido").first()).toBeVisible();
  await laudoPopup.close();
});
