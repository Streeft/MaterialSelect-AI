import path from "node:path";
import { test, expect } from "./session";

/**
 * D-222: o erro por célula na validação da importação, o "Voltar" entre os passos,
 * e o Início com o guia de primeiros passos e os atalhos — num navegador de verdade.
 */

const CELL_CSV = path.resolve(__dirname, "fixtures/materiais-e2e-celula.csv");

test("importar: a célula com erro vem marcada e dá para voltar sem reenviar", async ({ page }) => {
  await page.goto("/app/importar");
  await page.locator('input[type="file"]').setInputFiles(CELL_CSV);
  await expect(page.getByRole("heading", { name: "Mapeie as colunas" })).toBeVisible({ timeout: 45_000 });

  await page.getByRole("button", { name: "Validar", exact: true }).click();
  const grid = page.getByRole("region", { name: "Células com problema" });
  await expect(grid).toBeVisible();
  const row = grid.getByRole("row").filter({ hasText: "Liga E2E Celula" });
  await expect(row.getByText("abc")).toBeVisible();
  await expect(row.getByText("Problema nesta célula")).toBeAttached();

  // Voltar ao mapeamento e ao arquivo: o arquivo continua lá, sem novo envio.
  await page.getByRole("button", { name: /Voltar ao mapeamento/ }).click();
  await page.getByRole("button", { name: /Voltar ao arquivo/ }).click();
  await expect(page.getByText(/Arquivo enviado: materiais-e2e-celula\.csv/)).toBeVisible();
  await page.getByRole("button", { name: "Continuar com este arquivo" }).click();
  await expect(page.getByRole("heading", { name: "Mapeie as colunas" })).toBeVisible();
});

test("início: guia de primeiros passos dispensável e atalhos de tarefa", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Primeiros passos" })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("link", { name: /Importar uma planilha/ })).toHaveAttribute("href", "/app/importar");

  await page.getByLabel("Descreva a função da peça").check({ force: true });
  await expect(page.getByText("1 de 3 passos feitos")).toBeVisible();

  await page.getByRole("button", { name: "Dispensar o guia" }).click();
  await expect(page.getByRole("heading", { name: "Primeiros passos" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("tab", { name: "Sugeridos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Primeiros passos" })).toHaveCount(0);
});

test("início: uma caixa com dois modos e uma lista com abas (D-310)", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("tab", { name: "Sugeridos" })).toBeVisible({ timeout: 45_000 });
  for (const name of ["Recentes", "Favoritos", "Estudos", "Novidades"]) {
    await page.getByRole("tab", { name }).click();
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
  }

  await page.getByRole("group", { name: "O que fazer na caixa" }).getByRole("button", { name: "Buscar" }).click();
  await page.getByRole("searchbox", { name: "Buscar no app" }).fill("aço");
  await expect(page.getByRole("list", { name: "Resultados da busca" }).getByRole("link").first()).toBeVisible();
  await page.getByRole("searchbox", { name: "Buscar no app" }).press("Enter");
  await expect(page).toHaveURL(/\/app\/catalogo\?busca=a%C3%A7o/);
});

test("menu: Novo abre de qualquer tela o que se pode criar (D-310)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/app/catalogo");
  await page.locator("#navegacao-lateral").getByRole("button", { name: "Novo" }).click();
  await page.getByRole("menuitem", { name: "Material próprio" }).click();
  await expect(page).toHaveURL(/\/app\/materiais\/novo/);
});
