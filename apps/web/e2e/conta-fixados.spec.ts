import { E2E_SESSION_TOKEN, expect, test } from "./session";

/** D-322: what is pinned on one device is in the menu of the other, through the real server. */
test("uma página fixada num aparelho aparece no outro", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const device = async () => {
    const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
    await context.addCookies([
      { name: "msai_session", value: E2E_SESSION_TOKEN, domain: "127.0.0.1", path: "/" },
    ]);
    return context;
  };

  const laptop = await device();
  const first = await laptop.newPage();
  // Whatever an earlier run left on the account.
  await first.request.put(`http://127.0.0.1:${process.env.E2E_API_PORT ?? "8811"}/api/me/navigation`, {
    data: { pinned: [], recents: [], pinned_maps: [] },
  });
  await first.addInitScript(() => {
    if (window.localStorage.getItem("msai.nav.pinned")) return;
    window.localStorage.setItem(
      "msai.nav.pinned",
      JSON.stringify([{ href: "/app/processos", label: "Meu atalho de processos" }]),
    );
  });
  const sent = first.waitForResponse(
    (r) => r.url().endsWith("/api/me/navigation") && r.request().method() === "PUT",
  );
  await first.goto("/app/catalogo");
  expect((await sent).status()).toBe(200);
  await laptop.close();

  const phone = await device();
  const second = await phone.newPage();
  await second.goto("/app/catalogo");
  await expect(
    second.locator("#navegacao-lateral").getByRole("link", { name: "Meu atalho de processos" }),
  ).toBeVisible({ timeout: 45_000 });
  await phone.close();
});
