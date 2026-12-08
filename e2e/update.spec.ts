import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { proof, waitForServiceWorker, workerVersion } from "./helpers.ts";

const SW_FILE = join("dist", "sw.js");
const NEW_VERSION = "e2e000000002";

test("AC4 nowa wersja: stara działa dalej, pasek „Odśwież” wczytuje nową", async ({ page }) => {
  const original = readFileSync(SW_FILE, "utf8");
  try {
    await page.goto("./#/obowiazki");
    await waitForServiceWorker(page);
    const oldVersion = await workerVersion(page);

    writeFileSync(
      SW_FILE,
      original.replace(/const VERSION = '[0-9a-f]+';/, `const VERSION = '${NEW_VERSION}';`),
    );
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration?.update();
    });

    await expect(page.getByText("Jest nowa wersja aplikacji.")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Obowiązki");
    expect(await workerVersion(page)).toBe(oldVersion);
    await proof(page, "AC4-pasek-nowej-wersji");

    const reloaded = page.waitForEvent("load");
    await page.getByRole("button", { name: "Odśwież" }).click();
    await reloaded;
    await expect(page.getByText("Jest nowa wersja aplikacji.")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Obowiązki");
    await expect.poll(() => workerVersion(page)).toBe(NEW_VERSION);
    await proof(page, "AC4-po-odswiezeniu");
  } finally {
    writeFileSync(SW_FILE, original);
  }
});
