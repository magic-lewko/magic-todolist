import { expect, test, type Page } from "@playwright/test";
import { monthTitle, weekStart } from "../src/lib/calendar.ts";
import { addDays, longDate, today } from "../src/lib/dates.ts";
import { proof } from "./helpers.ts";

const week = (page: Page) => page.getByRole("group", { name: "Dzień tygodnia" });
const chips = (page: Page) => page.getByRole("group", { name: "Pokaż wydarzenia" });
const dayList = (page: Page) => page.getByRole("list", { name: "Wydarzenia dnia" });
const titles = (page: Page) => dayList(page).locator("b");
const row = (page: Page, title: string) =>
  dayList(page).getByRole("listitem").filter({ hasText: title });

/** Clicks the week arrows until the strip shows `day`, then selects it. */
async function selectDay(page: Page, day: string, shown: string): Promise<void> {
  let current = weekStart(shown);
  while (current !== weekStart(day)) {
    const forward = current < weekStart(day);
    await page
      .getByRole("button", { name: forward ? "Następny tydzień" : "Poprzedni tydzień" })
      .click();
    current = addDays(current, forward ? 7 : -7);
  }
  await week(page)
    .getByRole("button", { name: longDate(day) })
    .click();
  await expect(week(page).getByRole("button", { name: longDate(day) })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
}

test("AC8 kalendarz: pasek tygodnia ze strzałkami, filtry chowają wydarzenia, wyjazd na cały dzień", async ({
  page,
}) => {
  const day = today();
  await page.goto("./#/kalendarz");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kalendarz");
  await expect(page.locator(".screen-sub")).toHaveText(monthTitle(day));
  await expect(week(page).getByRole("button")).toHaveCount(7);
  const todayButton = week(page).getByRole("button", { name: longDate(day) });
  await expect(todayButton).toHaveAttribute("aria-pressed", "true");
  await expect(todayButton).toHaveAttribute("aria-current", "date");
  await expect(todayButton.locator(".dots i")).toHaveCount(3);
  await expect(page.getByRole("heading", { level: 2, name: longDate(day) })).toBeVisible();
  await expect(titles(page)).toHaveText([
    "Praca",
    "Praca zdalna",
    "Dentysta",
    "Siłownia",
    "Kolacja u rodziców",
  ]);
  await expect(row(page, "Praca zdalna")).toContainText("Dom, Kuba");
  await expect(row(page, "Kolacja u rodziców")).toContainText("U rodziców, Wspólne");
  await expect(dayList(page).getByRole("listitem").first()).toContainText("08:00");
  await expect(dayList(page).getByRole("listitem").first()).toContainText("Biuro, Twoje");

  await expect(chips(page).getByRole("button")).toHaveText(["Ty", "Kuba", "Razem"]);
  const kuba = chips(page).getByRole("button", { name: "Kuba" });
  await kuba.click();
  await expect(kuba).toHaveAttribute("aria-pressed", "false");
  await expect(titles(page)).toHaveText(["Praca", "Siłownia", "Kolacja u rodziców"]);
  await expect(todayButton.locator(".dots i")).toHaveCount(2);
  await proof(page, "AC8-filtr-bez-drugiej-osoby");
  await kuba.click();
  await expect(titles(page)).toHaveCount(5);

  const trip = addDays(day, 3);
  await selectDay(page, trip, day);
  await expect(dayList(page).getByRole("listitem")).toHaveCount(1);
  await expect(row(page, "Wyjazd służbowy")).toContainText("cały dzień");
  await expect(row(page, "Wyjazd służbowy")).toContainText("Kraków, Kuba");
  await proof(page, "AC8-wyjazd-caly-dzien");
  await selectDay(page, addDays(trip, 1), trip);
  await expect(row(page, "Wyjazd służbowy")).toContainText("cały dzień");

  await selectDay(page, day, addDays(trip, 1));
  const back = page.getByRole("button", { name: "Poprzedni tydzień" });
  const next = page.getByRole("button", { name: "Następny tydzień" });
  await back.click();
  await expect(back).toBeDisabled();
  await expect(
    week(page).getByRole("button", { name: longDate(addDays(day, -7)) }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".screen-sub")).toHaveText(monthTitle(addDays(day, -7)));
  for (let step = 0; step < 9; step += 1) await next.click();
  await expect(next).toBeDisabled();
  const last = addDays(day, 56);
  await expect(week(page).getByRole("button", { name: longDate(last) })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".screen-sub")).toHaveText(monthTitle(last));
  await proof(page, "AC8-strzalki-8-tygodni");
});

test("AC9 dodanie wydarzenia: Siłownia jutro o 18:00 dla obojga jest od razu w kalendarzu", async ({
  page,
}) => {
  const tomorrow = addDays(today(), 1);
  await page.goto("./#/kalendarz");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj" });
  await expect(sheet.getByRole("button", { name: "Wydarzenie", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const submit = sheet.getByRole("button", { name: "Dodaj wydarzenie" });
  await expect(submit).toBeDisabled();
  await sheet.getByLabel("Nazwa wydarzenia").fill("Siłownia");
  await expect(submit).toBeEnabled();

  const forWhom = sheet.getByRole("group", { name: "Dla kogo" });
  await expect(forWhom.getByRole("button")).toHaveText(["Ty", "Kuba", "Razem"]);
  await expect(forWhom.getByRole("button", { name: "Ty" })).toHaveAttribute("aria-pressed", "true");
  await forWhom.getByRole("button", { name: "Razem" }).click();
  const dayGroup = sheet.getByRole("group", { name: "Dzień" });
  await expect(dayGroup.getByRole("button")).toHaveText([
    "Dziś",
    "Jutro",
    "Pojutrze",
    "Inny dzień",
  ]);
  await expect(dayGroup.getByRole("button", { name: "Dziś" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dayGroup.getByRole("button", { name: "Inny dzień" }).click();
  const date = sheet.getByLabel("Data", { exact: true });
  await expect(date).toHaveAttribute("min", addDays(today(), -7));
  await expect(date).toHaveAttribute("max", addDays(today(), 56));
  await dayGroup.getByRole("button", { name: "Jutro" }).click();
  await expect(date).toBeHidden();

  const from = sheet.getByLabel("Od", { exact: true });
  const to = sheet.getByLabel("Do", { exact: true });
  await expect(from).toHaveValue("18:00");
  await expect(to).toHaveValue("19:00");
  await from.selectOption("19:30");
  await expect(to).toHaveValue("20:30");
  await from.selectOption("18:00");
  await to.selectOption("19:00");
  await sheet.getByLabel("Gdzie").fill("Klub fitness");
  await proof(page, "AC9-formularz");
  await submit.click();

  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/kalendarz$/);
  await expect(week(page).getByRole("button", { name: longDate(tomorrow) })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(titles(page)).toHaveText(["Praca", "Kurier z meblami", "Siłownia"]);
  await expect(row(page, "Siłownia")).toContainText("18:00");
  await expect(row(page, "Siłownia")).toContainText("19:00");
  await expect(row(page, "Siłownia")).toContainText("Klub fitness, Wspólne");
  await proof(page, "AC9-wydarzenie-jutro");

  await page.reload();
  await selectDay(page, tomorrow, today());
  await expect(row(page, "Siłownia")).toContainText("Klub fitness, Wspólne");
});

test("AC11 tryb Tylko ja: w Kalendarzu znika filtr i wydarzenia drugiej osoby, po powrocie wracają", async ({
  page,
}) => {
  await page.goto("./#/kalendarz");
  await expect(chips(page).getByRole("button")).toHaveText(["Ty", "Kuba", "Razem"]);
  await expect(titles(page)).toHaveCount(5);

  await page.getByRole("button", { name: "Ustawienia" }).click();
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  const mode = settings.getByRole("group", { name: "Kto korzysta z aplikacji" });
  await expect(mode.getByRole("button")).toHaveText(["Tylko ja", "We dwoje"]);
  await expect(mode.getByRole("button", { name: "We dwoje" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    settings.getByText("Druga osoba: Kuba. „Tylko ja” ukrywa jej dane, ale ich nie usuwa."),
  ).toBeVisible();
  await mode.getByRole("button", { name: "Tylko ja" }).click();
  await expect(mode.getByRole("button", { name: "Tylko ja" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(settings.getByText(/^Bez statusu drugiej osoby/)).toBeVisible();
  await proof(page, "AC11-ustawienia-tylko-ja");
  await settings.getByRole("button", { name: "Zamknij" }).click();

  await expect(chips(page).getByRole("button")).toHaveText(["Ty", "Razem"]);
  await expect(titles(page)).toHaveText(["Praca", "Siłownia", "Kolacja u rodziców"]);
  await expect(
    week(page)
      .getByRole("button", { name: longDate(today()) })
      .locator(".dots i"),
  ).toHaveCount(2);
  await proof(page, "AC11-kalendarz-tylko-ja");
  await page.reload();
  await expect(chips(page).getByRole("button")).toHaveText(["Ty", "Razem"]);

  await page.getByRole("button", { name: "Ustawienia" }).click();
  await mode.getByRole("button", { name: "We dwoje" }).click();
  await expect(settings.getByText(/^Druga osoba: Kuba/)).toBeVisible();
  await settings.getByRole("button", { name: "Zamknij" }).click();
  await expect(chips(page).getByRole("button")).toHaveText(["Ty", "Kuba", "Razem"]);
  await expect(titles(page)).toHaveCount(5);
  await proof(page, "AC11-kalendarz-we-dwoje");
});
