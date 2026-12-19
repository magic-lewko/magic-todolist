import { expect, test, type Page } from "@playwright/test";
import { openSection, openSettings, proof } from "./helpers.ts";

/** A time of today on this computer; the browser uses the same time zone. */
function todayAt(hours: number, minutes: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
}

async function switchMode(page: Page, name: "Tylko ja" | "We dwoje"): Promise<void> {
  await openSettings(page);
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  const mode = settings.getByRole("group", { name: "Kto korzysta z aplikacji" });
  await mode.getByRole("button", { name }).click();
  await expect(mode.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
  await settings.getByRole("button", { name: "Zamknij" }).click();
  await expect(settings).toBeHidden();
}

const mine = (page: Page) => page.getByRole("button", { name: /Zmień status$/ });
const others = (page: Page) => page.locator(".say.other");

test("AC11 Tylko ja na Dziś i w Zakupach: bez drugiej osoby, dane zostają", async ({ page }) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  await expect(others(page)).toHaveCount(2);
  await switchMode(page, "Tylko ja");

  await expect(others(page)).toHaveCount(0);
  await expect(mine(page)).toHaveText("Praca do 16:30, o 18:00 siłownia.");
  const dueToday = page.getByRole("list", { name: "Do zrobienia" });
  await expect(dueToday.getByRole("listitem")).toHaveCount(3);
  await expect(dueToday.locator(".ck:not(.mine)")).toHaveCount(0);
  await proof(page, "AC11-dzis-tylko-ja");

  await page.clock.fastForward("03:45:00");
  await expect(mine(page)).toHaveText("Siłownia do 19:15, o 19:30 kolacja u rodziców.");
  await expect(others(page)).toHaveCount(0);

  await openSection(page, "Zakupy");
  await expect(page).toHaveURL(/#\/zakupy$/);
  await expect(page.getByRole("main").getByRole("img", { name: /^Dodane przez/ })).toHaveCount(0);
  await proof(page, "AC11-zakupy-tylko-ja");

  await openSection(page, "Dziś");
  await switchMode(page, "We dwoje");
  await expect(others(page)).toHaveText([
    "Kuba: wolne do 19:30.",
    "Wieczorem razem: kolacja u rodziców, 19:30.",
  ]);
  await expect(mine(page)).toHaveText("Siłownia do 19:15.");
  await proof(page, "AC11-dzis-we-dwoje");
});
