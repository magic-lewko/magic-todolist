import { expect, test } from "@playwright/test";
import { openSections, openSettings, proof } from "./helpers.ts";

const SECTIONS = [
  { label: "Dziś", hash: "#/dzis" },
  { label: "Zadania", hash: "#/zadania", count: "9 otwartych" },
  { label: "Zakupy", hash: "#/zakupy", count: "7 rzeczy" },
  { label: "Kalendarz", hash: "#/kalendarz", count: "5 dziś" },
  { label: "Obowiązki", hash: "#/obowiazki", count: "2 czekają" },
  { label: "Budżet", hash: "#/budzet", count: "zł" },
  { label: "Trening", hash: "#/trening" },
  { label: "Jedzonko", hash: "#/jedzonko" },
];

test("T11 AC4 sekcje: przycisk z nazwą ekranu otwiera listę wszystkich sekcji z licznikami, wybór zmienia ekran i adres", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page).toHaveURL(/#\/dzis$/);
  const bar = page.getByRole("navigation", { name: "Sekcje aplikacji" });
  await expect(bar.getByRole("button")).toHaveText(["Dziś", ""]);
  await expect(bar.getByRole("button", { name: "Dodaj" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Więcej" })).toHaveCount(0);

  await openSections(page);
  const list = page.getByRole("navigation", { name: "Sekcje", exact: true });
  const links = list.getByRole("link");
  await expect(links).toHaveCount(SECTIONS.length);
  for (const [index, section] of SECTIONS.entries()) {
    await expect(links.nth(index)).toContainText(section.label);
    if (section.count) await expect(links.nth(index)).toContainText(section.count);
  }
  await expect(links.first()).toHaveAttribute("aria-current", "page");
  await expect(list.getByRole("button", { name: "Ustawienia" })).toBeVisible();
  await proof(page, "T11-AC4-sekcje");

  for (const section of SECTIONS.slice(1)) {
    await list.getByRole("link", { name: new RegExp(`^${section.label}`) }).click();
    await expect(page).toHaveURL(new RegExp(`${section.hash}$`));
    await expect(page.getByRole("dialog", { name: "Sekcje" })).toBeHidden();
    await expect(bar.getByRole("button").first()).toHaveText(section.label);
    const plus = bar.getByRole("button", { name: "Dodaj" });
    await expect(plus).toHaveCount(["Trening", "Jedzonko"].includes(section.label) ? 0 : 1);
    await openSections(page);
  }
  await list.getByRole("link", { name: /^Zakupy/ }).click();
  await page.reload();
  await expect(page).toHaveURL(/#\/zakupy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
  await proof(page, "T11-AC4-zakupy-po-odswiezeniu");
});

test("T11 AC4 stary adres Więcej otwiera Dziś, Ustawienia są w liście sekcji", async ({ page }) => {
  await page.goto("./#/wiecej");
  const bar = page.getByRole("navigation", { name: "Sekcje aplikacji" });
  await expect(bar.getByRole("button").first()).toHaveText("Dziś");
  await openSettings(page);
  await expect(page.getByRole("dialog", { name: "Ustawienia" })).toBeVisible();
  await proof(page, "T11-AC4-ustawienia-z-sekcji");
});

test("T11 AC7 Wygląd w Ustawieniach: Ciemny zostaje po odświeżeniu, Auto wraca do telefonu", async ({
  page,
}) => {
  const pageColor = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  await page.goto("./");
  const light = await pageColor();
  await openSettings(page);
  const look = page.getByRole("group", { name: "Wygląd" });
  await expect(look.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");

  await look.getByRole("button", { name: "Ciemny" }).click();
  const dark = await pageColor();
  expect(dark).not.toBe(light);
  await page.reload();
  expect(await pageColor()).toBe(dark);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#172020");
  await openSettings(page);
  await expect(look.getByRole("button", { name: "Ciemny" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await proof(page, "T11-AC7-wyglad-w-ustawieniach");

  await look.getByRole("button", { name: "Auto" }).click();
  expect(await pageColor()).toBe(light);
});

test("AC2 demo: napis mówi o trybie demo", async ({ page }) => {
  await page.goto("./");
  await expect(
    page.getByText("Tryb demo: przykładowe dane, nic nie trafia do Google."),
  ).toBeVisible();
  await proof(page, "AC2-demo");
});
