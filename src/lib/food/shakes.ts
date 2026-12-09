import type { IsoDate } from "../types.ts";
import type { FoodId, Per } from "./data/foods.ts";
import { DEFAULT_SHAKE, shakes, type Shake } from "./data/shakes.ts";
import { addNeed, gramsOf, type Cooking, type ShakeDay } from "./cooking.ts";
import { dishMacros, macros, plus, type Macros } from "./macros.ts";
import type { CustomShake, Member, ShakeSwap } from "./model.ts";

/** Shakes: the catalogue with the ones made up on this phone, and a shake in place of a meal. */

export function allShakes(custom: readonly CustomShake[]): Shake[] {
  return [...shakes, ...custom.map((shake) => ({ ...shake, group: "own" as const, steps: [] }))];
}

/** The shake with this id; the plain protein shake when it is gone. */
export function shakeOf(id: string, custom: readonly CustomShake[]): Shake {
  const all = allShakes(custom);
  return (
    all.find((shake) => shake.id === id) ??
    all.find((shake) => shake.id === DEFAULT_SHAKE) ??
    all[0]
  );
}

export function shakeMacros(shake: { per: Per }): Macros {
  return macros(shake.per);
}

/** The foods of a shake that someone in the plan does not eat. */
export function skippedIn(shake: { per: Per }, skip: ReadonlySet<FoodId>): FoodId[] {
  return Object.keys(shake.per).filter((id): id is FoodId => skip.has(id as FoodId));
}

/** One swap per person, day and meal. */
export function swapId(swap: Pick<ShakeSwap, "day" | "member" | "meal">): string {
  return `${swap.day}:${swap.member}:${swap.meal}`;
}

function removeNeed(need: Map<string, number>, dish: { per: Per }, times: number): void {
  for (const [id, grams] of gramsOf(dish)) {
    const left = (need.get(id) ?? 0) - grams * times;
    if (left > 1e-6) need.set(id, left);
    else need.delete(id);
  }
}

interface Resolved {
  swap: ShakeSwap;
  member: number;
  shake: Shake;
}

/** One box less: a salad on the days of salad while there is one, else a warm dish. */
function boxKind(cooking: Cooking, day: IsoDate, boxes: Cooking["boxes"]): "warm" | "salad" {
  return cooking.served.salad.includes(day) && boxes.salad > 0 ? "salad" : "warm";
}

function takeMeal(
  cooking: Cooking,
  item: Resolved,
  out: Pick<Cooking, "need" | "boxes" | "counts">,
) {
  if (item.swap.meal === "breakfast") {
    removeNeed(out.need, cooking.breakfasts[item.member], 1);
    out.counts.breakfast -= 1;
    return;
  }
  const kind = boxKind(cooking, item.swap.day, out.boxes);
  removeNeed(out.need, cooking[kind], 1);
  out.boxes[kind] -= 1;
  out.counts.box -= 1;
}

function mealMacros(cooking: Cooking, item: Resolved): Macros {
  return item.swap.meal === "breakfast" ? dishMacros(cooking.breakfasts[item.member]) : cooking.box;
}

/** The days of the people with a shake in place of a meal, with their kcal before and after. */
function shakeDaysOf(cooking: Cooking, items: Resolved[]): ShakeDay[] {
  const days = new Map<string, ShakeDay>();
  for (const item of items) {
    const key = `${item.swap.day}:${item.member}`;
    const before = cooking.plans[item.member].macros;
    const day = days.get(key) ?? {
      day: item.swap.day,
      member: item.member,
      swaps: [],
      before,
      macros: before,
    };
    const change = plus(shakeMacros(item.shake), mealMacros(cooking, item), -1);
    days.set(key, {
      ...day,
      swaps: [...day.swaps, { meal: item.swap.meal, shake: item.shake }],
      macros: plus(day.macros, change),
    });
  }
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day) || a.member - b.member);
}

/** A cooking with the shakes in place of meals: fewer boxes or breakfasts, the shakes to buy. */
export function withShakeSwaps(
  cooking: Cooking,
  swaps: readonly ShakeSwap[],
  members: readonly Member[],
  shakeById: (id: string) => Shake,
): Cooking {
  const items = swaps
    .filter((swap) => cooking.served.warm.includes(swap.day))
    .map((swap) => ({
      swap,
      member: members.findIndex((m) => m.id === swap.member),
      shake: shakeById(swap.shake),
    }))
    .filter((item) => item.member >= 0);
  if (!items.length) return cooking;
  const out = {
    need: new Map(cooking.need),
    boxes: { ...cooking.boxes },
    counts: { ...cooking.counts },
  };
  for (const item of items) {
    takeMeal(cooking, item, out);
    addNeed(out.need, item.shake, 1);
  }
  return { ...cooking, ...out, shakeDays: shakeDaysOf(cooking, items) };
}

/** The days from today on that someone eats from the boxes: where a shake can replace a meal. */
export function swapDays(cookings: readonly Cooking[], today: IsoDate): IsoDate[] {
  return cookings.flatMap((cooking) => cooking.served.warm).filter((day) => day >= today);
}

/** The grams typed for a shake of one's own; a food typed twice adds up, nothing below 1 g. */
export function perFromRows(rows: readonly { food: FoodId; grams: number }[]): Per {
  const per: Per = {};
  for (const { food, grams } of rows) {
    const value = Number(grams);
    if (Number.isFinite(value) && value >= 1) per[food] = Math.min(2000, (per[food] ?? 0) + value);
  }
  return per;
}
