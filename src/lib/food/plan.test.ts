import { describe, expect, test } from "vitest";
import { addDays } from "../dates.ts";
import { saladDays } from "./data/dishes.ts";
import type { FoodId } from "./data/foods.ts";
import { DEFAULT_SHAKE } from "./data/shakes.ts";
import { buyText, recipeLines, shopping, totalNeed } from "./amounts.ts";
import { foodOf, NO_BOOK } from "./book.ts";
import { cookingsBetween, type Cooking } from "./cooking.ts";
import type { Member } from "./model.ts";
import { lastDay } from "./plan-dates.ts";
import { planFor, type Planned, type Setup } from "./setup.ts";

/**
 * Jedzonko over many diets: one person or a family, kcal from 1500 to 3500, foods left out (no
 * meat, no dairy, picky), shared or own breakfasts. Each plan has to make sense: days near their
 * kcal, no food someone does not eat, salad only while it keeps, everything a recipe takes on a
 * shopping list, in packs.
 */

const meat: FoodId[] = ["chicken", "turkey", "mince", "pork", "ham", "tuna"];
const dairy: FoodId[] = ["milk", "yogurt", "skyr", "cottage", "cheese", "feta", "cream"];
const picky: FoodId[] = ["mushrooms", "chickpeas", "kidneyBeans", "feta"];

function person(kcal: number, skip: FoodId[] = [], boxes?: number): Member {
  return {
    id: `p${kcal}${skip.length}`,
    name: "",
    kcal,
    skip,
    hidden: [],
    ...(boxes ? { boxes } : {}),
  };
}

interface Diet {
  name: string;
  members: Member[];
  own?: boolean;
  start?: string;
  length?: number;
  off?: string[];
}

const diets: Diet[] = [
  ...[1500, 2000, 2500, 3000, 3500].map((kcal) => ({
    name: `1 osoba ${kcal}`,
    members: [person(kcal)],
  })),
  { name: "para 2500 + 2000", members: [person(2500), person(2000)] },
  { name: "para 3000 + 1800", members: [person(3000), person(1800)] },
  {
    name: "para, osobne śniadania",
    members: [person(2500), person(2000, ["mushrooms", "tuna"])],
    own: true,
  },
  { name: "rodzina 2500 + 2000 + 1600", members: [person(2500), person(2000), person(1600)] },
  { name: "bez mięsa 2200", members: [person(2200, meat)] },
  { name: "bez nabiału 2400", members: [person(2400, dairy)] },
  { name: "wybredna 2000", members: [person(2000, picky)] },
  {
    name: "para, ona bez nabiału, osobne śniadania",
    members: [person(2800), person(1900, dairy)],
    own: true,
  },
  { name: "4 boxy dziennie 3000", members: [person(3000, [], 4)] },
  { name: "1 box dziennie 1500", members: [person(1500, [], 1)] },
  {
    name: "od środy, tydzień, wolny weekend",
    members: [person(2500), person(2000)],
    start: "2026-11-25",
    length: 7,
    off: ["2026-11-28", "2026-11-29"],
  },
];

function cookingsOf(diet: Diet) {
  const setup: Setup = {
    members: diet.members,
    hidden: [],
    bases: {},
    own: diet.own ?? false,
    off: diet.off ?? [],
    swaps: {},
    shakes: [],
    blockShake: DEFAULT_SHAKE,
  };
  const planned = planFor(setup, NO_BOOK);
  const start = diet.start ?? "2026-11-22";
  const end = lastDay(start, diet.length ?? 30);
  return { planned, cookings: cookingsBetween(start, end, planned.choices) };
}

const finite = (n: number) => Number.isFinite(n) && n >= 0;
const pct = (n: number) => `${Math.round(n * 100)}%`;

function dayProblems(diet: Diet, c: Cooking): string[] {
  return c.plans.flatMap((plan, i) => {
    const { kcal, protein } = plan.macros;
    const target = diet.members[i].kcal;
    const off = Math.abs(kcal - target) / target;
    const share = (protein * 4) / kcal;
    return [
      finite(kcal) && finite(protein) ? "" : `${c.iso}: ${i}: NaN`,
      off > 0.05 ? `${c.iso}: osoba ${i + 1} ma ${Math.round(kcal)} kcal z ${target}` : "",
      share < 0.15 || share > 0.4 ? `${c.iso}: osoba ${i + 1} ma ${pct(share)} kcal z białka` : "",
    ].filter(Boolean);
  });
}

function eaten(c: Cooking, dish: { name: string; per: object }, skip: readonly string[]) {
  return Object.keys(dish.per)
    .filter((id) => skip.includes(id))
    .map((id) => `${c.iso}: ${dish.name} ma ${id}`);
}

/** Nobody gets a food they do not eat, unless no dish of that kind fits. */
function foodProblems(diet: Diet, c: Cooking, planned: Planned): string[] {
  const { menu, choices } = planned;
  const shared = [...new Set(diet.members.flatMap((member) => member.skip))];
  const dishes = (["warm", "salad"] as const)
    .filter((kind) => !menu.short.includes(kind))
    .flatMap((kind) => eaten(c, c[kind], shared));
  const breakfasts = c.breakfasts.flatMap((breakfast, i) => {
    const skip = choices.own ? diet.members[i].skip : shared;
    const short = choices.own ? planned.ownBreakfasts[i].short : menu.short.includes("breakfast");
    return short ? [] : eaten(c, breakfast, skip);
  });
  return [...dishes, ...breakfasts];
}

/** Salad only on the days it keeps, boxes add up, somebody eats. */
function boxProblems(c: Cooking): string[] {
  const out = c.served.salad
    .filter((day) => day >= addDays(c.iso, saladDays))
    .map((day) => `${c.iso}: sałatka na ${day}`);
  if (c.boxes.warm + c.boxes.salad !== c.counts.box)
    out.push(`${c.iso}: boxy ${c.boxes.warm} + ${c.boxes.salad} to nie ${c.counts.box}`);
  if (!c.served.warm.length) out.push(`${c.iso}: nikt nie je`);
  return out;
}

/** Everything a recipe takes is bought. */
function listProblems(c: Cooking): string[] {
  const dishes = [
    [c.warm, c.boxes.warm],
    [c.salad, c.boxes.salad],
    ...c.breakfasts.map((b, i) => [b, c.plans[i].counts.breakfast * c.days] as const),
  ] as const;
  const short = dishes.flatMap(([dish, times]) =>
    recipeLines(dish, times)
      .filter((line) => (c.need.get(line.id) ?? 0) + 1e-6 < line.grams)
      .map((line) => `${c.iso}: ${line.id} za mało w zakupach`),
  );
  const broken = [...c.need]
    .filter(([, grams]) => !finite(grams))
    .map(([id, grams]) => `${c.iso}: ${id} ${grams} g`);
  return [...boxProblems(c), ...short, ...broken];
}

describe.each(diets)("$name", (diet) => {
  const { planned, cookings } = cookingsOf(diet);

  test("ma gotowania i dania", () => {
    expect(cookings.length).toBeGreaterThan(0);
    for (const kind of ["warm", "salad", "breakfast"] as const)
      expect(planned.menu[kind].length).toBeGreaterThan(0);
  });

  test("każde gotowanie ma sens", () => {
    const found = cookings.flatMap((c) => [
      ...dayProblems(diet, c),
      ...foodProblems(diet, c, planned),
      ...listProblems(c),
    ]);
    expect(found).toEqual([]);
  });

  test("dania się zmieniają", () => {
    if (planned.menu.warm.length < 2) return;
    for (const [i, c] of cookings.entries())
      if (i) expect(c.warm.id, c.iso).not.toBe(cookings[i - 1].warm.id);
  });

  test("zakupy: wszystko na liście, w paczkach", () => {
    const pantry = shopping(totalNeed(cookings), "pantry");
    const lines = [...pantry, ...cookings.flatMap((c) => shopping(c.need, "fresh"))];
    const listed = new Set(lines.map((line) => line.id));
    const bad: string[] = [];
    for (const c of cookings)
      for (const [id, grams] of c.need)
        if (grams > 0 && !foodOf(id).staple && !listed.has(id)) bad.push(`${id} nie ma na liście`);
    for (const { food, grams } of lines) {
      if (food.buy === "g") bad.push(`${food.name}: ${buyText(food, grams)}`);
      if (typeof food.buy === "object" && Math.ceil(grams / food.buy.size - 1e-9) > 40)
        bad.push(`${food.name}: ${buyText(food, grams)}`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });
});
