import { addDays, daysBetween } from "../dates.ts";
import type { IsoDate } from "../types.ts";
import { cookingDays } from "./data/dishes.ts";

/** The days of a plan: cooking days, the turn of the dishes, the days of a calendar. */

export function weekdayOf(day: IsoDate): number {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date).getDay();
}

/** Sunday or Wednesday with the days it feeds; undefined on the other days. */
export function cookingDayOf(day: IsoDate): { weekday: number; days: number } | undefined {
  const weekday = weekdayOf(day);
  return cookingDays.find((cooking) => cooking.weekday === weekday);
}

/** The next cooking days from a date on, that date included. */
export function cookingDaysFrom(from: IsoDate, count: number): IsoDate[] {
  const list: IsoDate[] = [];
  for (let day = from; list.length < count; day = addDays(day, 1)) {
    if (cookingDayOf(day)) list.push(day);
  }
  return list;
}

/** Every day from `from` to `to`, both included. */
export function daysFrom(from: IsoDate, to: IsoDate): IsoDate[] {
  const length = daysBetween(from, to) + 1;
  return Array.from({ length: Math.max(0, length) }, (_, i) => addDays(from, i));
}

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/**
 * Dishes turn over from the first Sunday of 2026, so every phone shows the same menu: the Sunday
 * of week w is turn 2w, its Wednesday 2w + 1.
 */
const FIRST_SUNDAY = "2026-01-04";

export function turnOf(day: IsoDate): number {
  const days = daysBetween(FIRST_SUNDAY, day);
  return Math.floor(days / 7) * 2 + (mod(days, 7) === 3 ? 1 : 0);
}

/** The last day of a plan: start + length - 1. */
export function lastDay(start: IsoDate, length: number): IsoDate {
  return addDays(start, length - 1);
}
