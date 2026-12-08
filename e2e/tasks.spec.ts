import { expect, test, type Page } from "@playwright/test";
import { addDays, dayLabel, today } from "../src/lib/dates.ts";
import { proof } from "./helpers.ts";

const day = today();
const label = (offset: number) => dayLabel(addDays(day, offset), day);

const subtitle = (page: Page) => page.locator(".screen-sub");
const groupNames = (page: Page) => page.getByRole("main").getByRole("heading", { level: 2 });
const groupCounts = (page: Page) => page.getByRole("main").locator(".sec-h .cnt");
const group = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const rowOf = (page: Page, title: string) =>
  page.getByRole("main").getByRole("listitem").filter({ hasText: title });

test("AC2 lista zadań: filtry, grupy z liczbami, zrobione i pusty widok", async ({ page }) => {
  await page.goto("./#/zadania");
  const chips = page.getByRole("group", { name: "Pokaż zadania" });
  const chip = (name: string) => chips.getByRole("button", { name, exact: true });
  await expect(chips.getByRole("button")).toHaveText(["Wszystkie", "Moje", "Kuba", "Razem"]);
  await expect(chip("Wszystkie")).toHaveAttribute("aria-pressed", "true");
  await expect(subtitle(page)).toHaveText("9 do zrobienia");
  await expect(groupNames(page)).toHaveText(["Zaległe", "Dziś", "Jutro", "Później", "Bez terminu"]);
  await expect(groupCounts(page)).toHaveText(["1", "2", "1", "4", "1"]);
  await expect(group(page, "Zaległe").getByText(`zaległe, ${label(-2)}`)).toBeVisible();
  const forBoth = rowOf(page, "Zamówić choinkę");
  await expect(forBoth.getByRole("img", { name: "Razem" })).toBeVisible();
  await expect(rowOf(page, "Odebrać paczkę z paczkomatu").getByRole("img")).toHaveAccessibleName(
    "Kuba",
  );
  await proof(page, "AC2-wszystkie");

  await chip("Moje").click();
  await expect(chip("Moje")).toHaveAttribute("aria-pressed", "true");
  await expect(subtitle(page)).toHaveText("4 do zrobienia");
  await expect(groupNames(page)).toHaveText(["Zaległe", "Dziś", "Jutro", "Później"]);
  await expect(groupCounts(page)).toHaveText(["1", "1", "1", "1"]);
  await expect(page.getByRole("button", { name: /zrobione/ })).toHaveCount(0);

  await chip("Kuba").click();
  await expect(subtitle(page)).toHaveText("2 do zrobienia");
  await expect(groupNames(page)).toHaveText(["Dziś", "Później"]);
  const show = page.getByRole("button", { name: "Pokaż zrobione (1)" });
  await expect(show).toHaveAttribute("aria-expanded", "false");
  await show.click();
  await expect(page.getByRole("button", { name: "Ukryj zrobione (1)" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  const done = page.getByRole("list", { name: "Zrobione" });
  await expect(done.getByRole("checkbox", { name: "Oddać książki do biblioteki" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await proof(page, "AC2-filtr-i-zrobione");

  await chip("Razem").click();
  await expect(subtitle(page)).toHaveText("3 do zrobienia");
  await expect(groupNames(page)).toHaveText(["Później", "Bez terminu"]);
  for (const title of ["Zamówić choinkę", "Kupić prezent dla mamy", "Zaplanować ferie"]) {
    await group(page, title === "Zaplanować ferie" ? "Bez terminu" : "Później")
      .getByRole("checkbox", { name: title })
      .click();
  }
  await expect(subtitle(page)).toHaveText("0 do zrobienia");
  await expect(page.getByText("Nic do zrobienia w tym widoku.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ukryj zrobione (3)" })).toBeVisible();
  await proof(page, "AC2-pusty-widok");
});

test("AC3 dodanie zadania: plus, Jutro o 18:00 z kalendarzem, zadanie od razu w grupie Jutro", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await expect(sheet.getByRole("button", { name: "Zadanie", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const add = sheet.getByRole("button", { name: "Dodaj zadanie" });
  const title = sheet.getByLabel("Co trzeba zrobić?");
  await expect(title).toHaveAttribute("placeholder", "np. Odebrać garnitur z pralni");
  await expect(add).toBeDisabled();
  await title.fill("   ");
  await expect(add).toBeDisabled();
  await title.fill("Odebrać garnitur z pralni");
  await expect(add).toBeEnabled();

  const who = sheet.getByRole("group", { name: "Dla kogo" });
  await expect(who.getByRole("button")).toHaveText(["Ty", "Kuba", "Razem"]);
  await expect(who.getByRole("button", { name: "Ty" })).toHaveAttribute("aria-pressed", "true");
  const when = sheet.getByRole("group", { name: "Kiedy" });
  await expect(when.getByRole("button")).toHaveText(["Dziś", "Jutro", "Inny dzień", "Bez terminu"]);
  await expect(when.getByRole("button", { name: "Dziś" })).toHaveAttribute("aria-pressed", "true");
  await when.getByRole("button", { name: "Bez terminu" }).click();
  await expect(sheet.getByLabel("Godzina")).toBeHidden();
  await when.getByRole("button", { name: "Jutro" }).click();

  const calendar = sheet.getByLabel("Dodaj też do Kalendarza Google");
  await expect(calendar).toBeHidden();
  await sheet.getByLabel("Godzina").selectOption("18:00");
  await expect(calendar).toBeChecked();
  await proof(page, "AC3-formularz");

  await add.click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/#\/zadania$/);
  await expect(subtitle(page)).toHaveText("10 do zrobienia");
  const row = group(page, "Jutro")
    .getByRole("listitem")
    .filter({ hasText: "Odebrać garnitur z pralni" });
  await expect(row.locator(".meta span")).toHaveText(["Jutro", "18:00", "w kalendarzu"]);
  await expect(row.getByRole("img")).toHaveAccessibleName("Ola");
  await expect(groupCounts(page).nth(2)).toHaveText("2");
  await proof(page, "AC3-dodane-zadanie");
});

test("AC4 edycja i usunięcie: tytuł otwiera formularz, Zapisz zmienia, Usuń pyta", async ({
  page,
}) => {
  await page.goto("./#/zadania");
  const sheet = page.getByRole("dialog", { name: "Zadanie", exact: true });
  const title = sheet.getByLabel("Co trzeba zrobić?");
  const when = sheet.getByRole("group", { name: "Kiedy" });
  const save = sheet.getByRole("button", { name: "Zapisz" });
  const remove = sheet.getByRole("button", { name: "Usuń" });

  await page.getByRole("button", { name: "Wymienić żarówkę w łazience", exact: true }).click();
  await expect(title).toHaveValue("Wymienić żarówkę w łazience");
  await expect(when.getByRole("button", { name: "Jutro" })).toHaveAttribute("aria-pressed", "true");
  await expect(remove).toBeVisible();
  await title.fill("Wymienić żarówkę w kuchni");
  await when.getByRole("button", { name: "Inny dzień" }).click();
  await expect(save).toBeDisabled();
  await sheet.getByLabel("Dzień", { exact: true }).fill(addDays(day, 3));
  await expect(save).toBeEnabled();
  await proof(page, "AC4-edycja");
  await save.click();
  await expect(sheet).toBeHidden();
  const edited = rowOf(page, "Wymienić żarówkę w kuchni");
  await expect(group(page, "Później").getByRole("listitem")).toContainText([
    "Wymienić żarówkę w kuchni",
  ]);
  await expect(edited.locator(".meta span")).toHaveText([label(3)]);
  await expect(group(page, "Jutro")).toHaveCount(0);
  await expect(page.getByText("Wymienić żarówkę w łazience")).toHaveCount(0);

  await page.getByRole("button", { name: "Zawieźć auto na przegląd", exact: true }).click();
  await expect(sheet.getByLabel("Godzina")).toHaveValue("09:00");
  const calendar = sheet.getByLabel("Dodaj też do Kalendarza Google");
  await expect(calendar).toBeChecked();
  await calendar.uncheck();
  await save.click();
  await expect(rowOf(page, "Zawieźć auto na przegląd").locator(".meta span")).toHaveText([
    label(2),
    "09:00",
  ]);
  await proof(page, "AC4-zapisane");

  await page.getByRole("button", { name: "Wymienić żarówkę w kuchni", exact: true }).click();
  const questions: string[] = [];
  page.once("dialog", (question) => {
    questions.push(question.message());
    void question.dismiss();
  });
  await remove.click();
  await expect.poll(() => questions).toEqual(["Usunąć zadanie „Wymienić żarówkę w kuchni”?"]);
  await expect(sheet).toBeVisible();
  page.once("dialog", (question) => void question.accept());
  await remove.click();
  await expect(sheet).toBeHidden();
  await expect(edited).toHaveCount(0);
  await expect(subtitle(page)).toHaveText("8 do zrobienia");
  await proof(page, "AC4-usuniete");
});

/** The demo household switched to "Tylko ja" straight in the phone's storage, as the mode switch would. */
async function soloDemo(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("mtl", 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const tx = request.result.transaction("kv", "readwrite");
          const store = tx.objectStore("kv");
          const saved = store.get("demo-snapshot");
          saved.onsuccess = () => {
            saved.result.snapshot.household.mode = "solo";
            store.put(saved.result, "demo-snapshot");
          };
          tx.oncomplete = () => resolve(request.result.close());
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
  await page.reload();
}

test("AC11 Tylko ja w Zadaniach: bez filtrów, bez „Dla kogo” i bez kółek osób", async ({
  page,
}) => {
  await page.goto("./#/zadania");
  await expect(page.getByRole("group", { name: "Pokaż zadania" })).toBeVisible();
  await soloDemo(page);
  await expect(subtitle(page)).toHaveText("9 do zrobienia");
  await expect(page.getByRole("group", { name: "Pokaż zadania" })).toHaveCount(0);
  await expect(groupNames(page)).toHaveText(["Zaległe", "Dziś", "Jutro", "Później", "Bez terminu"]);
  await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
  await expect(page.locator(".chk:not(.p1)")).toHaveCount(0);

  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await expect(sheet.getByRole("group", { name: "Kiedy" })).toBeVisible();
  await expect(sheet.getByRole("group", { name: "Dla kogo" })).toHaveCount(0);
  await sheet.getByLabel("Co trzeba zrobić?").fill("Podlać kwiaty u sąsiadki");
  await proof(page, "AC11-zadania-formularz-tylko-ja");
  await sheet.getByRole("button", { name: "Dodaj zadanie" }).click();
  await expect(group(page, "Dziś").getByRole("listitem")).toContainText([
    "Podlać kwiaty u sąsiadki",
  ]);
  await expect(subtitle(page)).toHaveText("10 do zrobienia");
  await proof(page, "AC11-zadania-tylko-ja");
});
