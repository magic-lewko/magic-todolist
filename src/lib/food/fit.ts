import { bases, snacks, type BlockId, type Dish, type FromBook } from "./data/dishes.ts";
import { foods, insteadOf, isFood, type FoodId, type Per } from "./data/foods.ts";
import { capital, fill } from "./format.ts";
import { addGrams, dishMacros, macros } from "./macros.ts";

/** A dish as this family cooks it: foods someone does not eat swapped or left out, its base. */

export type Fitted<T> = T & {
  /** [unticked food, the one in its place] */
  swapped: [FoodId, FoodId][];
  /** Unticked foods with nothing in their place. */
  dropped: FoodId[];
  /** False when what is left out was a main part of it. */
  fits: boolean;
};

/** As many kcal, but two light foods swap gram for gram. */
export function swapGrams(from: FoodId, to: FoodId, grams: number): number {
  const a = foods[from].per100[0];
  const b = foods[to].per100[0];
  if (!a || !b || (a < 100 && b < 100)) return grams;
  return Math.round((grams * a) / b / 5) * 5;
}

function entries(per: Per): [FoodId, number][] {
  return Object.entries(per).filter(
    (entry): entry is [FoodId, number] => isFood(entry[0]) && !!entry[1],
  );
}

export function fit<T extends { per: Per; book?: FromBook }>(
  dish: T,
  skip: ReadonlySet<FoodId>,
): Fitted<T> {
  const per: Per = {};
  const lost: Per = {};
  const swapped: [FoodId, FoodId][] = [];
  const dropped: FoodId[] = [];
  for (const [id, grams] of entries(dish.per)) {
    const to = skip.has(id) ? insteadOf[id]?.find((other) => !skip.has(other)) : id;
    if (to === id) addGrams(per, id, grams);
    else if (to) {
      addGrams(per, to, swapGrams(id, to, grams));
      swapped.push([id, to]);
    } else {
      lost[id] = grams;
      dropped.push(id);
    }
  }
  const whole = dishMacros(dish);
  const gone = macros(lost);
  const fits = gone.kcal < whole.kcal * 0.25 && gone.protein < whole.protein * 0.3;
  return { ...dish, per, swapped, dropped, fits };
}

const baseIds = Object.keys(bases).filter(isFood);

/** The base a dish is made with: the one picked for it, else its own, else any other you eat. */
export function baseFor(
  dish: Dish,
  picked: FoodId | undefined,
  skip: ReadonlySet<FoodId>,
): FoodId | undefined {
  if (!dish.base) return undefined;
  const usable = (id: FoodId | undefined): id is FoodId =>
    id !== undefined && bases[id] !== undefined && !skip.has(id);
  return [picked, dish.base, ...baseIds].find(usable) ?? dish.base;
}

/** A dish with another base, as many kcal of it in the same place, its name and steps saying so. */
export function withBase(dish: Dish, base = dish.base): Dish {
  const from = dish.base;
  const info = base ? bases[base] : undefined;
  if (!from || !base || !info) return dish;
  const per: Per = {};
  for (const [id, grams] of entries(dish.per)) {
    if (id === from) addGrams(per, base, swapGrams(from, base, grams));
    else addGrams(per, id, grams);
  }
  const words = { with: info.with, base: info.name, cook: info.cook, Cook: capital(info.cook) };
  return {
    ...dish,
    base,
    per,
    name: fill(dish.name, words),
    steps: dish.steps.map((step) => fill(step, words)),
  };
}

/** Snacks made of a food in `skip`; the shake block is made of the picked shake. */
export function noSnacksFor(skip: ReadonlySet<FoodId>, shake: Per = snacks.shake): Set<BlockId> {
  const made: Record<"shake" | "nuts" | "banana", Per> = { ...snacks, shake };
  const ids = ["shake", "nuts", "banana"] as const;
  return new Set(ids.filter((id) => entries(made[id]).some(([food]) => skip.has(food))));
}
