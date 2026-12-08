import { expect, test, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { weekStart } from "../src/lib/calendar.ts";
import { addDays, longDate, today } from "../src/lib/dates.ts";
import {
  comeBackToApp,
  connectInSettings,
  FakeScript,
  KEY_P1,
  PARTNER_EMAIL,
} from "./fake-script.ts";
import { proof } from "./helpers.ts";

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

  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await sheet.getByRole("button", { name: "Zadanie", exact: true }).click();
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

  await page
    .getByRole("navigation", { name: "Sekcje aplikacji" })
    .getByRole("link", { name: "Zadania" })
    .click();
  await page.getByRole("button", { name: "Odebrać garnitur", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Zadanie" });
  await edit.getByLabel("Co trzeba zrobić?").fill("Odebrać garnitur z pralni");
  await edit.getByLabel("Godzina").selectOption("11:30");
  await edit.getByRole("button", { name: "Zapisz" }).click();
  await expect(edit).toBeHidden();
  await expect
    .poll(() => taskEvents(fake))
    .toEqual([["Odebrać garnitur z pralni", tomorrow, "11:30", "12:30", "7"]]);
  await proof(page, "AC4-zadanie-poprawione-w-kalendarzu");

  page.once("dialog", (question) => void question.accept());
  await page.getByRole("button", { name: "Odebrać garnitur z pralni", exact: true }).click();
  await edit.getByRole("button", { name: "Usuń" }).click();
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
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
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

test("AC6 AC7 z arkuszem: obowiązek dodany i zrobiony, termin i kolej w arkuszu", async ({
  page,
}) => {
  const fake = new FakeScript([]);
  await connect(page, fake, "obowiazki");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await sheet.getByLabel("Nazwa").fill("Umyć okna");
  await sheet.getByRole("button", { name: "Co 2 tygodnie" }).click();
  await sheet.getByRole("button", { name: "Dodaj obowiązek" }).click();
  await expect(sheet).toBeHidden();
  const choreRows = () => fake.rows(TAB.chores).map((row) => row.slice(1).map(String));
  await expect.poll(choreRows).toEqual([["Umyć okna", "14", "", "", "Mateusz", ""]]);

  await page.getByRole("button", { name: "Zrobione: Umyć okna" }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toContainText("kolej: Ania");
  await expect
    .poll(choreRows)
    .toEqual([["Umyć okna", "14", day, "Mateusz", "Ania", addDays(day, 14)]]);
  expect(fake.rows(TAB.history).map((entry) => entry[2])).toHaveLength(2);
  await proof(page, "AC6-arkusz-obowiazek-zrobiony");
});
