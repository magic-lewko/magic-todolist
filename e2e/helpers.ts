import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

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

/** Obowiązki live under "Więcej" since T7: the bar has Dziś, Zadania, Zakupy, Kalendarz, Więcej. */
export async function openChores(page: Page): Promise<void> {
  await page
    .getByRole("navigation", { name: "Sekcje aplikacji" })
    .getByRole("link", { name: "Więcej" })
    .click();
  await page
    .getByRole("navigation", { name: "Więcej" })
    .getByRole("link", { name: "Obowiązki" })
    .click();
}
