import { expect, test, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

/** A time of today on this computer; the browser uses the same time zone. */
function todayAt(hours: number, minutes: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
}

/** "Czwartek, 10 grudnia", as the app writes today. */
function longToday(): string {
  const text = new Date().toLocaleDateString("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

const mine = (page: Page) => page.getByRole("button", { name: /Zmień status$/ });
const others = (page: Page) => page.locator(".say.other");
const dueToday = (page: Page) => page.getByRole("list", { name: "Do zrobienia" });
const shopTile = (page: Page) =>
  page.getByRole("link", { name: /^Zakupy/ }).and(page.locator(".tile"));

test("T16 AC3 Dziś: tytuł z datą, karta statusu (Ty, Kuba, Razem), Do zrobienia i kafelek Zakupy", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dziś");
  await expect(page.locator(".screen-header .kicker")).toHaveText(longToday());
  await expect(mine(page)).toHaveText("Praca do 16:30, o 18:00 siłownia.");
  await expect(others(page)).toHaveText([
    "Kuba: praca zdalna do 15:00, o 15:30 dentysta.",
    "Wieczorem razem: kolacja u rodziców, 19:30.",
  ]);
  await expect(page.getByRole("group", { name: /^Status/ })).toHaveCount(0);
  await expect(page.getByRole("img", { name: /plan dnia/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "Do zrobienia" })).toBeVisible();
  await expect(shopTile(page)).toHaveText(/Zakupy\s*7 rzeczy/);
  await proof(page, "T16-AC3-dzis");

  await page.clock.fastForward("03:45:00");
  await expect(mine(page)).toHaveText("Siłownia do 19:15.");
  await expect(others(page)).toHaveText([
    "Kuba: wolne do 19:30.",
    "Wieczorem razem: kolacja u rodziców, 19:30.",
  ]);
  await proof(page, "AC1-dzis-po-pracy");

  await page.clock.fastForward("01:55:00");
  await expect(mine(page)).toHaveText("Kolacja u rodziców do 21:30.");
  await expect(others(page)).toHaveText(["Kuba też."]);
  await proof(page, "AC1-dzis-wieczorem");

  await page.clock.fastForward("02:00:00");
  await expect(mine(page)).toHaveText("Wolne do końca dnia.");
  await expect(others(page)).toHaveText(["Kuba: wolne do końca dnia."]);
});

test("AC2 Dziś: lista zadań na dziś, odhaczanie, edycja i kafelek Zakupy", async ({ page }) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");

  const list = dueToday(page);
  await expect(list.getByRole("listitem")).toHaveText([
    /Zapłacić rachunek za prąd\s*po terminie od \S+/,
    /Odebrać paczkę z paczkomatu/,
    /Zadzwonić do hydraulika w sprawie kranu/,
  ]);
  await expect(list.locator("small.late")).toHaveCount(1);
  await expect(list.locator(".ck.mine")).toHaveCount(2);
  await expect(list.locator(".ck.other")).toHaveCount(1);
  await proof(page, "AC2-dzis-lista-i-zakupy");

  await list.getByRole("checkbox", { name: "Zrobione: Odebrać paczkę z paczkomatu" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(list).not.toContainText("Odebrać paczkę");
  await expect(page.locator(".undo")).toContainText("Zrobione: Odebrać paczkę z paczkomatu");
  await proof(page, "AC2-dzis-odhaczone");

  await list.getByRole("button", { name: /^Zapłacić rachunek za prąd/ }).click();
  const task = page.getByRole("dialog", { name: "Zadanie", exact: true });
  await expect(task.getByLabel("Co trzeba zrobić?")).toHaveValue("Zapłacić rachunek za prąd");
  await page.keyboard.press("Escape");
  await expect(task).toBeHidden();

  await shopTile(page).click();
  await expect(page).toHaveURL(/#\/zakupy$/);
});

test("AC2 Dziś: pusta lista", async ({ page }) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  const list = dueToday(page);
  for (const name of [
    "Zapłacić rachunek za prąd",
    "Odebrać paczkę z paczkomatu",
    "Zadzwonić do hydraulika w sprawie kranu",
  ]) {
    await list.getByRole("checkbox", { name: `Zrobione: ${name}` }).click();
  }
  await expect(list).toHaveCount(0);
  await expect(page.getByText("Na dziś nic do zrobienia.")).toBeVisible();
  await proof(page, "AC2-dzis-nic-do-zrobienia");
});

test("T16 AC3 AC10 moje zdanie otwiera Twój status ( ręczny na godzinę, powrót do kalendarza, wygaśnięcie)", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  const sheet = page.getByRole("dialog", { name: "Twój status" });

  await mine(page).click();
  await expect(sheet.getByText("Tu możesz go nadpisać na godzinę.")).toBeVisible();
  await expect(sheet.getByRole("button")).toHaveText([
    "W drodze do domu",
    "Na zakupach",
    "Nie przeszkadzać",
    "U lekarza",
    "Śpię",
  ]);
  await proof(page, "AC3-arkusz-statusu");
  await sheet.getByRole("button", { name: "Na zakupach" }).click();
  await expect(sheet).toBeHidden();
  await expect(mine(page)).toHaveText("Na zakupach do 15:20, o 18:00 siłownia.");
  await expect(others(page).first()).toHaveText("Kuba: praca zdalna do 15:00, o 15:30 dentysta.");
  await proof(page, "AC3-status-reczny");

  await mine(page).click();
  const back = sheet.getByRole("button", { name: "Wróć do statusu z kalendarza" });
  await expect(back).toBeVisible();
  await back.click();
  await expect(mine(page)).toHaveText("Praca do 16:30, o 18:00 siłownia.");
  await mine(page).click();
  await expect(back).toBeHidden();
  await sheet.getByRole("button", { name: "U lekarza" }).click();
  await expect(mine(page)).toHaveText("U lekarza do 15:20, o 18:00 siłownia.");

  await page.reload();
  await expect(mine(page)).toHaveText("U lekarza do 15:20, o 18:00 siłownia.");
  await page.clock.fastForward("01:00:00");
  await expect(mine(page)).toHaveText("Praca do 16:30, o 18:00 siłownia.");
  await proof(page, "AC3-status-wraca-po-godzinie");
});
