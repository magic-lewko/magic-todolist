import { describe, expect, test } from "vitest";
import { foods, isFood } from "./data/foods.ts";
import { DEFAULT_SHAKE, shakes } from "./data/shakes.ts";
import { NO_BOOK } from "./book.ts";
import { addNeed } from "./cooking.ts";
import { removeShake, setShakeSwap } from "./edit.ts";
import { dishMacros } from "./macros.ts";
import type { Member, Saved, ShakeSwap } from "./model.ts";
import { freshSaved } from "./saved.ts";
import { planCookings, planFor } from "./setup.ts";
import { allShakes, shakeMacros, shakeOf, swapDays } from "./shakes.ts";

const TODAY = "2026-12-09";

function plan(members: Member[], change: (s: Saved) => void = () => undefined) {
  const s = freshSaved(members, TODAY);
  change(s);
  const planned = planFor(s, NO_BOOK);
  return { s, planned, cookings: planCookings(s, planned.choices) };
}

const ola: Member = { id: "p1", name: "Ola", kcal: 2200, skip: [], hidden: [] };
const kuba: Member = { id: "p2", name: "Kuba", kcal: 3200, skip: [], hidden: [] };
const hungry: Member = { id: "p3", name: "Ania", kcal: 4000, boxes: 1, skip: [], hidden: [] };

describe("katalog szejków", () => {
  test("około 10 szejków w dwóch grupach, z produktów z listy, z krokami", () => {
    expect(shakes.length).toBeGreaterThanOrEqual(10);
    expect(new Set(shakes.map((shake) => shake.group))).toEqual(new Set(["protein", "health"]));
    expect(new Set(shakes.map((shake) => shake.id)).size).toBe(shakes.length);
    for (const shake of shakes) {
      expect(Object.keys(shake.per).every(isFood), shake.name).toBe(true);
      expect(shake.steps.length, shake.name).toBeGreaterThan(0);
    }
  });

  test("kcal i białko szklanki liczą się z produktów", () => {
    expect(shakeMacros(shakeOf("whey", [])).kcal).toBeCloseTo(120);
    expect(shakeMacros(shakeOf("whey", [])).protein).toBeCloseTo(22.5);
    const cocoa = shakeOf("cocoaBanana", []);
    const byHand = Object.entries(cocoa.per).reduce(
      (sum, [id, grams]) => (isFood(id) ? sum + (foods[id].per100[0] * (grams ?? 0)) / 100 : sum),
      0,
    );
    expect(shakeMacros(cocoa).kcal).toBeCloseTo(byHand);
    for (const shake of shakes) {
      const { kcal, protein } = shakeMacros(shake);
      expect(kcal, shake.name).toBeGreaterThan(100);
      expect(kcal, shake.name).toBeLessThan(650);
      if (shake.group === "protein") expect(protein, shake.name).toBeGreaterThanOrEqual(20);
    }
  });

  test("własny szejk jest w katalogu, a jego usunięcie cofa zamiany i szejk planu dnia", () => {
    const { s } = plan([ola], (saved) => {
      saved.shakes = [{ id: "mine", name: "Mój", per: { kefir: 250, banana: 120 } }];
      saved.blockShake = "mine";
      setShakeSwap(saved, { day: "2026-12-14", member: "p1", meal: "box", shake: "mine" });
    });
    expect(allShakes(s.shakes).at(-1)).toMatchObject({ id: "mine", group: "own" });
    expect(shakeOf("gone", s.shakes).id).toBe(DEFAULT_SHAKE);
    removeShake(s, "mine");
    expect(s.shakes).toEqual([]);
    expect(s.shakeSwaps).toEqual([]);
    expect(s.blockShake).toBe(DEFAULT_SHAKE);
  });
});

describe("szejk zamiast posiłku", () => {
  const swapOn = (day: string, meal: ShakeSwap["meal"], shake: string): ShakeSwap => ({
    day,
    member: "p2",
    meal,
    shake,
  });

  test("śniadanie: kalorie dnia liczą się na nowo, zakupy mają szejk, a śniadanie mniej", () => {
    const before = plan([ola, kuba]);
    const first = before.cookings[0];
    const day = first.served.warm[1];
    const after = plan([ola, kuba], (s) => setShakeSwap(s, swapOn(day, "breakfast", "green")));
    const changed = after.cookings[0];
    const breakfast = first.breakfasts[1];
    const green = shakeMacros(shakeOf("green", []));
    expect(changed.shakeDays).toHaveLength(1);
    const shakeDay = changed.shakeDays[0];
    expect(shakeDay).toMatchObject({ day, member: 1 });
    expect(shakeDay.before).toEqual(first.plans[1].macros);
    expect(shakeDay.macros.kcal).toBeCloseTo(
      first.plans[1].macros.kcal - dishMacros(breakfast).kcal + green.kcal,
    );
    expect(changed.counts.breakfast).toBe(first.counts.breakfast - 1);
    expect(first.need.get("kiwi")).toBeUndefined();
    expect(changed.need.get("kiwi")).toBe(150);
    const expected = new Map(first.need);
    addNeed(expected, { per: shakeOf("green", []).per }, 1);
    for (const [id, grams] of Object.entries(breakfast.per))
      expected.set(id, (expected.get(id) ?? 0) - (grams ?? 0));
    for (const [id, grams] of expected) expect(changed.need.get(id) ?? 0, id).toBeCloseTo(grams);
    expect(after.cookings.slice(1)).toEqual(before.cookings.slice(1));
  });

  test("box: o jeden box mniej, w dniu sałatki sałatka, boxy dalej się zgadzają", () => {
    const first = plan([ola, kuba]).cookings[0];
    const day = first.served.salad[0];
    const changed = plan([ola, kuba], (s) => setShakeSwap(s, swapOn(day, "box", "kefirBerry")))
      .cookings[0];
    expect(changed.boxes.salad).toBe(first.boxes.salad - 1);
    expect(changed.boxes.warm).toBe(first.boxes.warm);
    expect(changed.counts.box).toBe(first.counts.box - 1);
    expect(changed.boxes.warm + changed.boxes.salad).toBe(changed.counts.box);
    expect(changed.need.get("kefir")).toBe(300);
    const kcal =
      first.plans[1].macros.kcal - first.box.kcal + shakeMacros(shakeOf("kefirBerry", [])).kcal;
    expect(changed.shakeDays[0].macros.kcal).toBeCloseTo(kcal);
  });

  test("dni do zamiany to dni jedzenia od dziś", () => {
    const { cookings } = plan([ola], (s) => (s.off = ["2026-12-15"]));
    const days = swapDays(cookings, "2026-12-14");
    expect(days[0]).toBe("2026-12-14");
    expect(days).not.toContain("2026-12-15");
    expect(days).not.toContain("2026-12-13");
  });
});

describe("szejk w planie dnia", () => {
  test("wybrany szejk zastępuje odżywkę w kaloriach i w zakupach", () => {
    const whey = plan([hungry]);
    const cocoa = plan([hungry], (s) => (s.blockShake = "cocoaBanana"));
    expect(cocoa.planned.choices.shake).toEqual(shakeOf("cocoaBanana", []).per);
    const withShake = cocoa.cookings.find((c) => c.counts.shake > 0);
    expect(withShake).toBeDefined();
    expect(withShake?.need.get("cocoa")).toBeCloseTo(8 * (withShake?.counts.shake ?? 0));
    expect(whey.cookings.every((c) => !c.need.has("cocoa"))).toBe(true);
  });
});
