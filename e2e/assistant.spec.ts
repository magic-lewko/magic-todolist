import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { comeBackToApp, connectInSettings, FakeScript, KEY_P1, KEY_P2 } from "./fake-script.ts";
import { proof, waitForServiceWorker } from "./helpers.ts";

/** T18: the Asystent (Claude) as a third "person": jobs, Czekam na, results, the tile on Dziś. */

const MESSAGE =
  "Dzień dobry, w kuchni cieknie kran przy baterii. Czy da się jutro między 8 a 10? Adres podam w odpowiedzi. Dziękuję!";

const quickSheet = (page: Page) => page.getByRole("dialog", { name: "Dodaj", exact: true });
const taskSheet = (page: Page) => page.getByRole("dialog", { name: "Zadanie", exact: true });
const chips = (page: Page) => page.getByRole("group", { name: "Pokaż zadania" });
const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const rowOf = (scope: Locator, title: string) =>
  scope.getByRole("listitem").filter({ hasText: title });
const pressed = (button: Locator) => expect(button).toHaveAttribute("aria-pressed", "true");

async function openWaiting(page: Page): Promise<void> {
  await page.goto("./#/zadania");
  await chips(page).getByRole("button", { name: "Czekam na" }).click();
}

test("T18 AC1 Dodaj: „znajdź…” trafia do Asystenta, przycisk „Zleć Asystentowi”, w Zadaniach „czeka”", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = quickSheet(page);
  await sheet.getByRole("textbox", { name: "Co dodać?" }).fill("znajdź elektryka do gniazdka");
  await expect(sheet.locator(".guess")).toHaveText("Znajdź elektryka do gniazdka, zrobi Asystent");
  await expect(sheet.locator(".guess .dot")).toHaveClass(/\basst\b/);
  await pressed(sheet.getByRole("group", { name: "Typ" }).getByRole("button", { name: "Zadanie" }));
  await pressed(
    sheet.getByRole("group", { name: "Kto" }).getByRole("button", { name: "Asystent" }),
  );
  await proof(page, "T18-AC1-zlecenie");
  await sheet.getByRole("button", { name: "Zleć Asystentowi" }).click();
  await expect(sheet.locator(".added")).toHaveText(
    "Zlecono Asystentowi: Znajdź elektryka do gniazdka",
  );
  await page.keyboard.press("Escape");

  await openWaiting(page);
  const row = rowOf(region(page, "Asystent"), "Znajdź elektryka do gniazdka");
  await expect(row.locator(".meta")).toHaveText("czeka");
  await expect(row.getByRole("checkbox")).toHaveAccessibleDescription("Asystent");
  await expect(row.getByRole("img", { name: "w kalendarzu" })).toHaveCount(0);
  await proof(page, "T18-AC1-czeka");
});

test("T18 AC2 AC3 Czekam na: Asystent i Kuba, wynik z listą i gotową wiadomością do skopiowania", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openWaiting(page);
  await expect(page.locator(".screen-header .kicker")).toHaveText("5 czeka");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
    "Asystent",
    "Kuba",
  ]);
  const helper = region(page, "Asystent");
  await expect(rowOf(helper, "Znaleźć hydraulika do kranu").locator(".meta")).toHaveText("gotowe");
  await expect(rowOf(helper, "Porównać ceny ferii w lutym").locator(".meta")).toHaveText("czeka");
  await proof(page, "T18-AC2-czekam-na");

  await helper.getByRole("button", { name: "Znaleźć hydraulika do kranu" }).click();
  const sheet = taskSheet(page);
  await pressed(
    sheet.getByRole("group", { name: "Dla kogo" }).getByRole("button", { name: "Asystent" }),
  );
  await expect(sheet.getByLabel("Godzina")).toHaveCount(0);
  const result = sheet.getByRole("region", { name: "Od Asystenta" });
  await expect(result.getByRole("listitem")).toHaveCount(3);
  await expect(result.getByRole("listitem").first()).toHaveText(
    /Hydro-Serwis Nowak\s*4,9 \(212 opinii\) · 2,1 km · od 150 zł/,
  );
  await expect(result.getByText(MESSAGE)).toBeVisible();
  await result.getByRole("button", { name: "Kopiuj wiadomość" }).click();
  await expect(result.getByRole("button", { name: "Skopiowano" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(MESSAGE);
  await proof(page, "T18-AC3-wynik");
  await page.keyboard.press("Escape");

  await helper.getByRole("button", { name: "Porównać ceny ferii w lutym" }).click();
  await expect(taskSheet(page).getByText(/^Czeka na Asystenta\./)).toBeVisible();
});

test("T18 AC4 Dziś: zadań Asystenta nie ma na liście, kafelek „Asystent 2 gotowe” otwiera Czekam na", async ({
  page,
}) => {
  await page.goto("./");
  const list = page.getByRole("list", { name: "Do zrobienia" });
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(list).not.toContainText("Znaleźć hydraulika");
  const tile = page.getByRole("button", { name: "Asystent 2 gotowe" });
  await expect(tile).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: /Zakupy/ })).toBeVisible();
  await proof(page, "T18-AC4-kafelek");
  await tile.click();
  await expect(page).toHaveURL(/#\/zadania$/);
  await pressed(chips(page).getByRole("button", { name: "Czekam na" }));
  await expect(region(page, "Asystent")).toBeVisible();
  await proof(page, "T18-AC4-czekam-na");
});

async function connect(page: Page, fake: FakeScript, key: string, name: string): Promise<void> {
  await fake.install(page.context());
  await page.goto("./");
  await waitForServiceWorker(page);
  await connectInSettings(page, key);
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(settings.getByText(`Połączono z arkuszem jako ${name}.`)).toBeVisible();
  await settings.getByRole("button", { name: "Zamknij" }).click();
}

async function secondPhone(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  return context.newPage();
}

test("T18 AC5 arkusz: zlecenie ma „Asystent” bez wydarzenia, wynik od Claude'a widać na obu telefonach", async ({
  page,
  browser,
}) => {
  const fake = new FakeScript([]);
  await connect(page, fake, KEY_P1, "Mateusz");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = quickSheet(page);
  await sheet.getByRole("textbox", { name: "Co dodać?" }).fill("znajdź hydraulika jutro");
  await sheet.getByRole("button", { name: "Zleć Asystentowi" }).click();
  await expect
    .poll(() => fake.rows(TAB.tasks).map((row) => row.slice(1, 7)))
    .toEqual([["Znajdź hydraulika", "Asystent", expect.any(String), "", "do zrobienia", ""]]);
  expect(fake.events()).toEqual([]);
  await page.keyboard.press("Escape");

  const tab = fake.services.book.tab(TAB.tasks);
  if (!tab) throw new Error("no Zadania tab");
  tab.setCell(0, tab.header.indexOf("wynik"), "Hydro-Serwis · 4,9 · od 150 zł");
  tab.setCell(0, tab.header.indexOf("wiadomosc"), MESSAGE);

  await comeBackToApp(page);
  await openWaiting(page);
  await expect(rowOf(region(page, "Asystent"), "Znajdź hydraulika").locator(".meta")).toHaveText(
    "gotowe",
  );
  await proof(page, "T18-AC5-mateusz");

  const ania = await secondPhone(browser);
  await connect(ania, fake, KEY_P2, "Ania");
  await openWaiting(ania);
  await region(ania, "Asystent").getByRole("button", { name: "Znajdź hydraulika" }).click();
  const result = taskSheet(ania).getByRole("region", { name: "Od Asystenta" });
  await expect(result.getByRole("listitem")).toHaveText([/Hydro-Serwis\s*4,9 · od 150 zł/]);
  await expect(result.getByText(MESSAGE)).toBeVisible();
  await proof(ania, "T18-AC5-ania");
  await ania.context().close();
});
