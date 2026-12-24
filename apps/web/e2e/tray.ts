import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Presses a "Levar … para a bandeja" and waits for the server to keep it. The count on screen is
 * optimistic (D-280): it changes at the touch, before the save. A test that leaves or reloads the
 * page on the count alone can read the tray before the item is in it.
 */
export async function carryToTray(page: Page, button: Locator): Promise<void> {
  const saved = page.waitForResponse(
    (response) => response.url().endsWith("/api/tray/items") && response.request().method() === "PUT",
  );
  await button.click();
  expect((await saved).ok()).toBeTruthy();
}
