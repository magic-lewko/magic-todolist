import { expect, test } from "@playwright/test";
import { proof } from "./helpers.ts";
import { monthTitle } from "../src/lib/calendar.ts";
import { today } from "../src/lib/dates.ts";

const TABS = [
  { label: "Dziś", hash: "#/dzis", sub: "Dzień dobry" },
  { label: "Zadania", hash: "#/zadania", title: "Zadania", sub: "9 do zrobienia" },
  { label: "Zakupy", hash: "#/zakupy", title: "Zakupy", sub: "7 rzeczy do kupienia" },
  { label: "Kalendarz", hash: "#/kalendarz", title: "Kalendarz", sub: monthTitle(today()) },
  { label: "Więcej", hash: "#/wiecej", title: "Więcej" },
];

test("AC1 zakładki: pasek Dziś, Zadania, Zakupy, Kalendarz, Więcej zmienia ekran i adres, odświeżenie zostawia zakładkę", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page).toHaveURL(/#\/dzis$/);
  const nav = page.getByRole("navigation", { name: "Sekcje aplikacji" });
  await expect(nav.getByRole("link")).toHaveText(TABS.map((tab) => tab.label));

  for (const tab of TABS.slice(1)) {
    await nav.getByRole("link", { name: tab.label }).click();
    await expect(page).toHaveURL(new RegExp(`${tab.hash}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(tab.title ?? "");
    await expect(nav.getByRole("link", { name: tab.label })).toHaveAttribute(
      "aria-current",
      "page",
    );
  }

  await page
    .getByRole("navigation", { name: "Więcej" })
    .getByRole("link", { name: "Obowiązki" })
    .click();
  await expect(page).toHaveURL(/#\/obowiazki$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Obowiązki");
  await expect(nav.getByRole("link", { name: "Więcej" })).toHaveAttribute("aria-current", "page");
  await proof(page, "T7-AC4-obowiazki-pod-wiecej");

  await nav.getByRole("link", { name: "Zakupy" }).click();
  await page.reload();
  await expect(page).toHaveURL(/#\/zakupy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
  await proof(page, "AC1-zakladki");
});

test("AC2 demo: nagłówki pokazują liczby z przykładowych danych, napis mówi o trybie demo", async ({
  page,
}) => {
  const morning = new Date();
  morning.setHours(10, 0, 0, 0);
  await page.clock.install({ time: morning });
  await page.goto("./");
  await expect(
    page.getByText("Tryb demo: przykładowe dane, nic nie trafia do Google."),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Sekcje aplikacji" });
  for (const tab of TABS) {
    await nav.getByRole("link", { name: tab.label }).click();
    if (tab.sub) await expect(page.locator(".screen-sub")).toHaveText(tab.sub);
  }
  await page.getByRole("link", { name: "Obowiązki" }).click();
  await expect(page.locator(".screen-sub")).toHaveText("Twoja kolej: 3 w ciągu 2 dni");
  await nav.getByRole("link", { name: "Zakupy" }).click();
  await proof(page, "AC2-demo");
});
