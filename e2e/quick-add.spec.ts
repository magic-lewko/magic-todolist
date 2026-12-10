import { expect, test, type Locator, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { addDays, today } from "../src/lib/dates.ts";
import { connectInSettings, FakeScript, KEY_P1 } from "./fake-script.ts";
import { openChores, openSettings, proof } from "./helpers.ts";

const day = today();
const tomorrow = addDays(day, 1);

const quickSheet = (page: Page) => page.getByRole("dialog", { name: "Dodaj", exact: true });
const field = (sheet: Locator) => sheet.getByRole("textbox", { name: "Co dodać?" });
const guessLine = (sheet: Locator) => sheet.locator(".guess");
const typeChip = (sheet: Locator, name: string) =>
  sheet.getByRole("group", { name: "Typ" }).getByRole("button", { name, exact: true });
const personChip = (sheet: Locator, name: string) =>
  sheet.getByRole("group", { name: "Kto" }).getByRole("button", { name, exact: true });

async function openQuickAdd(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = quickSheet(page);
  await expect(field(sheet)).toBeFocused();
  return sheet;
}

const pressed = (button: Locator) => expect(button).toHaveAttribute("aria-pressed", "true");

/** The quick field with `text`, then "Szczegóły": the full form of the guessed type. */
async function details(page: Page, text: string): Promise<Locator> {
  const sheet = await openQuickAdd(page);
  await field(sheet).fill(text);
  await sheet.getByRole("button", { name: "Szczegóły" }).click();
  return sheet;
}

async function closeSheet(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(quickSheet(page)).toBeHidden();
}

async function connected(page: Page, fake: FakeScript): Promise<void> {
  await fake.install(page.context());
  await page.goto("./");
  await openSettings(page);
  await connectInSettings(page, KEY_P1);
  const dialog = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(dialog.getByText("Połączono z arkuszem jako Mateusz.")).toBeVisible();
  await dialog.getByRole("button", { name: "Zamknij" }).click();
}

/** Text, the guess line, the type chip, the person chip (none for shopping), the button. */
const EXAMPLES: [string, string, string, string | null, string][] = [
  ["mleko", "Mleko na liście zakupów, dział Nabiał", "Zakupy", null, "Dodaj do zakupów"],
  ["45,90 biedronka", "45,90 zł, Jedzenie, Biedronka", "Wydatek", "Ty", "Dodaj wydatek"],
  [
    "jutro 18:00 dentysta",
    "Dentysta, jutro o 18:00, w kalendarzu Dom",
    "Wydarzenie",
    "Ty",
    "Dodaj wydarzenie",
  ],
  ["co tydzień odkurzanie", "Odkurzanie, co tydzień", "Obowiązek", "Ty", "Dodaj obowiązek"],
  ["Kuba odebrać paczkę jutro", "Odebrać paczkę, jutro", "Zadanie", "Kuba", "Dodaj zadanie"],
  ["zadzwonić do mamy", "Zadzwonić do mamy, bez terminu", "Zadanie", "Ty", "Dodaj zadanie"],
];

test("T13 AC1 jedno pole: apka zgaduje typ, osobę i termin sześciu przykładów", async ({
  page,
}) => {
  await page.goto("./");
  const sheet = await openQuickAdd(page);
  await expect(guessLine(sheet)).toHaveText("Wpisz po swojemu. Apka zgadnie, gdzie to trafi.");
  for (const [text, line, type, person, action] of EXAMPLES) {
    await field(sheet).fill(text);
    await expect(guessLine(sheet)).toHaveText(line);
    await pressed(typeChip(sheet, type));
    if (person === null) await expect(sheet.getByRole("group", { name: "Kto" })).toHaveCount(0);
    else await pressed(personChip(sheet, person));
    await expect(sheet.getByRole("button", { name: action })).toBeEnabled();
    await proof(page, `T13-AC1-${text.replaceAll(" ", "-").replace(",", "").replace(":", "")}`);
  }
  await expect(guessLine(sheet).locator(".dot")).toHaveClass(/\bp1\b/);
  await field(sheet).fill("Kuba odebrać paczkę jutro");
  await expect(guessLine(sheet).locator(".dot")).toHaveClass(/\bp2\b/);
  await closeSheet(page);

  await openChores(page);
  const chores = await openQuickAdd(page);
  await field(chores).fill("odkurzanie");
  await pressed(typeChip(chores, "Obowiązek"));
  await expect(guessLine(chores)).toHaveText("Odkurzanie, co tydzień");
  await proof(page, "T13-AC1-odkurzanie-na-obowiazkach");
});

test("T13 AC2 przed zapisem widać zgadywanie, przyciski je zmieniają, po zapisie rzecz jest w arkuszu", async ({
  page,
}) => {
  const fake = new FakeScript([]);
  await connected(page, fake);

  let sheet = await openQuickAdd(page);
  const empty = sheet.getByRole("button", { name: "Dodaj", exact: true });
  await expect(empty).toBeDisabled();
  await expect(sheet.getByRole("group", { name: "Typ" })).toHaveCount(0);
  await field(sheet).fill("45,90 biedronka");
  await expect(sheet.getByRole("group", { name: "Kto" }).getByRole("button")).toHaveText([
    "Ty",
    "Ania",
  ]);
  await personChip(sheet, "Ania").click();
  await expect(guessLine(sheet).locator(".dot")).toHaveClass(/\bp2\b/);
  await proof(page, "T13-AC2-wydatek-ania");
  await sheet.getByRole("button", { name: "Dodaj wydatek" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/budzet$/);
  await expect
    .poll(() => fake.rows(TAB.expenses).map((row) => row.slice(1, 7).join("|")))
    .toEqual([`${day}|45,90|Jedzenie|Biedronka|Ania|Mateusz`]);

  sheet = await openQuickAdd(page);
  await field(sheet).fill("mleko");
  await expect(sheet.getByRole("group", { name: "Kto" })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Dodaj do zakupów" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/zakupy$/);
  await expect(page.getByRole("main")).toContainText("Mleko");
  await expect
    .poll(() => fake.rows(TAB.shopping).map((row) => row.slice(1, 4)))
    .toEqual([["Mleko", "", "Nabiał"]]);

  sheet = await openQuickAdd(page);
  await field(sheet).fill("pranie");
  await pressed(typeChip(sheet, "Zadanie"));
  await typeChip(sheet, "Obowiązek").click();
  await expect(guessLine(sheet)).toHaveText("Pranie, co tydzień");
  await proof(page, "T13-AC2-typ-zmieniony-na-obowiazek");
  await sheet.getByRole("button", { name: "Dodaj obowiązek" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/obowiazki$/);
  await expect
    .poll(() => fake.rows(TAB.chores).map((row) => [row[1], String(row[2]), row[5]]))
    .toEqual([["Pranie", "7", "Mateusz"]]);

  sheet = await openQuickAdd(page);
  await field(sheet).fill("Ania odebrać paczkę jutro");
  await pressed(personChip(sheet, "Ania"));
  await sheet.getByRole("button", { name: "Dodaj zadanie" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/zadania$/);
  await expect(page.getByRole("main")).toContainText("Odebrać paczkę");
  await expect
    .poll(() => fake.rows(TAB.tasks).map((row) => row.slice(1, 5)))
    .toEqual([["Odebrać paczkę", "Ania", tomorrow, ""]]);

  sheet = await openQuickAdd(page);
  await field(sheet).fill("kino jutro 19:00");
  await personChip(sheet, "Razem").click();
  await expect(guessLine(sheet).locator(".dot")).toHaveClass(/\bboth\b/);
  await expect(guessLine(sheet)).toHaveText("Kino, jutro o 19:00, w kalendarzu Dom");
  await sheet.getByRole("button", { name: "Dodaj wydarzenie" }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/kalendarz$/);
  await expect
    .poll(() =>
      fake
        .events()
        .map((event) => [
          event.title,
          event.start.date,
          event.start.time,
          event.end.time,
          event.color,
          event.tags.mtl_who,
        ]),
    )
    .toEqual([["Kino", tomorrow, "19:00", "20:00", "5", "both"]]);
  await proof(page, "T13-AC2-wydarzenie-w-kalendarzu-dom");
});

test("T13 AC3 Szczegóły otwierają pełny formularz z wpisanymi polami, bez osoby w trybie Tylko ja", async ({
  page,
}) => {
  await page.goto("./");
  let sheet = await details(page, "Kuba odebrać paczkę jutro");
  await expect(sheet.getByLabel("Co trzeba zrobić?")).toHaveValue("Odebrać paczkę");
  await pressed(
    sheet.getByRole("group", { name: "Dla kogo" }).getByRole("button", { name: "Kuba" }),
  );
  await pressed(sheet.getByRole("group", { name: "Kiedy" }).getByRole("button", { name: "Jutro" }));
  await proof(page, "T13-AC3-szczegoly-zadania");
  await closeSheet(page);

  sheet = await details(page, "45,90 biedronka");
  await expect(sheet.getByLabel("Kwota")).toHaveValue("45,90");
  await pressed(sheet.getByRole("button", { name: "Jedzenie" }));
  await expect(sheet.getByLabel(/Na co/)).toHaveValue("Biedronka");
  await pressed(sheet.getByRole("button", { name: "Ola", exact: true }));
  await proof(page, "T13-AC3-szczegoly-wydatku");
  await closeSheet(page);

  sheet = await details(page, "jutro 18:00 dentysta");
  await expect(sheet.getByLabel("Nazwa wydarzenia")).toHaveValue("Dentysta");
  await pressed(sheet.getByRole("group", { name: "Dzień" }).getByRole("button", { name: "Jutro" }));
  await expect(sheet.getByLabel("Od", { exact: true })).toHaveValue("18:00");
  await expect(sheet.getByLabel("Do", { exact: true })).toHaveValue("19:00");
  await closeSheet(page);

  sheet = await details(page, "mleko");
  await expect(sheet.getByLabel("Co kupić?")).toHaveValue("Mleko");
  await expect(sheet.getByLabel("Dział")).toHaveValue("Nabiał");
  await closeSheet(page);

  sheet = await details(page, "co tydzień odkurzanie");
  await expect(sheet.getByLabel("Nazwa")).toHaveValue("Odkurzanie");
  await expect(sheet.getByLabel("Inna liczba dni")).toHaveValue("7");
  await closeSheet(page);

  await openSettings(page);
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  const mode = settings.getByRole("group", { name: "Kto korzysta z aplikacji" });
  await mode.getByRole("button", { name: "Tylko ja" }).click();
  await pressed(mode.getByRole("button", { name: "Tylko ja" }));
  await settings.getByRole("button", { name: "Zamknij" }).click();
  await expect(settings).toBeHidden();

  sheet = await openQuickAdd(page);
  await field(sheet).fill("Kuba odebrać paczkę jutro");
  await expect(guessLine(sheet)).toHaveText("Kuba odebrać paczkę, jutro");
  await expect(sheet.getByRole("group", { name: "Kto" })).toHaveCount(0);
  await proof(page, "T13-AC3-tylko-ja-bez-osoby");
  await sheet.getByRole("button", { name: "Szczegóły" }).click();
  await expect(sheet.getByLabel("Co trzeba zrobić?")).toHaveValue("Kuba odebrać paczkę");
  await expect(sheet.getByRole("group", { name: "Dla kogo" })).toHaveCount(0);
});
