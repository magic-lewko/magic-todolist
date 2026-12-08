import { expect, test } from "@playwright/test";
import { proof } from "./helpers.ts";

const TABS = [
  { label: "Dziś", hash: "#/dzis", sub: "3 do zrobienia na dziś" },
  { label: "Zadania", hash: "#/zadania", title: "Zadania", sub: "9 do zrobienia" },
  { label: "Zakupy", hash: "#/zakupy", title: "Zakupy", sub: "7 rzeczy do kupienia" },
  { label: "Obowiązki", hash: "#/obowiazki", title: "Obowiązki", sub: "2 obowiązki na dziś" },
  { label: "Kalendarz", hash: "#/kalendarz", title: "Kalendarz", sub: "5 wydarzeń dziś" },
];

test("AC1 zakładki: pasek z 5 zakładkami zmienia ekran i adres, odświeżenie zostawia zakładkę", async ({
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

  await nav.getByRole("link", { name: "Zakupy" }).click();
  await page.reload();
  await expect(page).toHaveURL(/#\/zakupy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
  await proof(page, "AC1-zakladki");
});

test("AC2 demo: nagłówki pokazują liczby z przykładowych danych, napis mówi o trybie demo", async ({
  page,
}) => {
  await page.goto("./");
  await expect(
    page.getByText("Tryb demo: przykładowe dane, nic nie trafia do Google."),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Sekcje aplikacji" });
  for (const tab of TABS) {
    await nav.getByRole("link", { name: tab.label }).click();
    await expect(page.locator(".screen-sub")).toHaveText(tab.sub);
  }
  await nav.getByRole("link", { name: "Zakupy" }).click();
  await proof(page, "AC2-demo");
});
