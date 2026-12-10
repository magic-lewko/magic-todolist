import { expect, test, type Page } from "@playwright/test";
import { openSection, proof } from "./helpers.ts";

/** A time of today on this computer; the browser uses the same time zone. */
function todayAt(hours: number, minutes: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
}

const SECTIONS = ["Zadania", "Zakupy", "Kalendarz", "Obowiązki", "Budżet", "Trening", "Jedzonko"];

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

/** Cards are gone: nothing on the screen draws a shadow, and nothing scrolls sideways. */
async function expectQuiet(page: Page): Promise<void> {
  const shadows = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".content *")]
      .filter((element) => getComputedStyle(element).boxShadow !== "none")
      .map((element) => element.className),
  );
  expect(shadows).toEqual([]);
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
}

async function proveScreens(page: Page, mode: string): Promise<void> {
  await expectQuiet(page);
  await proof(page, `T11-AC6-${mode}-dzis`);
  for (const label of SECTIONS) {
    await openSection(page, label);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(label);
    await expectQuiet(page);
    await proof(page, `T11-AC6-${mode}-${label.toLowerCase()}`);
  }
}

test.use({ viewport: { width: 390, height: 844 } });

test.describe("telefon w trybie ciemnym", () => {
  test.use({ colorScheme: "dark" });

  test("T11 AC6 po ciemku: ciemny od pierwszej klatki, każdy ekran bez kart, cieni i przewijania w bok", async ({
    page,
  }) => {
    await page.clock.install({ time: todayAt(14, 20) });
    await watchFirstTheme(page);
    await page.goto("./");
    await expect(page.getByRole("button", { name: /Zmień status/ })).toBeVisible();
    expect(await firstTheme(page)).toBe("dark");
    expect(await pageColor(page)).toBe("rgb(23, 32, 32)");
    await proveScreens(page, "ciemny");
  });
});

test("T11 AC6 po jasnemu: każdy ekran bez kart, cieni i przewijania w bok", async ({ page }) => {
  await page.clock.install({ time: todayAt(14, 20) });
  await page.goto("./");
  expect(await pageColor(page)).toBe("rgb(255, 255, 255)");
  await proveScreens(page, "jasny");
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
