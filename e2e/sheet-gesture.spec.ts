import { expect, test, type Locator, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

async function openAdd(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await expect(sheet).toBeVisible();
  return sheet;
}

/** Presses the handle of the sheet and moves the mouse down by `distance` px. */
async function dragHandle(page: Page, sheet: Locator, distance: number): Promise<void> {
  const box = await sheet.locator(".grab").boundingBox();
  if (!box) throw new Error("The sheet has no handle");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + distance, { steps: 8 });
}

test("Uchwyt okienka: przeciągnięcie w dół zamyka, krótkie wraca na miejsce", async ({ page }) => {
  await page.goto("./");
  const sheet = await openAdd(page);
  const top = (await sheet.boundingBox())?.y ?? 0;

  await dragHandle(page, sheet, 40);
  await page.mouse.up();
  await expect(sheet).toBeVisible();
  await expect.poll(async () => (await sheet.boundingBox())?.y).toBeCloseTo(top, 0);

  await dragHandle(page, sheet, 300);
  await proof(page, "uchwyt-w-trakcie-przeciagania");
  await page.mouse.up();
  await expect(sheet).toBeHidden();
  await proof(page, "uchwyt-okienko-zamkniete");

  await page.getByRole("button", { name: "Ustawienia" }).click();
  const settings = page.getByRole("dialog", { name: "Ustawienia" });
  await expect(settings).toBeVisible();
  await dragHandle(page, settings, 300);
  await page.mouse.up();
  await expect(settings).toBeHidden();
});

test("Okienko: dotknięcie przyciemnionej strony zamyka, przeciąganie po przyciskach nic nie zaznacza", async ({
  page,
}) => {
  await page.goto("./");
  const sheet = await openAdd(page);
  const handle = await sheet.locator(".grab").boundingBox();
  const types = await sheet.getByRole("group", { name: "Co dodajesz" }).boundingBox();
  if (!handle || !types) throw new Error("No handle or type buttons");
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.move(types.x + types.width - 20, types.y + types.height / 2, { steps: 8 });
  expect(await page.evaluate(() => window.getSelection()?.toString() ?? "")).toBe("");
  await proof(page, "przyciski-bez-zaznaczenia");
  await page.mouse.up();
  await expect(sheet).toBeVisible();

  await sheet.getByLabel("Co trzeba zrobić?").fill("Kupić żarówki");
  await page.mouse.click(200, 40);
  await expect(sheet).toBeHidden();
  await proof(page, "dotkniecie-obok-zamyka");
});
