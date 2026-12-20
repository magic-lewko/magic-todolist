import { expect, test } from "@playwright/test";
import { openMore, openSection, openSettings, proof, tabBar } from "./helpers.ts";

const BAR = [
  { label: "Dziś", hash: "#/dzis" },
  { label: "Zadania", hash: "#/zadania" },
  { label: "Zakupy", hash: "#/zakupy" },
  { label: "Kalendarz", hash: "#/kalendarz" },
];

test("T16 AC1 pasek na dole: Dziś, Zadania, Zakupy, Kalendarz i Więcej z Treningiem, Jedzonkiem i Ustawieniami", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("./");
  await expect(page).toHaveURL(/#\/dzis$/);
  const bar = tabBar(page);
  await expect(bar.getByRole("link")).toHaveText(BAR.map((screen) => screen.label));
  await expect(bar.getByRole("button")).toHaveText(["Więcej"]);
  await expect(bar.getByRole("link", { name: "Dziś" })).toHaveAttribute("aria-current", "page");

  for (const screen of BAR.slice(1)) {
    await bar.getByRole("link", { name: screen.label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${screen.hash}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(screen.label);
    await expect(bar.getByRole("link", { name: screen.label })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("button", { name: "Dodaj", exact: true })).toBeVisible();
  }

  await bar.getByRole("link", { name: "Zadania", exact: true }).click();
  await page.mouse.wheel(0, 2000);
  const box = await bar.boundingBox();
  expect(box && Math.round(box.y + box.height)).toBe(640);
  await proof(page, "T16-AC1-pasek-na-dole");

  const more = await openMore(page);
  await expect(more.getByRole("link")).toHaveText(["Trening", "Jedzonko"]);
  await expect(more.getByRole("button")).toHaveText(["Ustawienia"]);
  await proof(page, "T16-AC1-wiecej");
  await more.getByRole("link", { name: "Trening" }).click();
  await expect(page).toHaveURL(/#\/trening$/);
  await expect(bar.getByRole("button", { name: "Więcej" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("button", { name: "Dodaj", exact: true })).toHaveCount(0);

  await openSection(page, "Zakupy");
  await page.reload();
  await expect(page).toHaveURL(/#\/zakupy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
});

test("T15 AC1 bez Budżetu i Obowiązków: nie ma ich w pasku ani w Więcej, stare adresy otwierają Dziś", async ({
  page,
}) => {
  for (const old of ["#/budzet", "#/obowiazki", "#/wiecej"]) {
    await page.goto(`./${old}`);
    await expect(page).toHaveURL(/#\/dzis$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dziś");
  }
  await expect(page.getByText(/Budżet|Obowiązki/)).toHaveCount(0);
  const more = await openMore(page);
  await expect(more).not.toContainText("Budżet");
  await expect(more).not.toContainText("Obowiązki");
  await expect(tabBar(page)).not.toContainText(/Budżet|Obowiązki/);
  await proof(page, "T15-AC1-bez-budzetu-i-obowiazkow");
  await more.getByRole("button", { name: "Ustawienia" }).click();
  await expect(page.getByRole("dialog", { name: "Ustawienia" })).toBeVisible();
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
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#111113");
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
