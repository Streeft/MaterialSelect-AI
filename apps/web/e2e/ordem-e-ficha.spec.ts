import { expect, test } from "./session";

/**
 * D-299: the order of the two lists that have no header to click, and the sheet's rows saved with
 * their own source — over the real API, so the row that comes back is the one the server stored.
 */
const API = "http://127.0.0.1:8811";
const OUT = process.env.E2E_SHOTS;

test("Meus registros e Cadernos: a ordem fica no endereço e muda a lista", async ({ page }) => {
  const mark = `Ordem ${Date.now()}`;
  const [klass] = (await (await page.request.get(`${API}/api/classes`)).json()) as { id: number }[];
  const materials: number[] = [];
  const notebooks: number[] = [];
  try {
    for (const name of ["Aço", "Zinco"]) {
      const made = await page.request.post(`${API}/api/materials`, {
        data: { name: `${mark} ${name}`, class_id: klass!.id, is_own_record: true },
      });
      expect(made.status(), await made.text()).toBe(201);
      materials.push(((await made.json()) as { id: number }).id);
      const book = await page.request.post(`${API}/api/notebooks`, { data: { title: `${mark} ${name}` } });
      expect(book.ok(), await book.text()).toBe(true);
      notebooks.push(((await book.json()) as { id: number }).id);
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    const names = page.locator("main").getByText(new RegExp(`^${mark} (Zinco|Aço)$`));

    await page.goto(`/app/meus-registros?visao=proprios&q=${encodeURIComponent(mark)}`);
    // The newest first, which is what the button says.
    await expect(names).toHaveText([`${mark} Zinco`, `${mark} Aço`]);
    await page.getByRole("button", { name: "Ordenar por: Mais recentes" }).click();
    await page.getByRole("menuitemradio", { name: "Nome" }).click();
    await expect(page).toHaveURL(/ordem=nome/);
    await expect(names).toHaveText([`${mark} Aço`, `${mark} Zinco`]);

    await page.goto("/app/cadernos?ordem=titulo");
    await expect(page.getByRole("button", { name: "Ordenar por: Título" })).toBeVisible();
    await expect(names).toHaveText([`${mark} Aço`, `${mark} Zinco`]);
    if (OUT) await page.screenshot({ path: `${OUT}/cadernos-ordem.png` });
  } finally {
    for (const id of materials) await page.request.delete(`${API}/api/materials/${id}`);
    for (const id of notebooks) await page.request.delete(`${API}/api/notebooks/${id}`);
  }
});

test("ficha: uma designação salva sozinha guarda a fonte dita", async ({ page }) => {
  const [klass] = (await (await page.request.get(`${API}/api/classes`)).json()) as { id: number }[];
  const made = await page.request.post(`${API}/api/materials`, {
    data: { name: `Ficha ${Date.now()}`, class_id: klass!.id, is_own_record: true },
  });
  const { id } = (await made.json()) as { id: number };
  try {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/app/materiais/${id}`);
    await page.getByRole("button", { name: "Editar designações" }).click();
    await page.getByRole("button", { name: "Adicionar designação" }).click();
    await page.getByLabel("Código").fill("X00000");
    await page.getByLabel("Rótulo da nova fonte").fill("Fonte fictícia do teste");
    await page.getByRole("button", { name: "Salvar linha 1" }).scrollIntoViewIfNeeded();
    if (OUT) await page.screenshot({ path: `${OUT}/ficha-designacao.png` });
    await page.getByRole("button", { name: "Salvar linha 1" }).click();
    await expect(page.getByText("Linha 1 salva.")).toBeVisible();
    const sheet = await (await page.request.get(`${API}/api/materials/${id}`)).json();
    expect(sheet.designations).toHaveLength(1);
    expect(sheet.designations[0].code).toBe("X00000");
    expect(JSON.stringify(sheet.designations[0])).toContain("Fonte fictícia do teste");

    // The curve form asks for the same source, and for what the axis measures.
    await page.getByRole("heading", { name: "Curvas" }).click();
    await page.getByRole("button", { name: "Nova curva" }).click();
    await page.getByRole("combobox", { name: /Fonte/ }).last().scrollIntoViewIfNeeded();
    if (OUT) await page.screenshot({ path: `${OUT}/ficha-curva.png` });
  } finally {
    await page.request.delete(`${API}/api/materials/${id}`);
  }
});

test("vitrine: o progresso ondulado tem o valor e aparece", async ({ page }) => {
  await page.goto("/app/estilo");
  const bar = page.getByRole("progressbar", { name: "norma.pdf" });
  await expect(bar).toHaveAttribute("aria-valuenow", "60");
  await bar.scrollIntoViewIfNeeded();
  if (OUT) await page.screenshot({ path: `${OUT}/ondulado.png` });
});
