import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { proof, waitForServiceWorker, workerVersion } from "./helpers.ts";

const SW_FILE = join("dist", "sw.js");

function withVersion(source: string, version: string): string {
  return source.replace(/const VERSION = '[0-9a-f]+';/, `const VERSION = '${version}';`);
}

async function checkForUpdate(page: import("@playwright/test").Page): Promise<void> {
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update().catch(() => undefined);
  });
}

test("AC4 cudze dane: aktualizacja nie rusza pamięci innych aplikacji z tego adresu", async ({
  page,
}) => {
  const original = readFileSync(SW_FILE, "utf8");
  try {
    await page.goto("./");
    await waitForServiceWorker(page);
    await page.evaluate(async () => {
      await (await caches.open("mmf-fiszki")).put("/magic-mini-fiszki/x", new Response("ok"));
    });
    writeFileSync(SW_FILE, withVersion(original, "e2e000000003"));
    await checkForUpdate(page);
    const reloaded = page.waitForEvent("load");
    await page.getByRole("button", { name: "Odśwież" }).click();
    await reloaded;
    await expect.poll(() => workerVersion(page)).toBe("e2e000000003");
    const names = await page.evaluate(() => caches.keys());
    expect(names).toContain("mmf-fiszki");
    expect(names.filter((name) => name.startsWith("mtl-"))).toEqual(["mtl-e2e000000003"]);
  } finally {
    writeFileSync(SW_FILE, original);
  }
});

test("AC4 niepełna wersja: brak pliku na serwerze nie psuje działającej aplikacji", async ({
  page,
  context,
}) => {
  const original = readFileSync(SW_FILE, "utf8");
  const icon = join("dist", "icon-512.png");
  try {
    await page.goto("./#/kalendarz");
    await waitForServiceWorker(page);
    const oldVersion = await workerVersion(page);
    renameSync(icon, `${icon}.hidden`);
    writeFileSync(SW_FILE, withVersion(original, "e2e000000004"));
    await checkForUpdate(page);
    await page.waitForTimeout(1_500);
    await expect(page.getByText("Jest nowa wersja aplikacji.")).toBeHidden();

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kalendarz");
    expect(await workerVersion(page)).toBe(oldVersion);
    await proof(page, "AC4-niepelna-wersja");
  } finally {
    renameSync(`${icon}.hidden`, icon);
    writeFileSync(SW_FILE, original);
  }
});
