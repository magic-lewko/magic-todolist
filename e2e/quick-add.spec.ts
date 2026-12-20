import { expect, test, type Locator, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { addDays, today } from "../src/lib/dates.ts";
import { connectInSettings, FakeScript, KEY_P1 } from "./fake-script.ts";
import { openSettings, proof } from "./helpers.ts";

const day = today();
const tomorrow = addDays(day, 1);
const PEOPLE = ["Ty", "Ania", "Razem", "Asystent"];
const ALONE = ["Ty", "Asystent"];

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
  [
    "jutro 18:00 dentysta",
    "Dentysta, jutro o 18:00, w kalendarzu Dom",
    "Wydarzenie",
    "Ty",
    "Dodaj wydarzenie",
  ],
  ["Kuba odebrać paczkę jutro", "Odebrać paczkę, jutro", "Zadanie", "Kuba", "Dodaj zadanie"],
  ["zadzwonić do mamy", "Zadzwonić do mamy, bez terminu", "Zadanie", "Ty", "Dodaj zadanie"],
];

test("T13 AC1 jedno pole: apka zgaduje typ, osobę i termin czterech przykładów", async ({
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
});

test("T15 AC2 Dodaj bez Wydatku i Obowiązku: co tydzień odkurzanie to zwykłe zadanie", async ({
  page,
}) => {
  await page.goto("./");
  const sheet = await openQuickAdd(page);
  await field(sheet).fill("co tydzień odkurzanie");
  await expect(sheet.getByRole("group", { name: "Typ" }).getByRole("button")).toHaveText([
    "Zadanie",
    "Zakupy",
    "Wydarzenie",
  ]);
  await pressed(typeChip(sheet, "Zadanie"));
  await expect(guessLine(sheet)).toHaveText("Co tydzień odkurzanie, bez terminu");
  await expect(sheet.getByRole("button", { name: "Dodaj zadanie" })).toBeEnabled();
  await proof(page, "T15-AC2-co-tydzien-odkurzanie-to-zadanie");
  await field(sheet).fill("45,90 biedronka");
  await expect(sheet).not.toContainText(/Wydatek|Obowiązek/);
  await sheet.getByRole("button", { name: "Szczegóły" }).click();
  await expect(sheet.getByLabel("Kwota")).toHaveCount(0);
  await expect(sheet.getByLabel("Inna liczba dni")).toHaveCount(0);
});

test("T17 AC1 plus: klawiatura od razu, Enter dodaje, czyści pole, zostaje otwarte i mówi co dodano", async ({
  page,
}) => {
  const fake = new FakeScript([]);
  await connected(page, fake);
  await expect(page).toHaveURL(/#\/dzis$/);

  const sheet = await openQuickAdd(page);
  await page.keyboard.type("mleko");
  await page.keyboard.press("Enter");
  await expect(sheet.locator(".added")).toHaveText("Dodano do zakupów: Mleko");
  await expect(field(sheet)).toHaveValue("");
  await expect(field(sheet)).toBeFocused();

  await page.keyboard.type("Ania odebrać paczkę jutro");
  await page.keyboard.press("Enter");
  await expect(sheet.locator(".added")).toHaveText("Dodano zadanie: Odebrać paczkę");
  await expect(field(sheet)).toHaveValue("");
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(/#\/dzis$/);
  await proof(page, "T17-AC1-enter-dodaje-i-zostaje");
  await expect
    .poll(() => fake.rows(TAB.shopping).map((row) => row.slice(1, 4)))
    .toEqual([["Mleko", "", "Nabiał"]]);
  await expect
    .poll(() => fake.rows(TAB.tasks).map((row) => row.slice(1, 5)))
    .toEqual([["Odebrać paczkę", "Ania", tomorrow, ""]]);

  await closeSheet(page);
  await expect(page.getByRole("link", { name: /^Zakupy/ }).and(page.locator(".tile"))).toHaveText(
    /1 rzecz/,
  );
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
  await field(sheet).fill("zadzwonić do mamy");
  await expect(sheet.getByRole("group", { name: "Kto" }).getByRole("button")).toHaveText(PEOPLE);
  await personChip(sheet, "Ania").click();
  await expect(guessLine(sheet).locator(".dot")).toHaveClass(/\bp2\b/);
  await proof(page, "T13-AC2-zadanie-dla-ani");
  await closeSheet(page);

  sheet = await openQuickAdd(page);
  await field(sheet).fill("mleko");
  await expect(sheet.getByRole("group", { name: "Kto" })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Dodaj do zakupów" }).click();
  await expect(sheet.locator(".added")).toHaveText("Dodano do zakupów: Mleko");
  await expect
    .poll(() => fake.rows(TAB.shopping).map((row) => row.slice(1, 4)))
    .toEqual([["Mleko", "", "Nabiał"]]);

  await field(sheet).fill("Ania odebrać paczkę jutro");
  await pressed(personChip(sheet, "Ania"));
  await sheet.getByRole("button", { name: "Dodaj zadanie" }).click();
  await expect(sheet.locator(".added")).toHaveText("Dodano zadanie: Odebrać paczkę");
  await expect
    .poll(() => fake.rows(TAB.tasks).map((row) => row.slice(1, 5)))
    .toEqual([["Odebrać paczkę", "Ania", tomorrow, ""]]);

  await field(sheet).fill("kino jutro 19:00");
  await personChip(sheet, "Razem").click();
  await expect(guessLine(sheet).locator(".dot")).toHaveClass(/\bboth\b/);
  await expect(guessLine(sheet)).toHaveText("Kino, jutro o 19:00, w kalendarzu Dom");
  await sheet.getByRole("button", { name: "Dodaj wydarzenie" }).click();
  await expect(sheet.locator(".added")).toHaveText("Dodano do kalendarza: Kino");
  await expect(page).toHaveURL(/#\/dzis$/);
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

test("T13 AC3 Szczegóły otwierają pełny formularz z wpisanymi polami, bez drugiej osoby w trybie Tylko ja", async ({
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
  await expect(sheet.getByRole("group", { name: "Kto" }).getByRole("button")).toHaveText(ALONE);
  await proof(page, "T13-AC3-tylko-ja-bez-osoby");
  await sheet.getByRole("button", { name: "Szczegóły" }).click();
  await expect(sheet.getByLabel("Co trzeba zrobić?")).toHaveValue("Kuba odebrać paczkę");
  await expect(sheet.getByRole("group", { name: "Dla kogo" }).getByRole("button")).toHaveText(
    ALONE,
  );
});
