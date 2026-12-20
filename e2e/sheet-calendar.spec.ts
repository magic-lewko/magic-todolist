import { expect, test, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { weekStart } from "../src/lib/calendar.ts";
import { addDays, longDate, today } from "../src/lib/dates.ts";
import {
  comeBackToApp,
  connectInSettings,
  FakeScript,
  KEY_P1,
  KEY_P2,
  PARTNER_EMAIL,
} from "./fake-script.ts";
import { openAddForm, openQuickAdd, openSection, proof } from "./helpers.ts";

const day = today();
const tomorrow = addDays(day, 1);

async function connect(page: Page, fake: FakeScript, hash: string): Promise<void> {
  await fake.install(page.context());
  await page.goto(`./#/${hash}`);
  await connectInSettings(page, KEY_P1);
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(settings.getByText("Połączono z arkuszem jako Mateusz.")).toBeVisible();
  await settings.getByRole("button", { name: "Zamknij" }).click();
}

const taskEvents = (fake: FakeScript) =>
  fake
    .events()
    .filter((event) => event.tags.mtl_task)
    .map((event) => [event.title, event.start.date, event.start.time, event.end.time, event.color]);

test("AC3 AC4 AC8 z arkuszem: zadanie z godziną ma wydarzenie w „Dom”, które idzie za zadaniem", async ({
  page,
}) => {
  const fake = new FakeScript([]);
  fake.addEventByHand(
    { title: "Fryzjer", place: "Salon", date: day, start: "06:00", end: "06:30" },
    PARTNER_EMAIL,
  );
  await connect(page, fake, "kalendarz");
  const byHand = page.getByRole("list", { name: "Wydarzenia dnia" }).getByRole("listitem");
  await expect(byHand).toHaveText([/Fryzjer.*Salon, Ania/]);
  await proof(page, "AC8-wpisane-recznie-przez-Anie");

  const sheet = await openQuickAdd(page);
  await sheet.getByRole("textbox", { name: "Co dodać?" }).fill("Odebrać garnitur");
  await sheet.getByRole("group", { name: "Typ" }).getByRole("button", { name: "Zadanie" }).click();
  await sheet.getByRole("button", { name: "Szczegóły" }).click();
  await sheet.getByLabel("Co trzeba zrobić?").fill("Odebrać garnitur");
  await sheet.getByRole("group", { name: "Kiedy" }).getByRole("button", { name: "Jutro" }).click();
  await sheet.getByLabel("Godzina").selectOption("09:00");
  await expect(sheet.getByLabel("Dodaj też do Kalendarza Google")).toBeChecked();
  await sheet.getByRole("button", { name: "Dodaj zadanie" }).click();
  await expect(sheet).toBeHidden();

  await expect
    .poll(() => fake.rows(TAB.tasks).map((row) => [row[1], row[2], row[3], row[4], row[6]]))
    .toEqual([["Odebrać garnitur", "Mateusz", tomorrow, "09:00", "tak"]]);
  await expect
    .poll(() => taskEvents(fake))
    .toEqual([["Odebrać garnitur", tomorrow, "09:00", "10:00", "7"]]);
  expect(fake.rows(TAB.tasks)[0][9]).not.toBe("");

  await openSection(page, "Zadania");
  await page.getByRole("button", { name: "Odebrać garnitur", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Zadanie" });
  await edit.getByLabel("Co trzeba zrobić?").fill("Odebrać garnitur z pralni");
  await edit.getByLabel("Godzina").selectOption("11:30");
  await page.keyboard.press("Escape");
  await expect(edit).toBeHidden();
  await expect
    .poll(() => taskEvents(fake))
    .toEqual([["Odebrać garnitur z pralni", tomorrow, "11:30", "12:30", "7"]]);
  await proof(page, "AC4-zadanie-poprawione-w-kalendarzu");

  await page.getByRole("button", { name: "Odebrać garnitur z pralni", exact: true }).click();
  await edit.getByRole("button", { name: "Usuń zadanie" }).click();
  await expect(edit).toBeHidden();
  await expect.poll(() => fake.rows(TAB.tasks)).toEqual([]);
  await expect.poll(() => taskEvents(fake)).toEqual([]);
  expect(fake.events().map((event) => event.title)).toEqual(["Fryzjer"]);
});

test("AC9 z arkuszem: wydarzenie z telefonu trafia do „Dom” z osobą i kolorem", async ({
  page,
}) => {
  const fake = new FakeScript([]);
  await connect(page, fake, "kalendarz");
  const sheet = await openAddForm(page);
  await sheet.getByLabel("Nazwa wydarzenia").fill("Kino");
  await sheet
    .getByRole("group", { name: "Dla kogo" })
    .getByRole("button", { name: "Razem" })
    .click();
  await sheet.getByRole("group", { name: "Dzień" }).getByRole("button", { name: "Jutro" }).click();
  await sheet.getByLabel("Od", { exact: true }).selectOption("19:00");
  await sheet.getByLabel("Do", { exact: true }).selectOption("21:00");
  await sheet.getByLabel("Gdzie").fill("Multikino");
  await sheet.getByRole("button", { name: "Dodaj wydarzenie" }).click();
  await expect(sheet).toBeHidden();

  await expect
    .poll(() =>
      fake
        .events()
        .map((event) => [
          event.title,
          event.place,
          event.start.date,
          event.start.time,
          event.end.time,
          event.color,
          event.tags.mtl_who,
        ]),
    )
    .toEqual([["Kino", "Multikino", tomorrow, "19:00", "21:00", "5", "both"]]);
  await comeBackToApp(page);
  if (weekStart(tomorrow) !== weekStart(day)) {
    await page.getByRole("button", { name: "Następny tydzień" }).click();
  }
  await page
    .getByRole("group", { name: "Dzień tygodnia" })
    .getByRole("button", { name: longDate(tomorrow) })
    .click();
  await expect(page.getByRole("list", { name: "Wydarzenia dnia" })).toContainText(
    "Multikino, Wspólne",
  );
  await proof(page, "AC9-wydarzenie-w-kalendarzu-dom");
});

test("T17 AC3 z arkuszem: Cofnij po usunięciu przywraca wiersz i wydarzenie w „Dom”, Ania je widzi", async ({
  page,
  browser,
}) => {
  const fake = new FakeScript([]);
  await connect(page, fake, "zadania");
  const sheet = await openAddForm(page);
  await sheet.getByLabel("Co trzeba zrobić?").fill("Odebrać garnitur");
  await sheet.getByRole("group", { name: "Kiedy" }).getByRole("button", { name: "Jutro" }).click();
  await sheet.getByLabel("Godzina").selectOption("09:00");
  await sheet.getByRole("button", { name: "Dodaj zadanie" }).click();
  const titles = () => fake.rows(TAB.tasks).map((row) => row[1]);
  const event = [["Odebrać garnitur", tomorrow, "09:00", "10:00", "7"]];
  await expect.poll(() => taskEvents(fake)).toEqual(event);

  await page.getByRole("button", { name: "Odebrać garnitur", exact: true }).click();
  await page.getByRole("button", { name: "Usuń zadanie" }).click();
  await expect.poll(titles).toEqual([]);
  await expect.poll(() => taskEvents(fake)).toEqual([]);
  await page.locator(".undo").getByRole("button", { name: "Cofnij" }).click();
  await expect.poll(titles).toEqual(["Odebrać garnitur"]);
  await expect.poll(() => taskEvents(fake)).toEqual(event);
  await expect(page.getByRole("button", { name: "Odebrać garnitur", exact: true })).toBeVisible();

  const context = await browser.newContext();
  const ania = await context.newPage();
  await fake.install(context);
  await ania.goto("./#/zadania");
  await connectInSettings(ania, KEY_P2);
  await ania
    .getByRole("dialog", { name: "Ustawienia" })
    .getByRole("button", { name: "Zamknij" })
    .click();
  await expect(ania.getByRole("button", { name: "Odebrać garnitur", exact: true })).toBeVisible();
  await proof(ania, "T17-AC3-cofniete-u-ani");
  await context.close();
});
