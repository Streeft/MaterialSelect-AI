import { test, expect } from "./session";

const API = "http://127.0.0.1:8811";

/** D-304: from a project with a part to a frozen version whose code verifies without a session. */
test("laudo do projeto: emite, abre a versão congelada e confere o código", async ({ page, request }) => {
  const project = await page.request.post(`${API}/api/assemblies`, {
    data: { name: `Mesa E2E ${Date.now()}`, description: "Mesa de jantar para seis pessoas." },
  });
  expect(project.ok(), await project.text()).toBe(true);
  const { id } = (await project.json()) as { id: number };
  for (const data of [
    { name: "Tampo", material_id: 1, unit_mass: 10 },
    { name: "Perna", quantity: 4, material_id: 2, unit_mass: 1.5 },
    { name: "Prego", role: "fixacao" },
  ]) {
    const part = await page.request.post(`${API}/api/assemblies/${id}/parts`, { data });
    expect(part.ok(), await part.text()).toBe(true);
  }

  await page.goto(`/app/projetos/${id}`);
  await page.getByRole("link", { name: "Emitir laudo do projeto" }).first().click({ timeout: 45_000 });
  await expect(page.getByRole("heading", { name: "Laudo do projeto", level: 1 })).toBeVisible({
    timeout: 45_000,
  });
  await page.getByLabel(/^Nome/).fill("Ana Souza");
  await page.getByLabel(/^Título profissional/).fill("Engenheira mecânica");
  await page.getByLabel(/^CREA ou registro/).fill("CREA-SP 5069999999");
  await page.getByLabel(/^Cidade de emissão/).fill("São Carlos");
  await page.getByRole("button", { name: "Emitir", exact: true }).click();
  await page.getByRole("button", { name: "Emitir e congelar" }).click();
  await expect(page.getByText(/Versão 1 emitida/)).toBeVisible();

  const [frozen] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: "Abrir a versão 1 para imprimir" }).click(),
  ]);
  await frozen.waitForLoadState();
  await expect(frozen.getByText("Resultado do ensaio").first()).toBeVisible();
  const code = await frozen.locator(".code").first().textContent();
  const check = await request.get(`${API}/api/laudos/verificar/${code}`);
  expect(((await check.json()) as { subject_kind: string }).subject_kind).toBe("projeto");
});
