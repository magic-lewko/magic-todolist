import type { BlockId, Breakfast } from "./data/dishes.ts";
import { cookingDays, saladDays, snacks } from "./data/dishes.ts";
import type { Per } from "./data/foods.ts";
import { boxRange, planDay, scoreOf, type Units } from "./day.ts";
import type { Fitted } from "./fit.ts";
import { dishMacros, macros, mix, type Macros } from "./macros.ts";
import type { Menu } from "./menu.ts";

/** How many boxes a day suit a person: the count that fits every dish of the menu best. */

const NUTS = macros(snacks.nuts);
const BANANA = macros(snacks.banana);

export function unitOf(breakfast: Macros, box: Macros, shake: Macros): Units {
  return { breakfast, box, shake, nuts: NUTS, banana: BANANA };
}

/** The share of salad boxes over a plan: half the boxes on the days a salad keeps, none after. */
const saladShare =
  cookingDays.reduce((sum, c) => sum + Math.min(saladDays, c.days) / c.days, 0) /
  cookingDays.length /
  2;

/** Every box and breakfast pair of the menu, those within 5 kcal of each other counted once. */
function unitsOf(menu: Menu, breakfastList: Fitted<Breakfast>[], shake: Macros) {
  const units = new Map<string, { unit: Units; n: number }>();
  const breakfastMacros = breakfastList.map(dishMacros);
  for (const warm of menu.warm) {
    for (const salad of menu.salad) {
      const box = mix(dishMacros(warm), dishMacros(salad), saladShare);
      for (const breakfast of breakfastMacros) {
        const key = `${Math.round(box.kcal / 5)}:${Math.round(breakfast.kcal / 5)}`;
        const same = units.get(key);
        if (same) same.n++;
        else units.set(key, { unit: unitOf(breakfast, box, shake), n: 1 });
      }
    }
  }
  return [...units.values()];
}

/** The boxes a day that fit every dish of the menu best; breakfast and snacks make up the rest. */
export function boxesPerDay(
  kcal: number,
  menu: Menu,
  breakfastList: Fitted<Breakfast>[],
  noSnacks: ReadonlySet<BlockId>,
  shake: Per,
): number {
  const units = unitsOf(menu, breakfastList, macros(shake));
  let best = boxRange[0];
  let bestScore = Infinity;
  for (let boxes = boxRange[0]; boxes <= boxRange[1]; boxes++) {
    const score = units.reduce(
      (sum, { unit, n }) => sum + n * scoreOf(planDay(kcal, unit, noSnacks, boxes), kcal),
      0,
    );
    if (score < bestScore) {
      bestScore = score;
      best = boxes;
    }
  }
  return best;
}
