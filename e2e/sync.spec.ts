import { expect, test } from "@playwright/test";
import { TAB } from "../apps-script/schema.ts";
import { comeBackToApp, connectInSettings, FakeScript, KEY_P1, KEY_P2 } from "./fake-script.ts";
import { proof, waitForServiceWorker } from "./helpers.ts";

async function connectedOnTasks(page: import("@playwright/test").Page) {
  await page.goto("./#/zadania");
  await waitForServiceWorker(page);
  await connectInSettings(page, KEY_P1);
  await page.getByRole("button", { name: "Zamknij" }).click();
  return page.getByRole("checkbox", { name: "Naprawić kran" });
}

const bar = (page: import("@playwright/test").Page) => page.locator(".sync-bar");

test("AC5 bez sieci: odhaczenie czeka w telefonie, przetrwa ponowne otwarcie i idzie, gdy sieć wraca", async ({
  page,
  context,
}) => {
  const fake = new FakeScript();
  await fake.install(context);
  const box = await connectedOnTasks(page);
  await context.setOffline(true);
  await box.click();
  await page.getByRole("button", { name: "Pokaż zrobione (1)" }).click();
  await expect(box).toHaveAttribute("aria-checked", "true");
  await expect(bar(page)).toHaveText("Bez sieci: 1 zmiana czeka");
  await page.reload();
  await page.getByRole("button", { name: "Pokaż zrobione (1)" }).click();
  await expect(box).toHaveAttribute("aria-checked", "true");
  await expect(bar(page)).toHaveText("Bez sieci: 1 zmiana czeka");
  await proof(page, "AC5-bez-sieci");
  expect(fake.rows(TAB.tasks)[0][5]).toBe("do zrobienia");

  await context.setOffline(false);
  await expect(bar(page)).toBeHidden();
  await expect.poll(() => fake.rows(TAB.tasks)[0][5]).toBe("zrobione");
});

test("AC5 arkusz nie odpowiada: pasek to mówi, a odświeżenie nie cofa odhaczenia", async ({
  page,
  context,
}) => {
  const fake = new FakeScript();
  await fake.install(context);
  const box = await connectedOnTasks(page);
  fake.mode = "down";
  await box.click();
  await expect(bar(page)).toHaveText("Arkusz nie odpowiada: 1 zmiana czeka");
  await comeBackToApp(page);
  await page.getByRole("button", { name: "Pokaż zrobione (1)" }).click();
  await expect(box).toHaveAttribute("aria-checked", "true");
  await proof(page, "AC5-arkusz-nie-odpowiada");

  fake.mode = "normal";
  await comeBackToApp(page);
  await expect(bar(page)).toBeHidden();
  await expect.poll(() => fake.rows(TAB.tasks)[0][5]).toBe("zrobione");
});

test("AC6 powtórka po zgubionej odpowiedzi nie robi drugiego wpisu w historii", async ({
  page,
  context,
}) => {
  const fake = new FakeScript();
  await fake.install(context);
  const box = await connectedOnTasks(page);
  fake.mode = "lose-reply";
  await box.click();
  await expect(bar(page)).toHaveText("Arkusz nie odpowiada: 1 zmiana czeka");
  expect(fake.rows(TAB.tasks)[0][5]).toBe("zrobione");
  fake.mode = "normal";
  await comeBackToApp(page);
  await expect(bar(page)).toBeHidden();
  expect(fake.rows(TAB.history)).toHaveLength(1);
  await proof(page, "AC6-powtorka");
});

test("AC6 spóźniona zmiana nie cofa nowszej zmiany drugiej osoby", async ({ page, context }) => {
  const fake = new FakeScript();
  await fake.install(context);
  const box = await connectedOnTasks(page);
  await context.setOffline(true);
  await box.click();
  await expect(bar(page)).toHaveText("Bez sieci: 1 zmiana czeka");
  fake.tickAs(KEY_P2, "t-1", true, 1);
  fake.tickAs(KEY_P2, "t-1", false, 2);
  await context.setOffline(false);
  await expect(bar(page)).toHaveText(
    "Ktoś zmienił to w arkuszu w międzyczasie. Zostawiam wersję z arkusza.",
  );
  await expect(box).toHaveAttribute("aria-checked", "false");
  expect(fake.rows(TAB.history).map((entry) => entry[2])).toEqual([
    "zrobione",
    "przywrócone",
    "konflikt: zrobione",
  ]);
  await proof(page, "AC6-konflikt");
});
