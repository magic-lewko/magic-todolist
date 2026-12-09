import { expect, test, type Locator, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { connectInSettings, FakeScript, KEY_P1 } from "./fake-script.ts";
import { proof } from "./helpers.ts";

const DEMO_ORDER = ["Warzywa i owoce", "Pieczywo", "Nabiał", "Spiżarnia", "Chemia"];

const subtitle = (page: Page) => page.locator(".screen-sub");
const headings = (page: Page) => page.locator("main h2");
const group = (page: Page, name: string) => page.getByRole("list", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });
/** Bought items start folded into one line; "Pokaż" opens the list (T7). */
async function openCart(page: Page): Promise<void> {
  const toggle = page.getByRole("button", { name: "Pokaż", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(page.getByRole("button", { name: "Ukryj", exact: true })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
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

/** Answers the next window.confirm and keeps its question. */
function answerConfirm(page: Page, accept: boolean, questions: string[]): void {
  page.once("dialog", (dialog) => {
    questions.push(dialog.message());
    void (accept ? dialog.accept() : dialog.dismiss());
  });
}

test("AC5 zakupy: „ser” z szybkiego pola trafia do Nabiału, odhaczony idzie do koszyka, „Wyczyść kupione” go usuwa", async ({
  page,
}) => {
  await openShopping(page);
  await expect(subtitle(page)).toHaveText("7 rzeczy do kupienia");
  await expect(headings(page)).toHaveText([...DEMO_ORDER, "W koszyku"]);

  await quickAdd(page, "ser");
  const field = page.getByRole("textbox", { name: "Nazwa produktu" });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("");
  const added = group(page, "Nabiał").getByRole("listitem").last();
  await expect(added.getByRole("checkbox", { name: "Ser", exact: true })).toBeVisible();
  await expect(added.getByRole("img", { name: "Dodane przez: Ola" })).toBeVisible();
  await expect(subtitle(page)).toHaveText("8 rzeczy do kupienia");
  await proof(page, "AC5-szybkie-dodanie");

  await item(page, "Ser").click();
  const cart = group(page, "W koszyku");
  await expect(cart).toHaveCount(0);
  await expect(page.locator("main").getByText(/Ser/).last()).toBeVisible();
  await proof(page, "T7-AC5-koszyk-zwiniety");
  await openCart(page);
  await expect(cart.getByRole("checkbox", { name: "Ser", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(group(page, "Nabiał").getByText("Ser", { exact: true })).toHaveCount(0);
  await expect(subtitle(page)).toHaveText("7 rzeczy do kupienia");
  await expect(cart.getByRole("listitem")).toHaveCount(3);
  await showInMiddle(cart);
  await proof(page, "AC5-w-koszyku");

  const questions: string[] = [];
  answerConfirm(page, false, questions);
  await page.getByRole("button", { name: "Wyczyść kupione" }).click();
  await expect(cart.getByRole("listitem")).toHaveCount(3);
  answerConfirm(page, true, questions);
  await page.getByRole("button", { name: "Wyczyść kupione" }).click();
  await expect(cart).toHaveCount(0);
  expect(questions).toEqual(["Usunąć kupione z listy (3)?", "Usunąć kupione z listy (3)?"]);
  await expect(item(page, "Ser")).toHaveCount(0);
  await expect(headings(page)).toHaveText(DEMO_ORDER);
  await page.reload();
  await expect(headings(page)).toHaveText(DEMO_ORDER);
  await expect(subtitle(page)).toHaveText("7 rzeczy do kupienia");
  await showInMiddle(headings(page).last());
  await proof(page, "AC5-wyczysc-kupione");
});

test("AC5 zakupy: „+” daje formularz z ilością i działem, dział idzie za nazwą, dopóki go nie zmienisz", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj" });
  await sheet.getByRole("button", { name: "Zakup" }).click();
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
    "W koszyku",
  ]);
  await showInMiddle(frozen);
  await proof(page, "AC5-dodane-z-formularza");
});

test("AC5 zakupy: stuknięcie w produkt pozwala go poprawić albo usunąć", async ({ page }) => {
  await openShopping(page);
  await group(page, "Pieczywo").getByRole("button", { name: "Chleb żytni" }).click();
  const sheet = page.getByRole("dialog", { name: "Produkt" });
  const name = sheet.getByLabel("Co kupić?");
  await expect(name).toHaveValue("Chleb żytni");
  await expect(sheet.getByLabel("Dział")).toHaveValue("Pieczywo");
  await name.fill("chleb razowy");
  await sheet.getByLabel("Ilość").fill("1 bochenek");
  await sheet.getByLabel("Dział").selectOption("Mrożonki");
  await sheet.getByRole("button", { name: "Zapisz" }).click();
  await expect(sheet).toBeHidden();
  await expect(group(page, "Pieczywo")).toHaveCount(0);
  const frozen = group(page, "Mrożonki");
  await expect(frozen).toContainText("Chleb razowy");
  await expect(frozen).toContainText("1 bochenek");
  await showInMiddle(frozen);
  await proof(page, "AC5-edycja");

  await frozen.getByRole("button", { name: "Chleb razowy" }).click();
  await expect(name).toHaveValue("Chleb razowy");
  const questions: string[] = [];
  answerConfirm(page, false, questions);
  await sheet.getByRole("button", { name: "Usuń" }).click();
  await expect(sheet).toBeVisible();
  answerConfirm(page, true, questions);
  await sheet.getByRole("button", { name: "Usuń" }).click();
  await expect(sheet).toBeHidden();
  expect(questions).toEqual(["Usunąć „Chleb razowy” z listy?", "Usunąć „Chleb razowy” z listy?"]);
  await expect(page.getByText("Chleb razowy")).toHaveCount(0);
  await expect(subtitle(page)).toHaveText("6 rzeczy do kupienia");
  await proof(page, "AC5-usuniecie");
});

test("AC5 zakupy z arkuszem: działy w kolejności z Ustawień, kto dodał, „Wyczyść kupione” usuwa wiersze", async ({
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

  await expect(headings(page)).toHaveText(["Chemia", "Nabiał", "Inne", "W koszyku"]);
  await expect(group(page, "Inne")).toContainText("Pomidory");
  await expect(
    group(page, "Nabiał").getByRole("img", { name: "Dodane przez: Ania" }),
  ).toBeVisible();
  await quickAdd(page, "kawa");
  await expect(group(page, "Inne")).toContainText("Kawa");
  await item(page, "Mleko").click();
  await openCart(page);
  await expect(group(page, "W koszyku").getByRole("listitem")).toHaveCount(2);
  await showInMiddle(group(page, "W koszyku"));
  await proof(page, "AC5-arkusz-dzialy");

  answerConfirm(page, true, []);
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
