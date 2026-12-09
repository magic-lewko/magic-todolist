import { addDays } from "../dates.ts";
import type { IsoDate } from "../types.ts";
import {
  blocks,
  saladDays,
  snacks,
  type BlockId,
  type Breakfast,
  type Dish,
  type FromBook,
} from "./data/dishes.ts";
import type { Per } from "./data/foods.ts";
import type { Shake } from "./data/shakes.ts";
import { unitOf } from "./boxes.ts";
import { planDay, type Counts, type DayPlan } from "./day.ts";
import type { Fitted } from "./fit.ts";
import { dishMacros, macros, mix, type Macros } from "./macros.ts";
import type { DishKind, Kind, Menu } from "./menu.ts";
import type { Meal, Member } from "./model.ts";
import { cookingDayOf, daysFrom, mod, turnOf } from "./plan-dates.ts";

/** The cookings of a plan with their menu, each person's day and the grams they need. */

export interface Choices {
  members: Member[];
  /** Days nobody eats from the boxes. */
  off: ReadonlySet<IsoDate>;
  /** swapKey() -> a dish id picked instead of the turn's one. */
  swaps: Readonly<Record<string, string>>;
  menu: Menu;
  /** Boxes a day for each member, in order. */
  boxes: number[];
  /** True when everyone has their own breakfast. */
  own: boolean;
  /** Each member's breakfasts: the shared ones, or their own. */
  breakfasts: Fitted<Breakfast>[][];
  /** Snacks each member does not eat. */
  noSnacks: ReadonlySet<BlockId>[];
  /** The shake of the shake block. */
  shake: Per;
}

/** A day of one person on which a shake takes the place of a meal. */
export interface ShakeDay {
  day: IsoDate;
  /** The person's place in the plan. */
  member: number;
  swaps: { meal: Meal; shake: Shake }[];
  before: Macros;
  macros: Macros;
}

export interface Cooking {
  /** The day of cooking. */
  iso: IsoDate;
  /** The days it feeds that someone eats. */
  days: number;
  warm: Fitted<Dish>;
  salad: Fitted<Dish>;
  /** Each member's breakfast, in order; the same one when they share. */
  breakfasts: Fitted<Breakfast>[];
  /** The days each dish is eaten: a salad only on the first ones. */
  served: Record<DishKind, IsoDate[]>;
  /** One box: warm dish and salad in the share the cooking makes them. */
  box: Macros;
  /** A day for each member, in order. */
  plans: DayPlan[];
  /** The whole family for all its days. */
  counts: Counts;
  boxes: Record<DishKind, number>;
  /** Grams of every food the cooking needs, also those from the book. */
  need: Map<string, number>;
  shakeDays: ShakeDay[];
}

/** "2026-12-06:warm", and "2026-12-06:breakfast:<member id>" for someone's own breakfast. */
export function swapKey(iso: IsoDate, kind: Kind, member?: string): string {
  return [iso, kind, member].filter(Boolean).join(":");
}

/** A dish's foods and those only its book has, by id. */
export function gramsOf(dish: { per: Per; book?: FromBook }): [string, number][] {
  return Object.entries({ ...dish.per, ...dish.book?.extra }).filter(
    (entry): entry is [string, number] => typeof entry[1] === "number",
  );
}

export function addNeed(
  need: Map<string, number>,
  dish: { per: Per; book?: FromBook },
  times: number,
): void {
  if (times <= 0) return;
  for (const [id, grams] of gramsOf(dish)) {
    if (grams) need.set(id, (need.get(id) ?? 0) + grams * times);
  }
}

function pick<T extends { id: string }>(list: T[], turn: number, swap: string | undefined): T {
  return list.find((dish) => dish.id === swap) ?? list[mod(turn, list.length)];
}

function picksFor(date: IsoDate, choices: Choices) {
  const turn = turnOf(date);
  const { menu, members, swaps, own } = choices;
  return {
    warm: pick(menu.warm, turn, swaps[swapKey(date, "warm")]),
    salad: pick(menu.salad, turn, swaps[swapKey(date, "salad")]),
    breakfasts: members.map((member, i) =>
      pick(
        choices.breakfasts[i],
        own ? turn + i : turn,
        swaps[swapKey(date, "breakfast", own ? member.id : "")],
      ),
    ),
  };
}

type Picks = ReturnType<typeof picksFor>;

/** Half the boxes are salad on its days, the rest warm dish. */
function boxSplit(perDay: number[], eaten: number, fresh: number): Record<DishKind, number> {
  const daily = perDay.reduce((sum, n) => sum + n, 0);
  const salad = Math.floor((daily * fresh) / 2);
  return { warm: daily * eaten - salad, salad };
}

function needOf(
  picks: Picks,
  plans: DayPlan[],
  cooking: Pick<Cooking, "boxes" | "counts" | "days">,
  shake: Per,
) {
  const need = new Map<string, number>();
  plans.forEach((plan, i) =>
    addNeed(need, picks.breakfasts[i], plan.counts.breakfast * cooking.days),
  );
  addNeed(need, picks.warm, cooking.boxes.warm);
  addNeed(need, picks.salad, cooking.boxes.salad);
  addNeed(need, { per: shake }, cooking.counts.shake);
  addNeed(need, { per: snacks.nuts }, cooking.counts.nuts);
  addNeed(need, { per: snacks.banana }, cooking.counts.banana);
  return need;
}

function totalCounts(plans: DayPlan[], days: number): Counts {
  const entries = blocks.map(({ id }) => [
    id,
    plans.reduce((sum, plan) => sum + plan.counts[id], 0) * days,
  ]);
  return Object.fromEntries(entries) as Counts;
}

function cookingOn(date: IsoDate, length: number, last: IsoDate, choices: Choices): Cooking | null {
  const eaten = daysFrom(date, addDays(date, length - 1)).filter(
    (day) => day <= last && !choices.off.has(day),
  );
  if (!eaten.length || !choices.members.length) return null;
  const fresh = eaten.filter((day) => day < addDays(date, saladDays));
  const picks = picksFor(date, choices);
  const boxes = boxSplit(choices.boxes, eaten.length, fresh.length);
  const box = mix(
    dishMacros(picks.warm),
    dishMacros(picks.salad),
    boxes.salad / (boxes.warm + boxes.salad),
  );
  const shake = macros(choices.shake);
  const plans = choices.members.map((member, i) =>
    planDay(
      member.kcal,
      unitOf(dishMacros(picks.breakfasts[i]), box, shake),
      choices.noSnacks[i],
      choices.boxes[i],
    ),
  );
  const counts = totalCounts(plans, eaten.length);
  const days = eaten.length;
  const need = needOf(picks, plans, { boxes, counts, days }, choices.shake);
  const served = { warm: eaten, salad: boxes.salad ? fresh : [] };
  return { iso: date, days, ...picks, served, box, plans, counts, boxes, need, shakeDays: [] };
}

/** Every cooking of a plan, from its first day to its last; the last feeds only up to the end. */
export function cookingsBetween(from: IsoDate, to: IsoDate, choices: Choices): Cooking[] {
  return daysFrom(from, to).flatMap((day) => {
    const cookingDay = cookingDayOf(day);
    const cooking = cookingDay ? cookingOn(day, cookingDay.days, to, choices) : null;
    return cooking ? [cooking] : [];
  });
}
