import { expect, test } from "@playwright/test";
import { proof, waitForServiceWorker } from "./helpers.ts";

test("AC3 bez sieci: po wyłączeniu sieci i odświeżeniu aplikacja się otwiera", async ({
  page,
  context,
}) => {
  await page.goto("./#/zadania");
  await waitForServiceWorker(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zadania");
  await expect(page.locator(".screen-header .kicker")).toHaveText("12 do zrobienia");
  await proof(page, "AC3-bez-sieci");
});

test("AC3 wolna sieć: przy 5 s opóźnienia aplikacja startuje od razu z pamięci", async ({
  page,
  context,
}) => {
  await page.goto("./#/zakupy");
  await waitForServiceWorker(page);
  await context.route("**/*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 5_000));
    await route.continue();
  });
  const start = Date.now();
  const response = await page.reload({ waitUntil: "domcontentloaded" });
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy", { timeout: 2_500 });
  expect(Date.now() - start).toBeLessThan(2_500);
  await proof(page, "AC3-wolna-siec");
});

test("AC3 instalacja: manifest z ikonami i service worker są na miejscu", async ({ page }) => {
  await page.goto("./");
  await waitForServiceWorker(page);
  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await page.request.get(manifestUrl ?? "")).json();
  expect(manifest).toMatchObject({ name: "Domowy planer", display: "standalone", start_url: "./" });
  const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
  expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toBe(new URL("./", page.url()).href.split("#")[0]);
});
