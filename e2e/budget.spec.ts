import { expect, test, type Page } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { toIsoDate } from "../src/lib/dates.ts";
import { connectInSettings, FakeScript, KEY_P1 } from "./fake-script.ts";
import { openAddForm, openSection, proof } from "./helpers.ts";

const NBSP = String.fromCharCode(160);
const zl = (amount: string) => `${amount}${NBSP}zł`;

async function openBudget(page: Page): Promise<void> {
  await openSection(page, "Budżet");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Budżet");
}

/** The expenses are one tap away, behind "6 wydatków w grudniu" (T11). */
async function openExpenses(page: Page): Promise<void> {
  const link = page.getByRole("button", { name: / wydat(ek|ki|ków) w / });
  await expect(link).toHaveAttribute("aria-expanded", "false");
  await link.click();
  await expect(link).toHaveAttribute("aria-expanded", "true");
}

async function connected(page: Page, fake: FakeScript): Promise<void> {
  await fake.install(page.context());
  await page.goto("./");
  await connectInSettings(page, KEY_P1);
  const dialog = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(dialog.getByText("Połączono z arkuszem jako Mateusz.")).toBeVisible();
  await dialog.getByRole("button", { name: "Zamknij" }).click();
}

test("T8 AC1 Więcej -> Budżet: miesiąc, ile zostało, kto płacił, kategorie i wydatki po dniach", async ({
  page,
}) => {
  await page.goto("./");
  await openBudget(page);
  const month = page.getByRole("region", { name: "Ten miesiąc" });
  await expect(month).toContainText("zostało z");
  await expect(month.getByRole("list", { name: "Kto płacił" })).toContainText("Ola");
  await expect(month.getByRole("list", { name: "Kto płacił" })).toContainText("Kuba");
  const categories = page.getByRole("region", { name: "Kategorie" });
  await expect(categories).toContainText("Jedzenie");
  await expect(categories).toContainText(`z 2${NBSP}000`);
  await expect(page.getByRole("button", { name: /Apteka/ })).toBeHidden();
  await openExpenses(page);
  await expect(page.getByRole("button", { name: /Apteka/ })).toContainText(zl("45,90"));
  await expect(page.getByRole("button", { name: "Następny miesiąc" })).toBeDisabled();
  await proof(page, "T8-AC1-budzet");
});

test("T8 AC2 wydatek z plusa trafia do zakładki Wydatki, a wpisany w arkuszu widać w aplikacji", async ({
  page,
}) => {
  const fake = new FakeScript([]);
  const day = toIsoDate(new Date());
  fake.services.book
    .tab(TAB.expenses)
    ?.append(["", day, "12,50", "Jedzenie", "Piekarnia", "Ania", ""]);
  await connected(page, fake);
  await openBudget(page);
  await openExpenses(page);
  await expect(page.getByRole("button", { name: /Piekarnia/ })).toContainText(zl("12,50"));
  const sheet = await openAddForm(page);
  await sheet.getByLabel("Kwota").fill("45,9");
  await sheet.getByRole("button", { name: "Zdrowie" }).click();
  await sheet.getByLabel(/Na co/).fill("Apteka");
  await sheet.getByRole("button", { name: "Ania", exact: true }).click();
  await sheet.getByRole("button", { name: "Dodaj wydatek" }).click();
  await expect(page.getByRole("button", { name: /Apteka/ })).toContainText(zl("45,90"));
  await expect(page.getByRole("region", { name: "Ten miesiąc" })).toContainText(
    `wydane ${zl("58,40")}`,
  );
  await expect
    .poll(() => fake.rows(TAB.expenses).map((row) => row.slice(1, 7).join("|")))
    .toContain(`${day}|45,90|Zdrowie|Apteka|Ania|Mateusz`);
  await page.getByRole("button", { name: /Apteka/ }).scrollIntoViewIfNeeded();
  await proof(page, "T8-AC2-wydatek-w-arkuszu");
});

test("T8 AC3 limity: zmiana limitu i nowa kategoria zapisują się w Ustawieniach arkusza", async ({
  page,
}) => {
  const fake = new FakeScript([]);
  await connected(page, fake);
  await openBudget(page);
  await page.getByRole("button", { name: "Limity" }).click();
  const sheet = page.getByRole("dialog", { name: "Limity budżetu" });
  await sheet.getByLabel("Limit: Jedzenie").fill("2500");
  await sheet.getByLabel("Usuń kategorię Ubrania").click();
  await sheet.getByLabel("Nowa kategoria").fill("wakacje");
  await sheet.getByRole("button", { name: "Dodaj", exact: true }).click();
  await sheet.getByRole("button", { name: "Zapisz limity" }).click();
  const categories = page.getByRole("region", { name: "Kategorie" });
  await expect(categories).toContainText("Wakacje");
  await expect(categories).not.toContainText("Ubrania");
  await expect(categories).toContainText(`z 2${NBSP}500`);
  await expect
    .poll(() => fake.rows(TAB.settings).find((row) => row[0] === "budzet")?.[1])
    .toBe(
      "Jedzenie 2500, Dom 500, Rachunki 1000, Transport 500, Zdrowie 300, Rozrywka 400, Inne 300, Wakacje",
    );
  await categories.getByText("Wakacje").scrollIntoViewIfNeeded();
  await proof(page, "T8-AC3-limity");
});

test("T8 AC4 poprzedni miesiąc pokazuje swoje wydatki, a wydatek można poprawić i usunąć", async ({
  page,
}) => {
  page.on("dialog", (dialog) => void dialog.accept());
  const fake = new FakeScript([]);
  const now = new Date();
  const lastMonth = toIsoDate(new Date(now.getFullYear(), now.getMonth() - 1, 15));
  const day = toIsoDate(now);
  const expenses = fake.services.book.tab(TAB.expenses);
  expenses?.append(["w-1", lastMonth, "300", "Rachunki", "Gaz", "Mateusz", "Mateusz"]);
  expenses?.append(["w-2", day, "20", "Inne", "Parking", "Mateusz", "Mateusz"]);
  await connected(page, fake);
  await openBudget(page);
  await openExpenses(page);
  await expect(page.getByRole("button", { name: /Gaz/ })).toBeHidden();
  await page.getByRole("button", { name: "Poprzedni miesiąc" }).click();
  await expect(page.getByRole("button", { name: /Gaz/ })).toContainText(zl("300"));
  await page.getByRole("button", { name: "Następny miesiąc" }).click();
  await page.getByRole("button", { name: /Parking/ }).click();
  const sheet = page.getByRole("dialog", { name: "Wydatek" });
  await sheet.getByLabel("Kwota").fill("25");
  await sheet.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByRole("button", { name: /Parking/ })).toContainText(zl("25"));
  await expect.poll(() => fake.rows(TAB.expenses).find((row) => row[0] === "w-2")?.[2]).toBe("25");
  await page.getByRole("button", { name: /Parking/ }).click();
  await page.getByRole("dialog", { name: "Wydatek" }).getByRole("button", { name: "Usuń" }).click();
  await expect(page.getByRole("button", { name: /Parking/ })).toBeHidden();
  await expect.poll(() => fake.rows(TAB.expenses).map((row) => row[0])).toEqual(["w-1"]);
  await proof(page, "T8-AC4-miesiace-poprawa-usuwanie");
});
