import { expect, test, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

/** A time of today on this computer; the browser uses the same time zone. */
function todayAt(hours: number, minutes: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
}

async function switchMode(page: Page, name: "Tylko ja" | "We dwoje"): Promise<void> {
  await page.getByRole("button", { name: "Ustawienia" }).click();
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  const mode = settings.getByRole("group", { name: "Kto korzysta z aplikacji" });
  await mode.getByRole("button", { name }).click();
  await expect(mode.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
  await settings.getByRole("button", { name: "Zamknij" }).click();
  await expect(settings).toBeHidden();
}

const partnerCard = (page: Page) => page.getByRole("group", { name: "Status: Kuba" });
const subtitle = (page: Page) => page.locator(".screen-sub");
const tab = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Sekcje aplikacji" }).getByRole("link", { name });

test("AC11 Tylko ja na Dziś, w Obowiązkach i Zakupach: bez drugiej osoby, dane zostają", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  await expect(partnerCard(page)).toBeVisible();
  await switchMode(page, "Tylko ja");

  await expect(partnerCard(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Twój status: Praca. Zmień" })).toBeVisible();
  const plan = page.getByRole("img", { name: "Twój plan dnia, od 6 do 24" });
  await expect(plan.locator(".lane")).toHaveCount(1);
  await expect(plan.locator('[title="Praca zdalna 09:00-15:00"]')).toHaveCount(0);
  const dueToday = page.getByRole("list", { name: "Na dziś", exact: true });
  await expect(dueToday.getByRole("listitem")).toHaveCount(3);
  await expect(dueToday.getByRole("img")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Obowiązki na dziś" })).not.toContainText("kolej");
  await proof(page, "AC11-dzis-tylko-ja");

  await tab(page, "Obowiązki").click();
  await expect(subtitle(page)).toHaveText("W ciągu 2 dni: 5");
  const chores = page.getByRole("list", { name: "Obowiązki", exact: true });
  await expect(chores.getByRole("listitem")).toHaveCount(6);
  await expect(chores).not.toContainText("kolej");
  await expect(page.getByText("Po kliknięciu „Zrobione” termin liczy się od nowa.")).toBeVisible();
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await expect(sheet.getByLabel("Nazwa")).toBeVisible();
  await expect(sheet.getByRole("group", { name: "Czyja kolej" })).toHaveCount(0);
  await proof(page, "AC11-obowiazki-formularz-tylko-ja");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await proof(page, "AC11-obowiazki-tylko-ja");

  await tab(page, "Zakupy").click();
  await expect(subtitle(page)).toHaveText("7 rzeczy do kupienia");
  await expect(page.getByRole("main").getByRole("img", { name: /^Dodane przez/ })).toHaveCount(0);
  await proof(page, "AC11-zakupy-tylko-ja");

  await tab(page, "Dziś").click();
  await switchMode(page, "We dwoje");
  await expect(partnerCard(page)).toContainText("Praca zdalna");
  await expect(
    page.getByRole("img", { name: "Plan dnia obojga, od 6 do 24" }).locator(".lane"),
  ).toHaveCount(2);
  await proof(page, "AC11-dzis-we-dwoje");
});
