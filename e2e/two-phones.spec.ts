import { expect, test, type Browser, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { comeBackToApp, connectInSettings, FakeScript, KEY_P1, KEY_P2 } from "./fake-script.ts";
import { openAddForm, openSection, openSettings, proof, waitForServiceWorker } from "./helpers.ts";

/** A second phone: its own browser storage, the same sheet. */
async function secondPhone(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  return context.newPage();
}

async function connect(page: Page, fake: FakeScript, key: string, name: string): Promise<void> {
  await fake.install(page.context());
  await page.goto("./");
  await waitForServiceWorker(page);
  await connectInSettings(page, key);
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(settings.getByText(`Połączono z arkuszem jako ${name}.`)).toBeVisible();
  await settings.getByRole("button", { name: "Zamknij" }).click();
}

async function switchMode(page: Page, name: "Tylko ja" | "We dwoje"): Promise<void> {
  await openSettings(page);
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  await settings
    .getByRole("group", { name: "Kto korzysta z aplikacji" })
    .getByRole("button", { name })
    .click();
  await settings.getByRole("button", { name: "Zamknij" }).click();
}

const setting = (fake: FakeScript, key: string) =>
  fake.rows(TAB.settings).find((row) => row[0] === key)?.[1];

test("AC10 AC11 dwa telefony: status Mateusza i tryb „Tylko ja” trafiają do arkusza i do Ani", async ({
  page,
  browser,
}) => {
  const fake = new FakeScript([]);
  await connect(page, fake, KEY_P1, "Mateusz");
  const ania = await secondPhone(browser);
  await connect(ania, fake, KEY_P2, "Ania");
  const mateuszOnAnia = ania.locator(".say.other").filter({ hasText: "Mateusz" });
  await expect(mateuszOnAnia).toBeVisible();
  await expect(mateuszOnAnia).not.toContainText("zakupach");

  const myStatus = page.getByRole("button", { name: /Zmień status$/ });
  await myStatus.click();
  const sheet = page.getByRole("dialog", { name: "Twój status" });
  await sheet.getByRole("button", { name: "Na zakupach" }).click();
  await expect(sheet).toBeHidden();
  await expect(myStatus).toHaveAccessibleName(/^Na zakupach do \d{2}:\d{2}\. Zmień status$/);
  await expect
    .poll(() => fake.rows(TAB.status).map((row) => [row[0], row[1]]))
    .toContainEqual(["Mateusz", "Na zakupach"]);
  const until = fake.rows(TAB.status).find((row) => row[0] === "Mateusz")?.[2];
  expect(String(until)).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);

  await comeBackToApp(ania);
  await expect(mateuszOnAnia).toContainText(/Mateusz: na zakupach do \d{2}:\d{2}/);
  await proof(ania, "AC10-status-mateusza-u-ani");

  await myStatus.click();
  await sheet.getByRole("button", { name: "Wróć do statusu z kalendarza" }).click();
  await expect.poll(() => fake.rows(TAB.status).find((row) => row[0] === "Mateusz")?.[1]).toBe("");
  await comeBackToApp(ania);
  await expect(mateuszOnAnia).not.toContainText("zakupach");

  await switchMode(page, "Tylko ja");
  await expect.poll(() => setting(fake, "tryb")).toBe("solo");
  await comeBackToApp(ania);
  await expect(mateuszOnAnia).toHaveCount(0);
  await expect(ania.getByRole("button", { name: /Zmień status$/ })).toBeVisible();
  await proof(ania, "AC11-ania-przejmuje-tylko-ja");

  await switchMode(page, "We dwoje");
  await expect.poll(() => setting(fake, "tryb")).toBe("para");
  await comeBackToApp(ania);
  await expect(mateuszOnAnia).toBeVisible();
  await ania.context().close();
});

test("AC12 bez zasięgu: zakup i zadanie czekają w telefonie, idą po powrocie sieci, Ania je widzi", async ({
  page,
  context,
  browser,
}) => {
  const fake = new FakeScript([]);
  await connect(page, fake, KEY_P1, "Mateusz");
  const ania = await secondPhone(browser);
  await connect(ania, fake, KEY_P2, "Ania");

  await openSection(page, "Zakupy");
  await context.setOffline(true);
  const product = page.getByRole("textbox", { name: "Nazwa produktu" });
  await product.fill("kawa");
  await product.press("Enter");
  await expect(page.getByRole("checkbox", { name: "Kawa" })).toBeVisible();
  await openSection(page, "Zadania");
  const sheet = await openAddForm(page);
  await sheet.getByLabel("Co trzeba zrobić?").fill("Umyć okna");
  await sheet.getByRole("button", { name: "Dodaj zadanie" }).click();
  await expect(page.getByRole("status")).toContainText("2 zmiany czekają");
  await proof(page, "AC12-bez-sieci-czeka");
  expect(fake.rows(TAB.shopping)).toEqual([]);

  await page.reload();
  await expect(page.getByRole("button", { name: "Umyć okna", exact: true })).toBeVisible();
  await context.setOffline(false);
  await comeBackToApp(page);
  await expect
    .poll(() => fake.rows(TAB.shopping).map((row) => [row[1], row[3], row[5]]))
    .toEqual([["Kawa", "Spiżarnia", "Mateusz"]]);
  await expect.poll(() => fake.rows(TAB.tasks).map((row) => row[1])).toEqual(["Umyć okna"]);
  await expect(page.getByRole("status").filter({ hasText: "czeka" })).toHaveCount(0);

  await comeBackToApp(ania);
  await openSection(ania, "Zakupy");
  await expect(ania.getByRole("checkbox", { name: "Kawa" })).toBeVisible();
  await openSection(ania, "Zadania");
  await expect(ania.getByRole("button", { name: "Umyć okna", exact: true })).toBeVisible();
  await proof(ania, "AC12-ania-widzi-zmiany");
  await ania.context().close();
});
