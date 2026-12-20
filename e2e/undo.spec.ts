import { expect, test, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

const subtitle = (page: Page) => page.locator(".screen-header .kicker");
const rowOf = (page: Page, title: string) =>
  page.getByRole("main").getByRole("listitem").filter({ hasText: title });

/** Fails the test if the app asks anything with window.confirm (T17: no questions). */
function noQuestions(page: Page): string[] {
  const questions: string[] = [];
  page.on("dialog", (question) => {
    questions.push(question.message());
    void question.dismiss();
  });
  return questions;
}

const undoBar = (page: Page) => page.locator(".undo");

test("T17 AC3 usunięcie bez pytania: wiersz znika, pasek „Usunięto” z Cofnij przez 5 s", async ({
  page,
}) => {
  const questions = noQuestions(page);
  await page.goto("./#/zadania");
  const sheet = page.getByRole("dialog", { name: "Zadanie", exact: true });
  const row = rowOf(page, "Wymienić żarówkę w łazience");

  await page.getByRole("button", { name: "Wymienić żarówkę w łazience", exact: true }).click();
  await sheet.getByRole("button", { name: "Usuń zadanie" }).click();
  await expect(sheet).toBeHidden();
  await expect(row).toHaveCount(0);
  await expect(subtitle(page)).toHaveText("11 do zrobienia");
  await expect(undoBar(page)).toContainText("Usunięto: Wymienić żarówkę w łazience");
  await proof(page, "T17-AC3-usunieto-z-cofnij");
  await undoBar(page).getByRole("button", { name: "Cofnij" }).click();
  await expect(row).toHaveCount(1);
  await expect(subtitle(page)).toHaveText("12 do zrobienia");
  await expect(undoBar(page)).toHaveCount(0);
  await proof(page, "T17-AC3-cofniete");

  await page.getByRole("button", { name: "Wymienić żarówkę w łazience", exact: true }).click();
  await sheet.getByRole("button", { name: "Usuń zadanie" }).click();
  await expect(undoBar(page)).toBeVisible();
  await expect(undoBar(page)).toHaveCount(0, { timeout: 7000 });
  await expect(row).toHaveCount(0);
  expect(questions).toEqual([]);
});

test("T17 AC4 odhaczenie pokazuje ten sam pasek: Zrobione i Kupione z Cofnij", async ({ page }) => {
  const questions = noQuestions(page);
  await page.goto("./#/zadania");
  const box = rowOf(page, "Zawieźć auto na przegląd").getByRole("checkbox");
  await box.click();
  await expect(undoBar(page)).toContainText("Zrobione: Zawieźć auto na przegląd");
  await expect(subtitle(page)).toHaveText("11 do zrobienia");
  await proof(page, "T17-AC4-zrobione-z-cofnij");
  await undoBar(page).getByRole("button", { name: "Cofnij" }).click();
  await expect(rowOf(page, "Zawieźć auto na przegląd").getByRole("checkbox")).toHaveAttribute(
    "aria-checked",
    "false",
  );
  await expect(subtitle(page)).toHaveText("12 do zrobienia");

  await page.goto("./#/zakupy");
  const product = page.getByRole("checkbox", { name: "Pomidory" });
  await product.click();
  await expect(undoBar(page)).toContainText("Kupione: Pomidory");
  await proof(page, "T17-AC4-kupione-z-cofnij");
  await undoBar(page).getByRole("button", { name: "Cofnij" }).click();
  await expect(product).toHaveAttribute("aria-checked", "false");
  expect(questions).toEqual([]);
});
