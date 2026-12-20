import { expect, test } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import {
  BAD_KEY,
  comeBackToApp,
  connectInSettings,
  FakeScript,
  KEY_P1,
  KEY_P2,
  linkFor,
  taskRow,
} from "./fake-script.ts";
import { openSection, openSettings, proof } from "./helpers.ts";

const DEMO_NOTE = "Tryb demo: przykładowe dane, nic nie trafia do Google.";
const BAD_LINK = "Ten link nie działa. Weź nowy z arkusza: menu Dom, Linki do telefonów.";

test("AC1 połączenie: link wklejony w Ustawieniach łączy z arkuszem, klucz nie zostaje w adresie", async ({
  page,
  context,
}) => {
  const fake = new FakeScript([
    taskRow("t-1", "Naprawić kran"),
    taskRow("t-2", "Rachunek za prąd"),
  ]);
  await fake.install(context);
  await page.goto("./");
  await expect(page.getByText(DEMO_NOTE)).toBeVisible();
  await connectInSettings(page, KEY_P1);
  const dialog = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(dialog.getByText("Połączono z arkuszem jako Mateusz.")).toBeVisible();
  await dialog.getByRole("button", { name: "Zamknij" }).click();
  await expect(page.getByText(DEMO_NOTE)).toBeHidden();
  await openSection(page, "Zadania");
  await expect(page.locator(".screen-header .kicker")).toHaveText("2 do zrobienia");
  await openSettings(page);
  await expect(dialog.getByText("Połączono z arkuszem jako Mateusz.")).toBeVisible();
  await dialog.getByRole("button", { name: "Zamknij" }).click();
  expect(page.url()).not.toContain(KEY_P1);
  await proof(page, "AC1-polaczenie");
});

test("AC1 link otwarty w przeglądarce łączy tak samo i znika z adresu", async ({
  page,
  context,
}) => {
  const fake = new FakeScript();
  await fake.install(context);
  await page.goto(linkFor(KEY_P2));
  await expect(page.getByText("Połączono z arkuszem jako Ania.")).toBeVisible();
  await expect(page).toHaveURL(/#\/dzis$/);
  await page.getByRole("button", { name: "Zamknij" }).click();
  await openSettings(page);
  await expect(page.getByText("Połączono z arkuszem jako Ania.")).toBeVisible();
  await proof(page, "AC1-link-w-przegladarce");
});

test("AC2 zły link: komunikat, a dane w telefonie zostają", async ({ page, context }) => {
  const fake = new FakeScript();
  await fake.install(context);
  await page.goto("./");
  await connectInSettings(page, BAD_KEY);
  await expect(page.getByRole("alert")).toHaveText(BAD_LINK);
  await expect(page.getByText(DEMO_NOTE)).toBeVisible();
  await proof(page, "AC2-zly-link");

  await connectInSettings(page, KEY_P1);
  await page.getByRole("button", { name: "Zamknij" }).click();
  await openSection(page, "Zadania");
  await expect(page.getByText("Naprawić kran")).toBeVisible();
  fake.services.keys = () => ({ p1: BAD_KEY, p2: KEY_P2 });
  await comeBackToApp(page);
  await expect(page.getByRole("status").filter({ hasText: BAD_LINK })).toBeVisible();
  await expect(page.getByText("Naprawić kran")).toBeVisible();
  await proof(page, "AC2-wymieniony-klucz");
});

test("AC3 odczyt: zadanie dopisane ręcznie w arkuszu pojawia się po powrocie do aplikacji", async ({
  page,
  context,
}) => {
  const fake = new FakeScript([
    taskRow("", "Wynieść choinkę", "razem"),
    ["t-9", "Rachunek z błędem", "Zosia", "8.12", "25:00", "?", "", "", ""],
  ]);
  await fake.install(context);
  await page.goto("./#/zadania");
  await connectInSettings(page, KEY_P1);
  await page.getByRole("button", { name: "Zamknij" }).click();
  await expect(page.getByRole("checkbox", { name: "Wynieść choinkę" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Rachunek z błędem" })).toBeVisible();
  expect(fake.rows(TAB.tasks)[0][0]).toMatch(/^t-/);

  const tasks = fake.services.book.tab(TAB.tasks);
  tasks?.append(taskRow("", "Kupić sól do zmywarki", "Ania"));
  await comeBackToApp(page);
  await expect(page.getByRole("checkbox", { name: "Kupić sól do zmywarki" })).toBeVisible();
  await expect(page.locator(".screen-header .kicker")).toHaveText("3 do zrobienia");
  await proof(page, "AC3-odczyt");
});

test("AC4 zapis: odhaczenie trafia do arkusza z osobą, czasem i wpisem w historii", async ({
  page,
  context,
}) => {
  const fake = new FakeScript();
  await fake.install(context);
  await page.goto("./#/zadania");
  await connectInSettings(page, KEY_P1);
  await page.getByRole("button", { name: "Zamknij" }).click();
  const box = page.getByRole("checkbox", { name: "Naprawić kran" });
  await box.click();
  await page.getByRole("button", { name: "Pokaż zrobione (1)" }).click();
  await expect(box).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => fake.rows(TAB.tasks)[0][5]).toBe("zrobione");
  const row = fake.rows(TAB.tasks)[0];
  expect(row[7]).toBe("Mateusz");
  expect(row[8]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  expect(fake.rows(TAB.history).map((entry) => entry[2])).toEqual(["zrobione"]);
  await proof(page, "AC4-zapis");

  await box.click();
  await expect(box).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => fake.rows(TAB.tasks)[0][5]).toBe("do zrobienia");
  expect(fake.rows(TAB.history).map((entry) => entry[2])).toEqual(["zrobione", "przywrócone"]);
});

test("AC1 rozłączenie: pyta o niewysłane zmiany i wraca do demo", async ({ page, context }) => {
  const fake = new FakeScript();
  await fake.install(context);
  await page.goto("./");
  await connectInSettings(page, KEY_P1);
  const dialog = page.getByRole("dialog", { name: "Ustawienia" });
  await dialog.getByRole("button", { name: "Zamknij" }).click();
  await openSection(page, "Zadania");
  fake.mode = "down";
  await page.getByRole("checkbox", { name: "Naprawić kran" }).click();
  await expect(page.getByRole("status")).toContainText("1 zmiana czeka");

  const questions: string[] = [];
  page.once("dialog", (question) => {
    questions.push(question.message());
    void question.dismiss();
  });
  await openSettings(page);
  await dialog.getByRole("button", { name: "Rozłącz i wróć do demo" }).click();
  await expect.poll(() => questions).toEqual([expect.stringContaining("(1)")]);
  await expect(dialog.getByText("Połączono z arkuszem jako Mateusz.")).toBeVisible();

  page.once("dialog", (question) => void question.accept());
  await dialog.getByRole("button", { name: "Rozłącz i wróć do demo" }).click();
  await expect(page.getByText(DEMO_NOTE)).toBeVisible();
  const calls = fake.actions.length;
  fake.mode = "normal";
  await comeBackToApp(page);
  await page.waitForTimeout(500);
  expect(fake.actions.length).toBe(calls);
  expect(fake.rows(TAB.tasks)[0][5]).toBe("do zrobienia");
  await proof(page, "AC1-rozlaczenie");
});
