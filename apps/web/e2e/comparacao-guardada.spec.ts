import { test, expect } from "./session";

/** D-303: a comparison kept by name reopens whole, from a clean page. */
test("guarda uma comparação com nome e a reabre sem o link", async ({ page }) => {
  await page.goto("/app/comparar?materiais=1,2&visao=radar");
  const strip = page.getByRole("region", { name: "Comparações guardadas" });
  await strip.getByRole("button", { name: "Guardar comparação" }).click({ timeout: 45_000 });
  await page.getByRole("textbox", { name: "Nome" }).fill("Dois primeiros");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(strip.getByRole("button", { name: "Dois primeiros", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.goto("/app/comparar");
  await strip.getByRole("button", { name: "Dois primeiros", exact: true }).click({ timeout: 45_000 });
  await expect(page).toHaveURL(/materiais=1%2C2.*visao=radar/);
});
