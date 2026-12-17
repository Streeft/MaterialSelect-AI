import { test, expect } from "./session";
import { ROUTES } from "./rotas";

/**
 * D-282: the app's screens arrive with the shell (and the reading pages with their content)
 * drawn on the server. The browser's first render must draw the same thing, or React throws
 * the page away and draws it again. What only the browser knows (a place kept in
 * `localStorage`, the `#` of the address) is where that breaks, so the browser here already
 * holds some of it, and every screen is opened with a fresh document load.
 */
const API = `http://127.0.0.1:${process.env.E2E_API_PORT ?? "8811"}`;

test("toda tela abre sem erro de hidratação, com estado guardado no navegador", async ({ page }) => {
  test.setTimeout(600_000);
  await page.addInitScript(() => {
    // A bubble moved to the left edge, as a reader would have left it.
    window.localStorage.setItem("msai.agent.place", JSON.stringify({ side: "left", y: 0.42 }));
  });

  const list = (await (await page.request.get(`${API}/api/materials?limit=1`)).json()) as
    | { id: number }[]
    | { items: { id: number }[] };
  const first = Array.isArray(list) ? list[0] : list.items[0];
  const processes = (await (await page.request.get(`${API}/api/processes`)).json()) as { slug: string }[];

  const routes = [
    ...ROUTES.map(([, path]) => path),
    // The sheet with and without a `#`, apart: a `#` alone after the same page is not a new load.
    ...(first ? [`/app/materiais/${first.id}#curvas`] : []),
    ...(processes[0] ? [`/app/processos/${processes[0].slug}`] : []),
    ...(first ? [`/app/materiais/${first.id}`] : []),
    // D-283: the catalogue the server fills from the address, past the first page and sorted.
    "/app/catalogo?ordenar=nome&direcao=desc&pagina=2&visao=gallery",
  ];

  const broken: string[] = [];
  page.on("pageerror", (error) => {
    if (/hydrat/i.test(error.message)) broken.push(`${page.url()}: ${error.message.slice(0, 160)}`);
  });
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) {
      broken.push(`${page.url()}: ${message.text().slice(0, 160)}`);
    }
  });

  for (const route of routes) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
  }
  expect(broken, broken.join("\n")).toEqual([]);
});
