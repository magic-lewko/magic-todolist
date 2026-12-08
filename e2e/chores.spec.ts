import { expect, test, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

const choreList = (page: Page) => page.getByRole("list", { name: "Obowiązki", exact: true });
const choreRow = (page: Page, name: string) =>
  choreList(page)
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name, exact: true }) });
const names = (page: Page) => choreList(page).locator("li .name");

test("AC6 obowiązki: od najpilniejszego, Zrobione przekazuje kolej i liczy termin od nowa", async ({
  page,
}) => {
  await page.goto("./#/obowiazki");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Obowiązki");
  await expect(page.locator(".screen-sub")).toHaveText("Twoja kolej: 3 w ciągu 2 dni");
  await expect(names(page)).toHaveText([
    "Umyć lodówkę",
    "Wynieść śmieci",
    "Pranie ręczników i pościeli",
    "Podlać kwiaty",
    "Odkurzanie mieszkania",
    "Wymienić filtr w dzbanku",
  ]);
  await expect(choreRow(page, "Umyć lodówkę")).toContainText("Zaległe 6 dni");
  await expect(choreRow(page, "Umyć lodówkę")).toContainText("kolej: Kuba");
  await expect(choreRow(page, "Umyć lodówkę")).toContainText("co miesiąc");
  await expect(choreRow(page, "Odkurzanie mieszkania")).toContainText("Za 2 dni");
  const trash = choreRow(page, "Wynieść śmieci");
  await expect(trash).toContainText("Dziś");
  await expect(trash).toContainText("kolej: Twoja");
  await expect(trash).toContainText("co tydzień");
  await expect(
    page.getByText("Po kliknięciu „Zrobione” kolej przechodzi na drugą osobę"),
  ).toBeVisible();
  await proof(page, "AC6-obowiazki-przed");

  await page.getByRole("button", { name: "Zrobione: Wynieść śmieci" }).click();
  await expect(names(page)).toHaveText([
    "Umyć lodówkę",
    "Pranie ręczników i pościeli",
    "Podlać kwiaty",
    "Odkurzanie mieszkania",
    "Wynieść śmieci",
    "Wymienić filtr w dzbanku",
  ]);
  await expect(trash).toContainText("Za 7 dni");
  await expect(trash).toContainText("kolej: Kuba");
  await expect(page.locator(".screen-sub")).toHaveText("Twoja kolej: 2 w ciągu 2 dni");
  await proof(page, "AC6-zrobione");

  await page.reload();
  await expect(trash).toContainText("Za 7 dni");
  await expect(trash).toContainText("kolej: Kuba");
});

test("AC7 obowiązek: dodanie z plusa, poprawienie i usunięcie z pytaniem", async ({ page }) => {
  await page.goto("./#/obowiazki");
  await page.getByRole("button", { name: "Dodaj" }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj" });
  await expect(sheet.getByRole("button", { name: "Obowiązek", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const add = sheet.getByRole("button", { name: "Dodaj obowiązek" });
  await expect(add).toBeDisabled();
  await sheet.getByLabel("Nazwa").fill("Umyć okna");
  await sheet.getByRole("button", { name: "Co 2 tygodnie" }).click();
  await expect(sheet.getByLabel("Inna liczba dni")).toHaveValue("14");
  await sheet
    .getByRole("group", { name: "Czyja kolej" })
    .getByRole("button", { name: "Kuba" })
    .click();
  await proof(page, "AC7-formularz-dodawania");
  await add.click();
  await expect(sheet).toBeHidden();

  const added = choreRow(page, "Umyć okna");
  await expect(added).toContainText("Dziś");
  await expect(added).toContainText("kolej: Kuba");
  await expect(added).toContainText("co 2 tygodnie");
  await expect(names(page)).toHaveCount(7);
  await expect(page.locator(".screen-sub")).toHaveText("Twoja kolej: 3 w ciągu 2 dni");
  await proof(page, "AC7-dodany");

  await page.getByRole("button", { name: "Umyć okna", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Obowiązek" });
  await expect(edit.getByLabel("Nazwa")).toHaveValue("Umyć okna");
  await expect(edit.getByRole("button", { name: "Co 2 tygodnie" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await edit.getByLabel("Nazwa").fill("Umyć okna w salonie");
  await edit.getByLabel("Inna liczba dni").fill("0");
  await expect(edit.getByText("Wpisz liczbę dni od 1 do 365.")).toBeVisible();
  await expect(edit.getByRole("button", { name: "Zapisz" })).toBeDisabled();
  await edit.getByLabel("Inna liczba dni").fill("10");
  await expect(edit.getByRole("button", { name: "Co 2 tygodnie" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await edit
    .getByRole("group", { name: "Czyja kolej" })
    .getByRole("button", { name: "Ty" })
    .click();
  await proof(page, "AC7-formularz-edycji");
  await edit.getByRole("button", { name: "Zapisz" }).click();
  await expect(edit).toBeHidden();

  const changed = choreRow(page, "Umyć okna w salonie");
  await expect(changed).toContainText("co 10 dni");
  await expect(changed).toContainText("kolej: Twoja");
  await expect(page.locator(".screen-sub")).toHaveText("Twoja kolej: 4 w ciągu 2 dni");
  await proof(page, "AC7-zmieniony");

  let question = "";
  page.once("dialog", (dialog) => {
    question = dialog.message();
    void dialog.dismiss();
  });
  await page.getByRole("button", { name: "Umyć okna w salonie", exact: true }).click();
  await edit.getByRole("button", { name: "Usuń" }).click();
  expect(question).toBe("Usunąć obowiązek „Umyć okna w salonie”?");
  await expect(edit).toBeVisible();
  page.once("dialog", (dialog) => void dialog.accept());
  await edit.getByRole("button", { name: "Usuń" }).click();
  await expect(edit).toBeHidden();
  await expect(changed).toHaveCount(0);
  await expect(names(page)).toHaveCount(6);
  await expect(page.locator(".screen-sub")).toHaveText("Twoja kolej: 3 w ciągu 2 dni");
  await proof(page, "AC7-usuniety");
});
