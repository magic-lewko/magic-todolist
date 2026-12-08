import { expect, test, type Browser, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { comeBackToApp, connectInSettings, FakeScript, KEY_P1, KEY_P2 } from "./fake-script.ts";
import { proof, waitForServiceWorker } from "./helpers.ts";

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
  await page.getByRole("button", { name: "Ustawienia" }).click();
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  await settings
    .getByRole("group", { name: "Kto korzysta z aplikacji" })
    .getByRole("button", { name })
    .click();
  await settings.getByRole("button", { name: "Zamknij" }).click();
}

const tab = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Sekcje aplikacji" }).getByRole("link", { name });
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
  const mateuszOnAnia = ania.getByRole("group", { name: "Status: Mateusz" });
  await expect(mateuszOnAnia).toContainText("Nic w kalendarzu");

  await page.getByRole("button", { name: /^Twój status:/ }).click();
  const sheet = page.getByRole("dialog", { name: "Twój status" });
  await sheet.getByRole("button", { name: "Na zakupach" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: "Twój status: Na zakupach. Zmień" })).toBeVisible();
  await expect
    .poll(() => fake.rows(TAB.status).map((row) => [row[0], row[1]]))
    .toContainEqual(["Mateusz", "Na zakupach"]);
  const until = fake.rows(TAB.status).find((row) => row[0] === "Mateusz")?.[2];
  expect(String(until)).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);

  await comeBackToApp(ania);
  await expect(mateuszOnAnia).toContainText("Na zakupach");
  await proof(ania, "AC10-status-mateusza-u-ani");

  await page.getByRole("button", { name: "Twój status: Na zakupach. Zmień" }).click();
  await sheet.getByRole("button", { name: "Wróć do statusu z kalendarza" }).click();
  await expect.poll(() => fake.rows(TAB.status).find((row) => row[0] === "Mateusz")?.[1]).toBe("");
  await comeBackToApp(ania);
  await expect(mateuszOnAnia).toContainText("Nic w kalendarzu");

  await switchMode(page, "Tylko ja");
  await expect.poll(() => setting(fake, "tryb")).toBe("solo");
  await comeBackToApp(ania);
  await expect(mateuszOnAnia).toHaveCount(0);
  await expect(ania.getByRole("img", { name: "Twój plan dnia, od 6 do 24" })).toBeVisible();
  await proof(ania, "AC11-ania-przejmuje-tylko-ja");

  await switchMode(page, "We dwoje");
  await expect.poll(() => setting(fake, "tryb")).toBe("para");
  await comeBackToApp(ania);
  await expect(mateuszOnAnia).toBeVisible();
  await ania.context().close();
});

test("AC12 bez zasięgu: zakup i obowiązek czekają w telefonie, idą po powrocie sieci, Ania je widzi", async ({
  page,
  context,
  browser,
}) => {
  const fake = new FakeScript([]);
  await connect(page, fake, KEY_P1, "Mateusz");
  const ania = await secondPhone(browser);
  await connect(ania, fake, KEY_P2, "Ania");

  await tab(page, "Zakupy").click();
  await context.setOffline(true);
  await page.getByPlaceholder("Dodaj produkt, np. ser żółty").fill("kawa");
  await page.getByPlaceholder("Dodaj produkt, np. ser żółty").press("Enter");
  await expect(page.getByRole("checkbox", { name: "Kawa" })).toBeVisible();
  await tab(page, "Obowiązki").click();
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await sheet.getByLabel("Nazwa").fill("Umyć okna");
  await sheet.getByRole("button", { name: "Dodaj obowiązek" }).click();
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
  await expect.poll(() => fake.rows(TAB.chores).map((row) => row[1])).toEqual(["Umyć okna"]);
  await expect(page.getByRole("status").filter({ hasText: "czeka" })).toHaveCount(0);

  await comeBackToApp(ania);
  await tab(ania, "Zakupy").click();
  await expect(ania.getByRole("checkbox", { name: "Kawa" })).toBeVisible();
  await expect(ania.getByRole("img", { name: "Dodane przez: Mateusz" })).toBeVisible();
  await tab(ania, "Obowiązki").click();
  await expect(ania.getByRole("button", { name: "Umyć okna", exact: true })).toBeVisible();
  await proof(ania, "AC12-ania-widzi-zmiany");
  await ania.context().close();
});
