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
const dueToday = (page: Page) => page.getByRole("list", { name: "Do zrobienia dziś" });

test("AC1 Dziś: data, moje duże zdanie, pod nim Kuba i wieczór razem, bez kart i osi dnia", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");

  await expect(page.locator(".date")).toHaveText(longToday());
  await expect(mine(page)).toHaveText("Praca do 16:30, o 18:00 siłownia.");
  await expect(others(page)).toHaveText([
    "Kuba: praca zdalna do 15:00, o 15:30 dentysta.",
    "Wieczorem razem: kolacja u rodziców, 19:30.",
  ]);
  await expect(page.getByRole("group", { name: /^Status/ })).toHaveCount(0);
  await expect(page.getByRole("img", { name: /plan dnia/i })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "Teraz" })).toHaveCount(0);
  await proof(page, "AC1-dzis-zdania");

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

test("AC2 Dziś: jedna lista zadań i obowiązków, odhaczanie, edycja i zdanie o zakupach i budżecie", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");

  const list = dueToday(page);
  await expect(list.getByRole("listitem")).toHaveText([
    /Zapłacić rachunek za prąd\s*po terminie od \S+/,
    /Odebrać paczkę z paczkomatu/,
    /Zadzwonić do hydraulika w sprawie kranu/,
    /Umyć lodówkę\s*co miesiąc, 6 dni po terminie/,
    /Wynieść śmieci\s*co tydzień/,
  ]);
  await expect(list.locator("small.late")).toHaveCount(2);
  await expect(list.locator(".check.mine")).toHaveCount(3);
  await expect(list.locator(".check.other")).toHaveCount(2);
  await expect(list.getByText("kolej", { exact: false })).toHaveCount(0);
  const quiet = page.locator(".quiet");
  await expect(quiet).toHaveText(/Na liście zakupów 7 rzeczy\. W budżecie zostało [\d\s,]+zł\./);
  await proof(page, "AC2-dzis-lista-i-zakupy");

  await list.getByRole("button", { name: "Zrobione: Odebrać paczkę z paczkomatu" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(4);
  await expect(list).not.toContainText("Odebrać paczkę");
  await list.getByRole("button", { name: "Zrobione: Wynieść śmieci" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(list).not.toContainText("Wynieść śmieci");
  await proof(page, "AC2-dzis-odhaczone");

  await list.getByRole("button", { name: /^Zapłacić rachunek za prąd/ }).click();
  const task = page.getByRole("dialog", { name: "Zadanie", exact: true });
  await expect(task.getByLabel("Co trzeba zrobić?")).toHaveValue("Zapłacić rachunek za prąd");
  await page.keyboard.press("Escape");
  await expect(task).toBeHidden();
  await list.getByRole("button", { name: /^Umyć lodówkę/ }).click();
  const chore = page.getByRole("dialog", { name: "Obowiązek" });
  await expect(chore.getByLabel("Nazwa")).toHaveValue("Umyć lodówkę");
  await page.keyboard.press("Escape");
  await expect(chore).toBeHidden();

  await quiet.getByRole("link", { name: "7 rzeczy" }).click();
  await expect(page).toHaveURL(/#\/zakupy$/);
  await page.goBack();
  await quiet.getByRole("link", { name: /zł$/ }).click();
  await expect(page).toHaveURL(/#\/budzet$/);
});

test("AC2 Dziś: pusta lista i pusta lista zakupów", async ({ page }) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  const list = dueToday(page);
  for (const name of ["Zapłacić rachunek za prąd", "Odebrać paczkę z paczkomatu"]) {
    await list.getByRole("button", { name: `Zrobione: ${name}` }).click();
  }
  for (const name of [
    "Zadzwonić do hydraulika w sprawie kranu",
    "Umyć lodówkę",
    "Wynieść śmieci",
  ]) {
    await list.getByRole("button", { name: `Zrobione: ${name}` }).click();
  }
  await expect(list).toHaveCount(0);
  await expect(page.getByText("Na dziś nic do zrobienia.")).toBeVisible();
  await proof(page, "AC2-dzis-nic-do-zrobienia");
});

test("AC3 moje zdanie otwiera Twój status (AC10: ręczny na godzinę, powrót do kalendarza, wygaśnięcie)", async ({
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
