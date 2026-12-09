import { expect, test, type Page } from "@playwright/test";
import { openChores, proof } from "./helpers.ts";

/** A time of today on this computer; the browser uses the same time zone. */
function todayAt(hours: number, minutes: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
}

const nav = (page: Page) => page.getByRole("navigation", { name: "Sekcje aplikacji" });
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

async function proveScreens(page: Page, mode: string): Promise<void> {
  await proof(page, `T7-AC1-${mode}-dzis`);
  for (const label of ["Zadania", "Zakupy", "Kalendarz", "Więcej"]) {
    await nav(page).getByRole("link", { name: label }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(label);
    await proof(page, `T7-AC1-${mode}-${label.toLowerCase()}`);
  }
  await openChores(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Obowiązki");
  await proof(page, `T7-AC1-${mode}-obowiazki`);
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Dodaj", exact: true })).toBeVisible();
  await proof(page, `T7-AC1-${mode}-okienko-dodaj`);
}

test.describe("telefon w trybie ciemnym", () => {
  test.use({ colorScheme: "dark" });

  test("T7 AC2 ciemny od pierwszej klatki i AC1 każdy ekran po ciemku", async ({ page }) => {
    await page.clock.install({ time: todayAt(14, 20) });
    await watchFirstTheme(page);
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await firstTheme(page)).toBe("dark");
    expect(await pageColor(page)).toBe("rgb(14, 19, 19)");
    await proveScreens(page, "ciemny");
  });
});

test("T7 AC2 Wygląd: Ciemny zostaje po odświeżeniu, Auto wraca do telefonu", async ({ page }) => {
  await page.goto("./#/wiecej");
  const look = page.getByRole("group", { name: "Wygląd" });
  await expect(look.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");
  expect(await pageColor(page)).toBe("rgb(243, 245, 243)");

  await look.getByRole("button", { name: "Ciemny" }).click();
  expect(await pageColor(page)).toBe("rgb(14, 19, 19)");
  await page.reload();
  await expect(look.getByRole("button", { name: "Ciemny" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await pageColor(page)).toBe("rgb(14, 19, 19)");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0e1313");
  await proof(page, "T7-AC2-wyglad-ciemny-po-odswiezeniu");

  await look.getByRole("button", { name: "Auto" }).click();
  expect(await pageColor(page)).toBe("rgb(243, 245, 243)");
  await proof(page, "T7-AC2-wyglad-auto");
});

test("T7 AC1 i AC3 Dziś po jasnemu: niskie karty, zadanie widać od razu, oś dnia czytelna, kolory jak w Google", async ({
  page,
}) => {
  await page.clock.install({ time: todayAt(17, 0) });
  await page.goto("./");
  const dueToday = page.getByRole("list", { name: "Na dziś", exact: true });
  await expect(dueToday.getByRole("listitem").first()).toBeInViewport();

  const plan = page.getByRole("img", { name: "Plan dnia obojga, od 6 do 24" });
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
  await proof(page, "T7-AC3-dzis-jasny");

  await proveScreens(page, "jasny");
});
