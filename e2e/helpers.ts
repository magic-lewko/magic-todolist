import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";

export const PROOF_DIR = join("test-results", "proof");

/** Screenshot at the moment a test proves its criterion. */
export async function proof(page: Page, name: string): Promise<void> {
  mkdirSync(PROOF_DIR, { recursive: true });
  await page.screenshot({ path: join(PROOF_DIR, `${name}.png`) });
}

/** Waits until the service worker controls the page, so the app is ready to work offline. */
export async function waitForServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** The version of the service worker that controls the page. */
export function workerVersion(page: Page): Promise<string> {
  return page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const worker = navigator.serviceWorker.controller;
        if (!worker) {
          reject(new Error("No service worker controls the page"));
          return;
        }
        const channel = new MessageChannel();
        channel.port1.onmessage = (event) => resolve(event.data.version);
        worker.postMessage("status", [channel.port2]);
      }),
  );
}

const BAR_LABELS = ["Dziś", "Zadania", "Zakupy", "Kalendarz"];

/** The tab bar at the bottom (T16): four screens and "Więcej". */
export function tabBar(page: Page): Locator {
  return page.getByRole("navigation", { name: "Sekcje aplikacji" });
}

/** Opens the "Więcej" sheet with Trening, Jedzonko and Ustawienia. */
export async function openMore(page: Page): Promise<Locator> {
  await tabBar(page).getByRole("button", { name: "Więcej" }).click();
  return page.getByRole("navigation", { name: "Więcej", exact: true });
}

/** Opens a screen from the tab bar or from "Więcej", e.g. openSection(page, "Trening"). */
export async function openSection(page: Page, label: string): Promise<void> {
  if (BAR_LABELS.includes(label)) {
    await tabBar(page).getByRole("link", { name: label, exact: true }).click();
    return;
  }
  const more = await openMore(page);
  await more.getByRole("link", { name: label, exact: true }).click();
}

export async function openSettings(page: Page): Promise<void> {
  const more = await openMore(page);
  await more.getByRole("button", { name: "Ustawienia", exact: true }).click();
}

/** The plus above the tab bar: one field that guesses the type (T13, T17). */
export async function openQuickAdd(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  return page.getByRole("dialog", { name: "Dodaj", exact: true });
}

/**
 * The full form of the plus (T13): the plus opens one field, "Szczegóły" opens the form of the
 * screen's type. Returns the open sheet.
 */
export async function openAddForm(page: Page): Promise<Locator> {
  const sheet = await openQuickAdd(page);
  await sheet.getByRole("button", { name: "Szczegóły" }).click();
  return sheet;
}
