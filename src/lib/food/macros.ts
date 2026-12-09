import type { FromBook } from "./data/dishes.ts";
import { foods, isFood, type FoodId, type Per } from "./data/foods.ts";
import { fill, formatNumber } from "./format.ts";
import { texts } from "./data/texts.ts";

/** kcal, protein, fat and carbs of foods, dishes and days. */

export interface Macros {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export const NO_MACROS: Macros = { kcal: 0, protein: 0, fat: 0, carbs: 0 };

export function fromList([kcal, protein, fat, carbs]: readonly number[]): Macros {
  return { kcal, protein, fat, carbs };
}

export function plus(a: Macros, b: Macros, times = 1): Macros {
  return {
    kcal: a.kcal + b.kcal * times,
    protein: a.protein + b.protein * times,
    fat: a.fat + b.fat * times,
    carbs: a.carbs + b.carbs * times,
  };
}

export function macros(per: Per): Macros {
  let sum = NO_MACROS;
  for (const [id, grams] of Object.entries(per)) {
    if (!grams || !isFood(id)) continue;
    sum = plus(sum, fromList(foods[id].per100), grams / 100);
  }
  return sum;
}

/** A dish's macros: its foods, and those only its book has. */
export function dishMacros(dish: { per: Per; book?: FromBook }): Macros {
  const own = macros(dish.per);
  return dish.book ? plus(own, fromList(dish.book.rest)) : own;
}

/** `a` with `share` of it given to `b`: a box that is part warm dish, part salad. */
export function mix(a: Macros, b: Macros, share: number): Macros {
  return plus(plus(NO_MACROS, a, 1 - share), b, share);
}

/** "2528 kcal · 167 g białka" */
export function dayLine(m: Macros): string {
  return fill(texts.menu.day, {
    kcal: formatNumber(Math.round(m.kcal)),
    protein: Math.round(m.protein),
  });
}

/** Adds grams of a food to a recipe, on top of what it has. */
export function addGrams(per: Per, id: FoodId, grams: number): void {
  per[id] = (per[id] ?? 0) + grams;
}
