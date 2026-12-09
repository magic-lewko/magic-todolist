import { expect, test, type Locator, type Page } from "@playwright/test";
import { proof } from "./helpers.ts";

/** A backup as the portfolio Jedzonko wrote it, with a made-up book key that must not stay. */
const OLD_BACKUP = {
  app: "jedzonko",
  kind: "backup",
  version: 1,
  exported: "2026-11-30T10:00:00.000Z",
  data: {
    members: [
      { id: "a1", name: "Ania", kcal: 2200, skip: [], hidden: [], boxes: 2 },
      { id: "a2", name: "Tomek", kcal: 3100, skip: ["mushrooms"], hidden: [] },
    ],
    start: "2026-11-29",
    length: 30,
    off: [],
    swaps: {},
    checked: [],
    own: false,
  },
  key: "made-up-book-key-for-the-test",
};

const GREEN = "Zielony: szpinak, kiwi, jabłko i imbir";

const bar = (page: Page) => page.getByRole("navigation", { name: "Sekcje aplikacji" });
const part = (page: Page, name: string) =>
  page.getByRole("group", { name: "Części Jedzonka" }).getByRole("button", { name, exact: true });
const fold = (page: Page, title: string) =>
  page.locator("summary").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
const names = (page: Page) => page.getByRole("textbox", { name: "Imię", exact: true });
const kcal = (page: Page) => page.getByRole("spinbutton", { name: "Kalorie na dzień" });
const firstShop = (page: Page) => page.locator("details[name=shop]").first();
const plain = (text: string | null) => (text ?? "").replace(/[\u00a0\u202f]/g, " ").trim();

async function openFood(page: Page): Promise<void> {
  await bar(page).getByRole("link", { name: "Więcej" }).click();
  await page
    .getByRole("navigation", { name: "Więcej" })
    .getByRole("link", { name: /^Jedzonko/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jedzonko");
}

async function toBuy(page: Page): Promise<number> {
  return Number.parseInt(plain(await page.locator(".screen-sub").textContent()), 10);
}

function showInMiddle(target: Locator): Promise<void> {
  return target.evaluate((element) => element.scrollIntoView({ block: "center" }));
}

test("T10 AC1 Jedzonko z Więcej: osoby z domu, kalorie i nowa osoba zostają po odświeżeniu", async ({
  page,
}) => {
  await page.goto("./");
  await openFood(page);
  await expect(page).toHaveURL(/#\/jedzonko$/);
  await expect(part(page, "Plan")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Dodaj", exact: true })).toHaveCount(0);
  await expect(names(page)).toHaveCount(2);
  await expect(names(page).nth(0)).toHaveValue("Ola");
  await expect(names(page).nth(1)).toHaveValue("Kuba");
  await expect(kcal(page).nth(0)).toHaveValue("2500");
  await expect(fold(page, "Kto je")).toContainText("2 osoby · razem 4500 kcal");

  await page.getByRole("button", { name: "100 kcal więcej" }).first().click();
  await expect(kcal(page).nth(0)).toHaveValue("2600");
  await names(page).nth(1).fill("Kuba K.");
  await page.getByRole("button", { name: "Dodaj osobę" }).click();
  await expect(names(page)).toHaveCount(3);
  await names(page).nth(2).fill("Babcia");
  await expect(fold(page, "Kto je")).toContainText("3 osoby · razem 6600 kcal");
  await proof(page, "T10-AC1-kto-je");

  await page.reload();
  await expect(names(page).nth(1)).toHaveValue("Kuba K.");
  await expect(names(page).nth(2)).toHaveValue("Babcia");
  await expect(kcal(page).nth(0)).toHaveValue("2600");
});

test("T10 AC2 gotowanie: najbliższa karta ma dania, przepis i kto ile je", async ({ page }) => {
  await page.goto("./");
  await openFood(page);
  await part(page, "Gotowanie").click();
  const card = page.locator("details[name=cooking]").first();
  await expect(card).toHaveAttribute("open", "");
  await expect(card.locator(":scope > summary")).toContainText(
    /\d+\sbox(y|ów)?\s·\sna\s\d+\s(dzień|dni)/,
  );
  await expect(card).toContainText("Danie ciepłe");
  await expect(card.getByText("Przepis").first()).toBeVisible();
  await expect(card).toContainText("Kto ile je");
  await expect(card).toContainText(/Ola[\s\S]*?\d+\skcal\s·\s\d+\sg\sbiałka/);
  await expect(card).toContainText(/Kuba[\s\S]*?\d+\skcal\s·\s\d+\sg\sbiałka/);
  await proof(page, "T10-AC2-gotowanie");
});

test("T10 AC3 Dodaj do Zakupów: świeże z gotowania trafiają do Zakupów raz, bez odhaczonych", async ({
  page,
}) => {
  await page.goto("./#/zakupy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
  const before = await toBuy(page);
  await openFood(page);
  await part(page, "Zakupy").click();
  const card = firstShop(page);
  const fresh = card.getByRole("list", { name: "Świeże, na to gotowanie" });
  const labels = await fresh
    .getByRole("checkbox")
    .evaluateAll((boxes) => boxes.map((box) => box.getAttribute("aria-label")));
  expect(labels.length).toBeGreaterThan(2);
  const [ticked, ...rest] = labels.map(plain);

  await fresh.getByRole("checkbox", { name: ticked, exact: true }).click();
  await card.getByRole("button", { name: "Dodaj świeże do Zakupów" }).click();
  const status = card.getByRole("status");
  await expect(status).toHaveText(/^Dodano \d+ produkt(y|ów)? do Zakupów$/);
  const added = Number.parseInt(plain(await status.textContent()).replace(/\D+/g, " "), 10);
  expect(added).toBeGreaterThan(0);
  expect(added).toBeLessThanOrEqual(rest.length);
  await showInMiddle(status);
  await proof(page, "T10-AC3-dodano");

  await card.getByRole("button", { name: "Dodaj świeże do Zakupów" }).click();
  await expect(status).toHaveText("Wszystko z tej listy jest już w Zakupach albo odhaczone.");

  await bar(page).getByRole("link", { name: "Zakupy" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zakupy");
  await expect.poll(() => toBuy(page)).toBe(before + added);
  for (const name of rest) {
    await expect(page.getByRole("checkbox", { name, exact: true })).toHaveCount(1);
  }
  await expect(page.getByRole("checkbox", { name: ticked, exact: true })).toHaveCount(0);
  await showInMiddle(page.getByRole("checkbox", { name: rest[0], exact: true }));
  await proof(page, "T10-AC3-w-zakupach");
});

test("T10 AC4 Szejki: szejk zamiast śniadania zmienia kalorie dnia i zakupy gotowania", async ({
  page,
}) => {
  await page.goto("./");
  await openFood(page);
  await part(page, "Zakupy").click();
  await expect(firstShop(page)).toHaveAttribute("open", "");
  const kiwi = firstShop(page).getByRole("checkbox", { name: "Kiwi", exact: true });
  await expect(kiwi).toHaveCount(0);

  await part(page, "Szejki").click();
  await expect(fold(page, "Szejk zamiast posiłku")).toContainText("Bez zamian");
  await page.getByLabel("Dzień", { exact: true }).selectOption({ index: 0 });
  await page.getByLabel("Kto", { exact: true }).selectOption({ label: "Kuba" });
  await page.getByLabel("Zamiast", { exact: true }).selectOption({ label: "Śniadanie" });
  await page.getByLabel("Szejk", { exact: true }).selectOption({ label: GREEN });
  await page.getByRole("button", { name: "Zamień na szejk" }).click();

  const swapped = page.getByRole("list", { name: "Zamienione posiłki" });
  await expect(swapped).toContainText("Kuba");
  await expect(swapped).toContainText(`${GREEN} zamiast śniadania`);
  await expect(fold(page, "Szejk zamiast posiłku")).toContainText("1 zamiana");
  const result = plain(await swapped.getByText(/było/).textContent());
  const shape = /^([\d ]+) kcal · \d+ g białka, było ([\d ]+) kcal$/;
  expect(result).toMatch(shape);
  const [after, was] = (shape.exec(result)?.slice(1) ?? []).map((n) => Number(n.replace(/ /g, "")));
  expect(after).toBeLessThan(was);
  await showInMiddle(swapped);
  await proof(page, "T10-AC4-szejk-zamiast-sniadania");

  await part(page, "Zakupy").click();
  await expect(kiwi).toHaveCount(1);
  await showInMiddle(kiwi);
  await proof(page, "T10-AC4-kiwi-w-zakupach");

  await part(page, "Szejki").click();
  await swapped.getByRole("button", { name: /^Cofnij:/ }).click();
  await expect(swapped).toHaveCount(0);
  await expect(fold(page, "Szejk zamiast posiłku")).toContainText("Bez zamian");
  await part(page, "Zakupy").click();
  await expect(kiwi).toHaveCount(0);
});

test("T10 AC5 kopia: stara kopia z portfolio wczytuje się, klucz z pliku nie zostaje na telefonie", async ({
  page,
}) => {
  await page.goto("./");
  await openFood(page);
  await fold(page, "Kopia").click();
  const questions: string[] = [];
  page.once("dialog", (dialog) => {
    questions.push(plain(dialog.message()));
    void dialog.accept();
  });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Wczytaj kopię", exact: true }).click();
  await (
    await chooser
  ).setFiles({
    name: "jedzonko-2026-11-30.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(OLD_BACKUP)),
  });

  await expect(page.getByRole("status").filter({ hasText: "Wczytane." })).toBeVisible();
  expect(questions).toEqual([
    "Zastąpić plan na tym telefonie planem z pliku? Obecny plan zniknie.",
  ]);
  await expect(names(page).nth(0)).toHaveValue("Ania");
  await expect(names(page).nth(1)).toHaveValue("Tomek");
  await expect(kcal(page).nth(1)).toHaveValue("3100");
  await expect(fold(page, "Kto je")).toContainText("2 osoby · razem 5300 kcal");
  await fold(page, "Kto je").scrollIntoViewIfNeeded();
  await proof(page, "T10-AC5-kopia-wczytana");

  const stored = (name: string) => page.evaluate((key) => localStorage.getItem(key), name);
  await expect.poll(() => stored("mtl-jedzonko")).toContain("Tomek");
  expect(await stored("mtl-jedzonko")).not.toContain(OLD_BACKUP.key);
  expect(await stored("mtl-jedzonko-key")).toBeNull();
});
