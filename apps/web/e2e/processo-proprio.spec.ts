import { expect, test } from "./session";
import { processoText as t } from "../lib/i18n-processo";
import { ptBR } from "../lib/i18n";
import { describeFound, runAxe } from "./axe";

/** The dev server compiles each screen on its first visit, and late in the suite that is slow. */
const FIRST_VISIT = { timeout: 45_000 };

/** D-320: duplicate a catalogue process, edit the copy, find it among the own records, withdraw it. */
test("processo próprio, do duplicar ao excluir", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/app/processos/forjamento");
  await page.getByRole("button", { name: t.duplicate, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: /\(cópia\)/ })).toBeVisible(FIRST_VISIT);
  await expect(page.getByText(t.ownNotice)).toBeVisible();
  if (process.env.SHOT_DIR) await page.screenshot({ path: `${process.env.SHOT_DIR}/ficha.png` });

  await page.getByRole("link", { name: t.edit, exact: true }).click();
  const name = page.getByRole("textbox", { name: new RegExp(`^${t.name}`) }).first();
  await expect(name).toHaveValue(/\(cópia\)/, FIRST_VISIT);
  const found = await runAxe(page);
  expect(found, describeFound(found)).toEqual([]);
  if (process.env.SHOT_DIR)
    await page.screenshot({ path: `${process.env.SHOT_DIR}/form.png`, fullPage: true });
  await name.fill("Forja do laboratório");
  await page.getByRole("button", { name: ptBR.actions.save, exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Forja do laboratório" }),
  ).toBeVisible(FIRST_VISIT);

  await page.goto("/app/meus-registros?visao=proprios");
  const main = page.locator("#conteudo");
  await main.getByRole("link", { name: "Forja do laboratório" }).click();
  await page.getByRole("button", { name: t.remove, exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: t.remove, exact: true }).click();
  await expect(page).toHaveURL(/\/app\/processos$/, FIRST_VISIT);
  await expect(main.getByText("Forja do laboratório")).toHaveCount(0);
});
