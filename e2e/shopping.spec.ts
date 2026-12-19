import { expect, test, type Locator, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { connectInSettings, FakeScript, KEY_P1 } from "./fake-script.ts";
import { openAddForm, proof } from "./helpers.ts";

const DEMO_ORDER = ["Warzywa i owoce", "Pieczywo", "Nabiał", "Spiżarnia", "Chemia"];

const subtitle = (page: Page) => page.locator(".screen-header .kicker");
const headings = (page: Page) => page.locator("main h2");
const group = (page: Page, name: string) => page.getByRole("list", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
const cartToggle = (page: Page) => page.getByRole("button", { name: /^W koszyku/ });
const undoBar = (page: Page) => page.locator(".undo");

/** Bought items start folded into one line; tapping "W koszyku (n)" opens the list (T7). */
async function openCart(page: Page): Promise<void> {
  await expect(cartToggle(page)).toHaveAttribute("aria-expanded", "false");
  await cartToggle(page).click();
  await expect(cartToggle(page)).toHaveAttribute("aria-expanded", "true");
}

async function openShopping(page: Page): Promise<void> {
  await page.goto("./#/zakupy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
}

async function quickAdd(page: Page, name: string): Promise<void> {
  await page.getByRole("textbox", { name: "Nazwa produktu" }).fill(name);
  await page.getByRole("button", { name: "Dodaj do listy", exact: true }).click();
}

/** Scrolls the proof into the middle of the screen, clear of the tab bar. */
function showInMiddle(target: Locator): Promise<void> {
  return target.evaluate((element) => element.scrollIntoView({ block: "center" }));
}

/** Keeps every window.confirm question: since T17 nothing asks. */
function noQuestions(page: Page): string[] {
  const questions: string[] = [];
  page.on("dialog", (dialog) => {
    questions.push(dialog.message());
    void dialog.dismiss();
  });
  return questions;
}

test("AC5 zakupy: „ser” z szybkiego pola trafia do Nabiału, odhaczony idzie do koszyka, „Wyczyść kupione” go usuwa", async ({
  page,
}) => {
  await openShopping(page);
  await expect(subtitle(page)).toHaveText("7 rzeczy");
  await expect(headings(page)).toHaveText(DEMO_ORDER);
  await expect(cartToggle(page)).toHaveText("W koszyku (2)");

  await quickAdd(page, "ser");
  const field = page.getByRole("textbox", { name: "Nazwa produktu" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("");
  const added = group(page, "Nabiał").getByRole("listitem").last();
  await expect(added.getByRole("checkbox", { name: "Ser", exact: true })).toBeVisible();
  await expect(added.getByRole("img")).toHaveCount(0);
  await expect(subtitle(page)).toHaveText("8 rzeczy");
  await proof(page, "AC5-szybkie-dodanie");

  await item(page, "Ser").click();
  const cart = group(page, "W koszyku");
  await expect(cart).toHaveCount(0);
  await expect(cartToggle(page)).toHaveText("W koszyku (3)");
  await expect(undoBar(page)).toContainText("Kupione: Ser");
  await proof(page, "T7-AC5-koszyk-zwiniety");
  await openCart(page);
  await expect(cart.getByRole("checkbox", { name: "Ser", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(group(page, "Nabiał").getByText("Ser", { exact: true })).toHaveCount(0);
  await expect(subtitle(page)).toHaveText("7 rzeczy");
  await expect(cart.getByRole("listitem")).toHaveCount(3);
  await showInMiddle(cart);
  await proof(page, "AC5-w-koszyku");

  const questions = noQuestions(page);
  await page.getByRole("button", { name: "Wyczyść kupione" }).click();
  await expect(cart).toHaveCount(0);
  await expect(undoBar(page)).toContainText("Usunięto kupione: 3");
  await undoBar(page).getByRole("button", { name: "Cofnij" }).click();
  await expect(cartToggle(page)).toHaveText("W koszyku (3)");
  await page.getByRole("button", { name: "Wyczyść kupione" }).click();
  await expect(cartToggle(page)).toHaveCount(0);
  expect(questions).toEqual([]);
  await expect(item(page, "Ser")).toHaveCount(0);
  await expect(headings(page)).toHaveText(DEMO_ORDER);
  await page.reload();
  await expect(headings(page)).toHaveText(DEMO_ORDER);
  await expect(subtitle(page)).toHaveText("7 rzeczy");
  await showInMiddle(headings(page).last());
  await proof(page, "AC5-wyczysc-kupione");
});

test("AC5 zakupy: „+” daje formularz z ilością i działem, dział idzie za nazwą, dopóki go nie zmienisz", async ({
  page,
}) => {
  await page.goto("./#/zakupy");
  const sheet = await openAddForm(page);
  const name = sheet.getByLabel("Co kupić?");
  const department = sheet.getByLabel("Dział");
  const submit = sheet.getByRole("button", { name: "Dodaj do listy" });
  await expect(submit).toBeDisabled();
  await name.fill("jabłka");
  await expect(department).toHaveValue("Warzywa i owoce");
  await name.fill("kurczak");
  await expect(department).toHaveValue("Mięso i ryby");
  await department.selectOption("Mrożonki");
  await name.fill("kurczak w panierce");
  await expect(department).toHaveValue("Mrożonki");
  await sheet.getByLabel("Ilość").fill("2 szt.");
  await proof(page, "AC5-formularz");

  await submit.click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/zakupy$/);
  const frozen = group(page, "Mrożonki").getByRole("listitem");
  await expect(frozen).toHaveCount(1);
  await expect(frozen).toContainText("Kurczak w panierce");
  await expect(frozen).toContainText("2 szt.");
  await expect(headings(page)).toHaveText([
    "Warzywa i owoce",
    "Pieczywo",
    "Nabiał",
    "Spiżarnia",
    "Mrożonki",
    "Chemia",
  ]);
  await showInMiddle(frozen);
  await proof(page, "AC5-dodane-z-formularza");
});

test("AC5 T17 zakupy: stuknięcie w produkt pozwala go poprawić (zapis przy zamknięciu) albo usunąć z Cofnij", async ({
  page,
}) => {
  const questions = noQuestions(page);
  await openShopping(page);
  await group(page, "Pieczywo").getByRole("button", { name: "Chleb żytni" }).click();
  const sheet = page.getByRole("dialog", { name: "Produkt" });
  const name = sheet.getByLabel("Co kupić?");
  await expect(name).toHaveValue("Chleb żytni");
  await expect(sheet.getByLabel("Dział")).toHaveValue("Pieczywo");
  await name.fill("chleb razowy");
  await sheet.getByLabel("Ilość").fill("1 bochenek");
  await sheet.getByLabel("Dział").selectOption("Mrożonki");
  await expect(sheet.getByRole("button", { name: "Zapisz" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(group(page, "Pieczywo")).toHaveCount(0);
  const frozen = group(page, "Mrożonki");
  await expect(frozen).toContainText("Chleb razowy");
  await expect(frozen).toContainText("1 bochenek");
  await showInMiddle(frozen);
  await proof(page, "AC5-edycja");

  await frozen.getByRole("button", { name: "Chleb razowy" }).click();
  await expect(name).toHaveValue("Chleb razowy");
  await sheet.getByRole("button", { name: "Usuń produkt" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("main").getByText("Chleb razowy")).toHaveCount(0);
  await expect(subtitle(page)).toHaveText("6 rzeczy");
  await expect(undoBar(page)).toContainText("Usunięto: Chleb razowy");
  await proof(page, "T17-AC3-usuniety-produkt-z-cofnij");
  await undoBar(page).getByRole("button", { name: "Cofnij" }).click();
  await expect(group(page, "Mrożonki")).toContainText("Chleb razowy");
  await expect(subtitle(page)).toHaveText("7 rzeczy");
  expect(questions).toEqual([]);
});

test("AC5 zakupy z arkuszem: działy w kolejności z Ustawień, „Wyczyść kupione” usuwa wiersze", async ({
  page,
  context,
}) => {
  const fake = new FakeScript([]);
  fake.services.book.tab(TAB.settings)?.append(["dzialy", "Chemia, Nabiał, Pieczywo, Inne", ""]);
  const sheetRows = fake.services.book.tab(TAB.shopping);
  sheetRows?.append(["s-1", "Mleko", "2 l", "Nabiał", "nie", "Ania"]);
  sheetRows?.append(["s-2", "Płyn do naczyń", "", "Chemia", "nie", "Mateusz"]);
  sheetRows?.append(["s-3", "Pomidory", "1 kg", "Warzywa i owoce", "nie", "Ania"]);
  sheetRows?.append(["s-4", "Masło", "", "Nabiał", "tak", "Mateusz"]);
  await fake.install(context);
  await openShopping(page);
  await connectInSettings(page, KEY_P1);
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(settings.getByText("Połączono z arkuszem jako Mateusz.")).toBeVisible();
  await settings.getByRole("button", { name: "Zamknij" }).click();

  await expect(headings(page)).toHaveText(["Chemia", "Nabiał", "Inne"]);
  await expect(group(page, "Inne")).toContainText("Pomidory");
  await quickAdd(page, "kawa");
  await expect(group(page, "Inne")).toContainText("Kawa");
  await item(page, "Mleko").click();
  await openCart(page);
  await expect(group(page, "W koszyku").getByRole("listitem")).toHaveCount(2);
  await showInMiddle(group(page, "W koszyku"));
  await proof(page, "AC5-arkusz-dzialy");

  await page.getByRole("button", { name: "Wyczyść kupione" }).click();
  await expect(group(page, "W koszyku")).toHaveCount(0);
  await expect
    .poll(() => fake.rows(TAB.shopping).map((row) => [row[1], row[3], row[5]]))
    .toEqual([
      ["Płyn do naczyń", "Chemia", "Mateusz"],
      ["Pomidory", "Warzywa i owoce", "Ania"],
      ["Kawa", "Inne", "Mateusz"],
    ]);
  await proof(page, "AC5-arkusz-wyczysc");
});
