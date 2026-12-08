import { expect, test, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

/** A time of today on this computer; the browser uses the same time zone. */
function todayAt(hours: number, minutes: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
}

const myCard = (page: Page, title: string) =>
  page.getByRole("button", { name: `Twój status: ${title}. Zmień` });
const partnerCard = (page: Page) => page.getByRole("group", { name: "Status: Kuba" });

test("AC1 Dziś: status obojga, oś dnia, Na dziś, obowiązki i karta zakupów", async ({ page }) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");

  await expect(page.locator(".screen-sub")).toHaveText("Dzień dobry");
  await expect(page.getByRole("heading", { level: 2, name: "Teraz" })).toBeVisible();
  await expect(page.getByText("14:20", { exact: true })).toBeVisible();
  await expect(myCard(page, "Praca")).toContainText("Biuro");
  await expect(myCard(page, "Praca")).toContainText("do 16:30");
  await expect(myCard(page, "Praca")).toContainText("z kalendarza");
  await expect(partnerCard(page)).toContainText("Praca zdalna");
  await expect(partnerCard(page)).toContainText("do 15:00");

  const plan = page.getByRole("img", { name: "Plan dnia obojga, od 6 do 24" });
  await expect(plan.locator(".lane")).toHaveCount(2);
  await expect(plan.locator(".lane").first().locator("[title]")).toHaveCount(3);
  await expect(plan.locator('[title="Praca 08:00-16:30"]')).toHaveText("Praca");
  await expect(plan.locator('[title="Dentysta 15:30-16:30"]')).toBeVisible();
  await expect(plan.locator('[title="Kolacja u rodziców 19:30-21:30"]')).toHaveCount(2);
  await expect(plan.locator(".nowline")).toBeVisible();

  const dueToday = page.getByRole("list", { name: "Na dziś", exact: true });
  await expect(dueToday.getByRole("listitem")).toHaveText([
    /Zapłacić rachunek za prąd.*zaległe/,
    /Odebrać paczkę z paczkomatu/,
    /Zadzwonić do hydraulika w sprawie kranu/,
  ]);
  await proof(page, "AC1-dzis-teraz-i-os-dnia");

  const chores = page.getByRole("list", { name: "Obowiązki na dziś" });
  await expect(chores.getByRole("listitem")).toHaveCount(2);
  await expect(chores.getByRole("listitem").first()).toContainText("Umyć lodówkę");
  await expect(chores.getByRole("listitem").first()).toContainText("Zaległe 6 dni");
  const shop = page.getByRole("link", { name: /7 rzeczy do kupienia/ });
  await expect(shop).toContainText("Pomidory, Banany, Chleb żytni, Mleko i więcej");
  await shop.scrollIntoViewIfNeeded();
  await proof(page, "AC1-dzis-obowiazki-i-zakupy");

  await chores.getByRole("button", { name: "Zrobione: Wynieść śmieci" }).click();
  await expect(chores.getByRole("listitem")).toHaveCount(1);
  await expect(chores).not.toContainText("Wynieść śmieci");

  await page.clock.fastForward("03:45:00");
  await expect(page.locator(".screen-sub")).toHaveText("Dobry wieczór");
  await expect(page.getByText("18:05", { exact: true })).toBeVisible();
  await expect(myCard(page, "Siłownia")).toContainText("do 19:15");
  await expect(partnerCard(page)).toContainText("Nic w kalendarzu");
  await expect(partnerCard(page)).toContainText("do 19:30");
  await expect(partnerCard(page)).toContainText("potem: Kolacja u rodziców");
  await page.clock.fastForward("01:55:00");
  await expect(myCard(page, "Kolacja u rodziców")).toContainText("z kalendarza, wspólne");
  await expect(partnerCard(page)).toContainText("z kalendarza, wspólne");
  await page.evaluate(() => window.scrollTo(0, 0));
  await proof(page, "AC1-dzis-wieczorem");

  await shop.click();
  await expect(page).toHaveURL(/#\/zakupy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
});

test("AC10 status Teraz: ręczny na godzinę, powrót do kalendarza i wygaśnięcie", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  const sheet = page.getByRole("dialog", { name: "Twój status" });

  await myCard(page, "Praca").click();
  await expect(sheet.getByText("Tu możesz go nadpisać na godzinę.")).toBeVisible();
  await expect(sheet.getByRole("button")).toHaveText([
    "W drodze do domu",
    "Na zakupach",
    "Nie przeszkadzać",
    "U lekarza",
    "Śpię",
  ]);
  await sheet.getByRole("button", { name: "Na zakupach" }).click();
  await expect(sheet).toBeHidden();
  await expect(myCard(page, "Na zakupach")).toContainText("do 15:20");
  await expect(myCard(page, "Na zakupach")).toContainText("ustawione ręcznie");
  await expect(partnerCard(page)).toContainText("Praca zdalna");
  await proof(page, "AC10-status-reczny");

  await myCard(page, "Na zakupach").click();
  const back = sheet.getByRole("button", { name: "Wróć do statusu z kalendarza" });
  await expect(back).toBeVisible();
  await proof(page, "AC10-arkusz-statusu");
  await back.click();
  await expect(myCard(page, "Praca")).toContainText("z kalendarza");
  await myCard(page, "Praca").click();
  await expect(back).toBeHidden();
  await sheet.getByRole("button", { name: "U lekarza" }).click();
  await expect(myCard(page, "U lekarza")).toContainText("ustawione ręcznie");

  await page.reload();
  await expect(myCard(page, "U lekarza")).toContainText("do 15:20");
  await page.clock.fastForward("01:00:00");
  await expect(myCard(page, "Praca")).toContainText("do 16:30");
  await expect(myCard(page, "Praca")).toContainText("z kalendarza");
  await proof(page, "AC10-status-wraca-po-godzinie");
});
