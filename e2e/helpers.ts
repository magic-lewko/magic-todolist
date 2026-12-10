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

/** The sections list behind the button with the screen name at the bottom (T11). */
export async function openSections(page: Page): Promise<void> {
  await page
    .getByRole("navigation", { name: "Sekcje aplikacji" })
    .getByRole("button")
    .first()
    .click();
}

/** Opens a screen from the sections list, e.g. openSection(page, "Zakupy"). */
export async function openSection(page: Page, label: string): Promise<void> {
  await openSections(page);
  await page
    .getByRole("navigation", { name: "Sekcje", exact: true })
    .getByRole("link", { name: new RegExp(`^${label}`) })
    .click();
}

export async function openSettings(page: Page): Promise<void> {
  await openSections(page);
  await page
    .getByRole("navigation", { name: "Sekcje", exact: true })
    .getByRole("button", { name: "Ustawienia", exact: true })
    .click();
}

export async function openChores(page: Page): Promise<void> {
  await openSection(page, "Obowiązki");
}

/**
 * The full form of the plus (T13): the plus opens one field, "Szczegóły" opens the form of the
 * screen's type. Returns the open sheet.
 */
export async function openAddForm(page: Page): Promise<Locator> {
  await page
    .getByRole("navigation", { name: "Sekcje aplikacji" })
    .getByRole("button", { name: "Dodaj", exact: true })
    .click();
  const sheet = page.getByRole("dialog", { name: "Dodaj", exact: true });
  await sheet.getByRole("button", { name: "Szczegóły" }).click();
  return sheet;
}
