import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

/** A small made-up programs file: the shape of a real one, none of its content. */
const PROGRAMS = {
  app: "trening",
  kind: "programs",
  programs: [
    {
      id: "test",
      name: "Program testowy",
      deload: 2,
      plans: [
        {
          id: "test-a",
          name: "Dzień A",
          items: [{ exercise: "squat", sets: [3, 2], reps: [6, 8], rest: [2, 3], rpe: [7, 6] }],
        },
      ],
    },
  ],
};

/** A backup as the portfolio Trening wrote it: a random person id and times in ms. */
const OLD_BACKUP = {
  app: "trening",
  version: 1,
  exported: "2026-11-20T18:00:00.000Z",
  data: {
    people: [{ id: "k3j9x", name: "" }],
    person: "k3j9x",
    own: [],
    plans: [{ id: "b", name: "Trening B", items: [{ exercise: "bench", sets: 2, reps: [6, 8] }] }],
    sessions: [
      {
        id: "old1",
        person: "k3j9x",
        plan: "b",
        name: "Trening B",
        start: Date.UTC(2026, 10, 18, 17),
        end: Date.UTC(2026, 10, 18, 18),
        entries: [
          {
            id: "e1",
            exercise: "bench",
            sets: [
              { kg: 70, reps: 6, done: true },
              { kg: 70, reps: 5, done: true },
            ],
          },
        ],
      },
    ],
    active: {},
    rest: 90,
    programs: [],
    follow: {},
  },
};

const part = (page: Page, name: string) =>
  page.getByRole("group", { name: "Części treningu" }).getByRole("button", { name, exact: true });

const status = (page: Page, text: string | RegExp) =>
  page.getByRole("status").filter({ hasText: text });

/** "2:59" -> 179 */
const seconds = (clock: string) => {
  const [minutes, rest] = clock.split(":").map(Number);
  return minutes * 60 + rest;
};

async function openFromMore(page: Page): Promise<void> {
  await page.goto("./");
  await page
    .getByRole("navigation", { name: "Sekcje aplikacji" })
    .getByRole("link", { name: "Więcej" })
    .click();
  await page
    .getByRole("navigation", { name: "Więcej" })
    .getByRole("link", { name: /^Trening/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Trening");
}

async function pickFile(page: Page, button: string, name: string, data: unknown): Promise<void> {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: button, exact: true }).click();
  await (
    await chooser
  ).setFiles({ name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) });
}

test("T9 AC1 trening z Więcej: odhaczona seria włącza przerwę nad paskiem, zapisany trening jest w Postępach", async ({
  page,
}) => {
  await openFromMore(page);
  await expect(part(page, "Trening")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Dodaj", exact: true })).toHaveCount(0);
  const planA = page.getByRole("list", { name: "Plany" }).getByRole("listitem").first();
  await expect(planA).toContainText("Trening A");
  await expect(planA).toContainText("Następny");
  await proof(page, "T9-AC1-start");

  await planA.getByRole("button", { name: "Zacznij" }).click();
  const squat = page.getByRole("article", { name: "Przysiad ze sztangą" });
  await expect(squat).toContainText("3 serie · 6-8 powt.");
  await squat.getByRole("textbox", { name: "Seria 1, kilogramy" }).fill("60");
  await squat.getByRole("textbox", { name: "Seria 1, kilogramy" }).blur();
  await squat.getByRole("textbox", { name: "Seria 1, powtórzenia" }).fill("8");
  await squat.getByRole("textbox", { name: "Seria 1, powtórzenia" }).blur();
  await squat.getByRole("button", { name: "Seria 1 zrobiona" }).click();
  await expect(squat.getByRole("button", { name: "Seria 1 zrobiona" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  const rest = page.getByRole("region", { name: "Przerwa" });
  const clock = rest.getByRole("timer");
  await expect(clock).toHaveText(/^[23]:\d\d$/);
  const bar = await rest.boundingBox();
  const tabs = await page.getByRole("navigation", { name: "Sekcje aplikacji" }).boundingBox();
  if (!bar || !tabs) throw new Error("no rest bar or tab bar");
  expect(bar.y + bar.height).toBeLessThanOrEqual(tabs.y + 1);
  await proof(page, "T9-AC1-przerwa-nad-paskiem");

  const before = seconds((await clock.textContent()) ?? "");
  await rest.getByRole("button", { name: /\+15/ }).click();
  expect(seconds((await clock.textContent()) ?? "")).toBeGreaterThan(before + 10);
  await rest.getByRole("button", { name: "Pomiń" }).click();
  await expect(rest).toHaveCount(0);

  await page.getByRole("button", { name: "Zakończ trening" }).click();
  await expect(status(page, "Trening zapisany: Trening A")).toBeVisible();
  await expect(status(page, "Trening zapisany")).toContainText("Przysiad ze sztangą");
  await proof(page, "T9-AC1-podsumowanie");

  await part(page, "Postępy").click();
  await expect(page.getByRole("combobox", { name: "Ćwiczenie" })).toHaveValue("squat");
  await expect(page.getByRole("img", { name: /Wykres: Siła/ })).toBeVisible();
  await expect(page.getByRole("cell", { name: /60.kg.×.8/ })).toBeVisible();
  await expect(page.getByRole("list", { name: "Historia" })).toContainText("Trening A");
  await proof(page, "T9-AC1-postepy");

  await page.reload();
  await expect(part(page, "Postępy")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("list", { name: "Historia" })).toContainText("Trening A");
});

test("T9 AC2 plany: program z pliku i plany wysłane linkiem na drugi telefon", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./#/trening");
  await part(page, "Plany").click();
  await pickFile(page, "Wczytaj plany z pliku", "programy.json", PROGRAMS);
  await expect(status(page, "Dodane: Program testowy")).toBeVisible();
  await proof(page, "T9-AC2-program-z-pliku");

  await part(page, "Trening").click();
  await page.getByRole("combobox", { name: "Program" }).selectOption({ label: "Program testowy" });
  await expect(page.getByRole("group", { name: "Program" })).toContainText("Tydzień 1 z 2");
  const day = page.getByRole("list", { name: "Plany" }).getByRole("listitem").first();
  await expect(day).toContainText("Dzień A");
  await expect(day).toContainText("Następny");
  await proof(page, "T9-AC2-tydzien-programu");

  await part(page, "Plany").click();
  await page.getByRole("button", { name: "Kopiuj link" }).click();
  await expect(status(page, "Skopiowane")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/#\/trening\?plans=[\w-]+$/);

  await page.evaluate(() => localStorage.clear());
  await page.goto("about:blank");
  await page.goto(link);
  await expect(status(page, "Plany z linku są na tym telefonie")).toBeVisible();
  await expect(page).toHaveURL(/#\/trening$/);
  await expect(page.getByText("Program testowy")).toBeVisible();
  await proof(page, "T9-AC2-plany-z-linku");

  const questions: string[] = [];
  page.once("dialog", (dialog) => {
    questions.push(dialog.message());
    void dialog.accept();
  });
  await page.goto("about:blank");
  await page.goto(link);
  await expect(status(page, "Plany z linku")).toBeVisible();
  expect(questions).toEqual([
    "Zastąpić plany na tym telefonie planami z linku? Historia treningów zostaje.",
  ]);
});

test("T9 AC3 kopia: stara kopia z portfolio wraca z historią, nowa kopia ma ten sam format", async ({
  page,
}) => {
  await page.goto("./#/trening");
  await part(page, "Plany").click();
  page.once("dialog", (dialog) => void dialog.accept());
  await pickFile(page, "Wczytaj kopię", "trening-2026-11-20.json", OLD_BACKUP);
  await expect(status(page, "Wczytane.")).toBeVisible();

  await part(page, "Postępy").click();
  await expect(page.getByRole("combobox", { name: "Ćwiczenie" })).toHaveValue("bench");
  await expect(page.getByRole("cell", { name: /70.kg.×.6/ })).toBeVisible();
  await expect(page.getByRole("list", { name: "Historia" })).toContainText("Trening B");
  await proof(page, "T9-AC3-kopia-wczytana");

  await part(page, "Plany").click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Pobierz kopię" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^trening-\d{4}-\d{2}-\d{2}\.json$/);
  const saved = JSON.parse(readFileSync(await file.path(), "utf8"));
  expect(saved).toMatchObject({ app: "trening", version: 1 });
  expect(saved.data.people).toEqual([{ id: "k3j9x", name: "" }]);
  expect(saved.data.sessions[0]).toMatchObject({ id: "old1", start: Date.UTC(2026, 10, 18, 17) });
});
