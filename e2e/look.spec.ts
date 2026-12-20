import { expect, test, type Page } from "@playwright/test";
import { openSection, openSettings, proof } from "./helpers.ts";

/** A time of today on this computer; the browser uses the same time zone. */
function todayAt(hours: number, minutes: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
}

const SECTIONS = ["Zadania", "Zakupy", "Kalendarz", "Trening", "Jedzonko"];

const pageColor = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

/** Records the theme at the moment <body> appears, before the app script runs or anything paints. */
async function watchFirstTheme(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      (window as unknown as { firstTheme?: string }).firstTheme =
        document.documentElement.dataset.theme;
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
}

const firstTheme = (page: Page) =>
  page.evaluate(() => (window as unknown as { firstTheme?: string }).firstTheme);

/** Readable at a glance: list titles of at least 15 px, and nothing scrolls sideways. */
async function expectReadable(page: Page): Promise<void> {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".row .open")]
      .filter((title) => parseFloat(getComputedStyle(title).fontSize) < 15)
      .map((title) => title.textContent?.trim()),
  );
  expect(small).toEqual([]);
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
}

async function proveScreens(page: Page, mode: string): Promise<void> {
  await expectReadable(page);
  await proof(page, `T16-${mode}-dzis`);
  for (const label of SECTIONS) {
    await openSection(page, label);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(label);
    await expectReadable(page);
    await proof(page, `T16-${mode}-${label.toLowerCase()}`);
  }
}

const trackColor = (page: Page, group: string) =>
  page
    .getByRole("group", { name: group })
    .evaluate((element) => getComputedStyle(element).backgroundColor);

test.use({ viewport: { width: 390, height: 844 } });

test.describe("telefon w trybie ciemnym", () => {
  test.use({ colorScheme: "dark" });

  test("T16 AC2 po ciemku: ciemny od pierwszej klatki, każdy ekran czytelny i bez przewijania w bok", async ({
    page,
  }) => {
    await page.clock.install({ time: todayAt(14, 20) });
    await watchFirstTheme(page);
    await page.goto("./");
    await expect(page.getByRole("button", { name: /Zmień status/ })).toBeVisible();
    expect(await firstTheme(page)).toBe("dark");
    expect(await pageColor(page)).toBe("rgb(17, 17, 19)");
    await proveScreens(page, "AC2-ciemny");
  });
});

test("T16 AC2 po jasnemu: każdy ekran czytelny, jeden szary przełącznik w filtrze, Dodaj i Ustawieniach", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  expect(await pageColor(page)).toBe("rgb(255, 255, 255)");
  await proveScreens(page, "AC2-jasny");

  await openSection(page, "Zadania");
  const track = await trackColor(page, "Pokaż zadania");
  expect(track).toBe("rgb(243, 243, 244)");
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await page.keyboard.type("zadzwonić do mamy");
  expect(await trackColor(page, "Typ")).toBe(track);
  await proof(page, "T16-AC2-przelacznik-w-dodaj");
  await page.keyboard.press("Escape");
  await openSettings(page);
  expect(await trackColor(page, "Wygląd")).toBe(track);
  await proof(page, "T16-AC2-przelacznik-w-ustawieniach");
});

test("T16 AC4 na wąskim telefonie 320 px: tekst list co najmniej 15 px, nic nie przewija się w bok", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  await expect(page.getByRole("button", { name: /Zmień status/ })).toBeVisible();
  await proveScreens(page, "AC4-320");
});

test("T11 AC6 Kalendarz ma oś dnia nad wydarzeniami: czytelna, kolory jak w Google", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(17, 0) });
  await page.goto("./#/kalendarz");
  const plan = page.getByRole("img", { name: "Plan dnia obojga, od 6 do 24" });
  await expect(plan).toBeVisible();
  const events = page.getByRole("list").filter({ hasText: "Kolacja" }).last();
  const planBox = await plan.boundingBox();
  const listBox = await events.boundingBox();
  expect(planBox && listBox && planBox.y < listBox.y).toBe(true);

  const last = await plan.getByText("24", { exact: true }).boundingBox();
  expect(last?.height ?? 99).toBeLessThan(20);
  const overflowing = await plan.evaluate((root) =>
    [...root.querySelectorAll<HTMLElement>("[title]")]
      .filter((block) => block.textContent?.trim())
      .filter((block) => block.scrollWidth > block.clientWidth + 1)
      .map((block) => block.title),
  );
  expect(overflowing).toEqual([]);

  const done = plan.locator('[title="Praca zdalna 09:00-15:00"]');
  expect(Number(await done.evaluate((block) => getComputedStyle(block).opacity))).toBeLessThan(1);
  const colorOf = (title: string) =>
    plan
      .locator(`[title^="${title}"]`)
      .first()
      .evaluate((block) => getComputedStyle(block).backgroundColor);
  expect(await colorOf("Praca zdalna")).toBe("rgb(138, 62, 169)");
  expect(await colorOf("Kolacja")).toBe("rgb(217, 162, 15)");
  await proof(page, "T11-AC6-kalendarz-os-dnia");
});
