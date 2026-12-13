import type { Page } from "@playwright/test";
import { test, expect } from "./session";

/**
 * D-266: the conversation bubble in a real browser, against the real backend
 * with the `mock` provider and `AGENT_ENABLED=true` (playwright.config.ts).
 *
 * This is CUJ 1 of `docs/designs/agente-de-conversa.md` end to end — the rules
 * answer a clear request without the model, the number keeps the origin "Você",
 * the demonstration seal shows, "Não é isso" asks the model with the same text,
 * and the part opens in Seleção already filled — plus what only a browser can
 * prove: the Início's box hands over to the bubble, an example question and a
 * ready-made adjustment answer, and the bubble rests at any height of a side
 * edge — dragged or moved with the keyboard — and stays there after a reload.
 *
 * CUJ 2 to 4 are not reachable with the `mock` provider: it always answers with
 * a plan (so nothing is "not understood") and never proposes a range of its own
 * (so nothing waits for confirmation), and exhausting the quota would starve
 * every other spec sharing this server. They are covered by `test_ai_agent.py`
 * and `components/agent/agent.test.tsx`.
 */

const CUJ1 =
  "preciso de um material leve e rígido para a viga de um quadro de bicicleta, módulo mínimo de 70 GPa";

function panelOf(page: Page) {
  return page.getByRole("dialog", { name: "Assistente" });
}

async function openBubble(page: Page, path: string) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(path);
  const bubble = page.getByRole("button", { name: "Abrir o assistente" });
  // The bubble draws only after `/ai/status` answered, in the browser.
  await expect(bubble).toBeVisible({ timeout: 45_000 });
  await bubble.click();
  const panel = panelOf(page);
  await expect(panel).toBeVisible();
  return panel;
}

async function send(page: Page, text: string) {
  const panel = panelOf(page);
  await panel.getByRole("textbox", { name: "Escreva o seu pedido" }).fill(text);
  await panel.getByRole("button", { name: "Enviar" }).click();
}

test("CUJ 1: as regras respondem, o limite é seu, «Não é isso» pergunta à IA e a parte abre na Seleção", async ({
  page,
}) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/ai/agent/turn")) asked.push(request.postData() ?? "");
  });
  const panel = await openBubble(page, "/app");
  await send(page, CUJ1);

  const log = panel.getByRole("log", { name: "Conversa com o assistente" });
  await expect(log.getByText("Pelas regras", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(log.getByText(/formulação: viga leve e rígida/)).toBeVisible();
  // D-265: the seeded catalogue is demonstration data, and the answer says so.
  await expect(log.getByText("Dado de demonstração").first()).toBeVisible();

  const part = log.getByRole("article", { name: "Componente principal" }).first();
  await expect(part).toBeVisible();
  // The 70 GPa is the person's own number, and says so.
  await expect(part.getByText("Módulo de Young ≥ 70 GPa").first()).toBeVisible();
  await expect(part.getByText("Você").first()).toBeVisible();
  expect(asked).toHaveLength(1);

  // "Não é isso" sends the same text to the model, skipping the rules.
  await log.getByRole("button", { name: "Não é isso" }).click();
  await expect(log.getByText("Pela IA", { exact: true })).toBeVisible({ timeout: 60_000 });
  expect(asked).toHaveLength(2);
  const second = JSON.parse(asked[1]!) as { text: string; force_model: boolean };
  expect(second.text).toBe(CUJ1);
  expect(second.force_model).toBe(true);

  // The rules' part opens in the wizard, already filled, and the panel closes.
  await part.getByRole("button", { name: /^Abrir na Seleção: / }).click();
  await expect(page).toHaveURL(/\/app\/selecao\?etapa=restricoes/, { timeout: 45_000 });
  await expect(page).not.toHaveURL(/rascunho=/);
  await expect(panelOf(page)).toBeHidden();
  await page.getByRole("navigation", { name: "Etapas" }).getByRole("button", { name: /Função/ }).click();
  await expect(page.getByLabel("Função do componente").first()).toHaveValue("Viga em flexão", {
    timeout: 30_000,
  });
});

test("CUJ 1 em Mapas: o mesmo pedido tem a mesma resposta em qualquer tela", async ({ page }) => {
  const panel = await openBubble(page, "/app/mapas");
  await send(page, CUJ1);
  const log = panel.getByRole("log", { name: "Conversa com o assistente" });
  await expect(log.getByText("Pelas regras", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(log.getByText(/formulação: viga leve e rígida/)).toBeVisible();
  await expect(
    log.getByRole("article", { name: "Componente principal" }).first().getByText("Módulo de Young ≥ 70 GPa").first(),
  ).toBeVisible();
});

test("a caixa do Início entrega o pedido à bolinha, e a conversa segue nela", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/app");
  const box = page.getByRole("textbox", { name: "Descreva o projeto ou a peça" });
  await expect(box).toBeVisible({ timeout: 45_000 });
  await box.fill(CUJ1);
  await box.press("Control+Enter");

  const panel = panelOf(page);
  await expect(panel).toBeVisible({ timeout: 30_000 });
  const log = panel.getByRole("log", { name: "Conversa com o assistente" });
  // The request is the person's turn in the conversation, and the answer follows it.
  await expect(log.getByText(CUJ1)).toBeVisible();
  await expect(log.getByText("Pelas regras", { exact: true })).toBeVisible({ timeout: 60_000 });
  // The Início's box is emptied: the conversation is now in the bubble.
  await expect(box).toHaveValue("");
});

test("uma pergunta de exemplo e um ajuste pronto respondem sem texto digitado", async ({ page }) => {
  const panel = await openBubble(page, "/app/catalogo");
  const examples = panel.getByRole("list", { name: "Perguntas de exemplo" });
  const example = examples.getByRole("button", { name: "Qual o melhor material para uma viga leve e rígida?" });
  await example.click();
  await expect(example).toHaveAttribute("aria-pressed", "true");
  await expect(panel.getByRole("textbox", { name: "Escreva o seu pedido" })).toHaveValue(
    "Qual o melhor material para uma viga leve e rígida?",
  );
  await panel.getByRole("button", { name: "Enviar" }).click();

  const log = panel.getByRole("log", { name: "Conversa com o assistente" });
  await expect(log.getByText("Pelas regras", { exact: true })).toBeVisible({ timeout: 60_000 });

  // A ready-made adjustment runs the same plan again, without the model.
  const adjustments = log.getByRole("list", { name: "Ajustes prontos" });
  await adjustments.getByRole("button", { name: "Só metais" }).click();
  // The server says what the adjustment did, and a second proposal follows the first.
  await expect(log.getByText("Só metais entram na seleção.").first()).toBeVisible({ timeout: 60_000 });
  await expect(log.getByRole("article", { name: "Componente principal" })).toHaveCount(2);

  // Escape closes the panel and the focus goes back to the bubble.
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page.getByRole("button", { name: "Abrir o assistente" })).toBeFocused();
});

test("a bolinha para em qualquer altura das bordas, e o lugar fica neste aparelho", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/app/catalogo");
  const bubble = page.getByRole("button", { name: "Abrir o assistente" });
  await expect(bubble).toBeVisible({ timeout: 45_000 });
  await expect(bubble).toHaveAttribute("data-side", "right");

  // Dragged to the middle of the right edge, it stays at that height.
  const start = await bubble.boundingBox();
  if (!start) throw new Error("bubble has no box");
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(1200, 420, { steps: 8 });
  await page.mouse.move(1240, 450, { steps: 4 });
  await page.mouse.up();
  await expect(bubble).toHaveAttribute("data-side", "right");
  await expect(panelOf(page)).toBeHidden();
  // The bubble glides to its place: wait until it rests inside the band, not
  // for the first frame that is past one end of it.
  await expect
    .poll(async () => {
      const box = await bubble.boundingBox();
      const centre = box ? Math.round(box.y + box.height / 2) : 0;
      return centre > 400 && centre < 500;
    })
    .toBe(true);

  // The keyboard: left switches the edge, up walks it.
  await bubble.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await expect(bubble).toHaveAttribute("data-side", "left");
  const place = await page.evaluate(() => window.localStorage.getItem("msai.agent.place"));
  const stored = JSON.parse(place ?? "null") as { side: string; y: number };
  expect(stored.side).toBe("left");
  expect(stored.y).toBeGreaterThan(0.2);
  expect(stored.y).toBeLessThan(0.7);

  await page.reload();
  const again = page.getByRole("button", { name: "Abrir o assistente" });
  await expect(again).toHaveAttribute("data-side", "left", { timeout: 45_000 });
  expect(await again.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--agent-y"))).toBe(
    String(stored.y),
  );
});
