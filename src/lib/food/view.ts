import { addDays, longDate } from "../dates.ts";
import { isSolo } from "../people.ts";
import type { Household, IsoDate, PersonId } from "../types.ts";
import { foods, type FoodId } from "./data/foods.ts";
import { texts } from "./data/texts.ts";
import type { Cooking, ShakeDay } from "./cooking.ts";
import { capital, fill, formatNumber, nb } from "./format.ts";
import type { Meal, Member } from "./model.ts";
import { weekdayOf } from "./plan-dates.ts";

/** Words the screens of Jedzonko show: names, dates and what changed in a dish. */

const MONTHS = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];

/** The people of the household eat at first: only this phone's person when alone. */
export function defaultMembers(household: Household, me: PersonId): Member[] {
  const mine = household.people.filter((person) => person.id === me);
  const others = household.people.filter((person) => person.id !== me);
  const people = isSolo(household) ? mine : [...mine, ...others];
  const named = people.length ? people : [{ id: "p1", name: "" }];
  return named.map((person, i) => ({
    id: person.id,
    name: person.name,
    kcal: i === 0 ? 2500 : 2000,
    skip: [],
    hidden: [],
  }));
}

export function memberName(name: string, index: number): string {
  return name.trim() || fill(texts.who.namePlaceholder, { n: index + 1 });
}

/** "Dziś" or "Niedziela, 13 grudnia". */
export function dateLabel(day: IsoDate, today: IsoDate): string {
  return day === today ? capital(texts.menu.today) : longDate(day);
}

/** "13 gru". */
export function shortDate(day: IsoDate): string {
  const [, month, date] = day.split("-").map(Number);
  return `${date}${nb}${MONTHS[month - 1]}`;
}

/** "pn", "wt" … "nd". */
export function weekdayShort(day: IsoDate): string {
  return texts.when.weekdays[(weekdayOf(day) + 6) % 7];
}

/** "pn 14 gru". */
export function dayShort(day: IsoDate): string {
  return `${weekdayShort(day)} ${shortDate(day)}`;
}

/** "nd-wt", or "nd, wt" with a day off between. */
export function daysText(days: readonly IsoDate[]): string {
  const joined = days.every((day, i) => i === 0 || addDays(days[i - 1], 1) === day);
  const last = days.at(-1);
  if (joined && last && days.length > 1) return `${weekdayShort(days[0])}-${weekdayShort(last)}`;
  return days.map(weekdayShort).join(", ");
}

/** What a cooking makes: "Kurczak gyros z ryżem · Sałatka z tuńczykiem". */
export function dishNames(cooking: Cooking): string {
  return [cooking.warm.name, cooking.boxes.salad ? cooking.salad.name : ""]
    .filter(Boolean)
    .join(" · ");
}

export function foodName(id: FoodId): string {
  return foods[id].label ?? foods[id].short;
}

/** "Zamiana: kurczak → indyk. Bez: feta." */
export function changesText(dish: { swapped: [FoodId, FoodId][]; dropped: FoodId[] }): string {
  const swapped = dish.swapped.map(([from, to]) => `${foods[from].short} → ${foods[to].short}`);
  const dropped = dish.dropped.map((id) => foods[id].short);
  return [
    swapped.length ? `${texts.menu.changed}: ${swapped.join(", ")}.` : "",
    dropped.length ? `${texts.menu.without}: ${dropped.join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** "Zielony zamiast śniadania". */
export function shakeSwapText(meal: Meal, shake: string): string {
  return fill(texts.shakes.swap.line, { shake, meal: texts.shakes.swap.instead[meal] });
}

/** "2350 kcal · 160 g białka, było 2500 kcal". */
export function shakeDayResult(day: ShakeDay): string {
  return fill(texts.shakes.swap.result, {
    kcal: formatNumber(Math.round(day.macros.kcal)),
    protein: Math.round(day.macros.protein),
    before: formatNumber(Math.round(day.before.kcal)),
  });
}

/** "pn 14 gru: Zielony zamiast śniadania · 2350 kcal · 160 g białka, było 2500 kcal". */
export function shakeDayText(day: ShakeDay): string {
  const swaps = day.swaps.map((swap) => shakeSwapText(swap.meal, swap.shake.name)).join(", ");
  return `${dayShort(day.day)}: ${swaps} · ${shakeDayResult(day)}`;
}
