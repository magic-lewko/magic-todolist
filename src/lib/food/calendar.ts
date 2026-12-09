import { addDays, longDate } from "../dates.ts";
import type { IsoDate } from "../types.ts";
import { lastDay, weekdayOf, daysFrom } from "./plan-dates.ts";
import { shortDate } from "./view.ts";

/** The plan as a calendar: whole weeks from Monday to Sunday around its days. */

export interface CalendarDay {
  iso: IsoDate;
  /** Day of the month. */
  n: number;
  /** "gru" on the plan's first day and on every 1st, else empty. */
  month: string;
  inPlan: boolean;
  past: boolean;
  eat: boolean;
  cook: boolean;
  weekend: boolean;
  label: string;
}

export function planWeeks(
  start: IsoDate,
  length: number,
  off: ReadonlySet<IsoDate>,
  cooks: ReadonlySet<IsoDate>,
  today: IsoDate,
): CalendarDay[] {
  const end = lastDay(start, length);
  const first = addDays(start, -((weekdayOf(start) + 6) % 7));
  const last = addDays(end, (7 - weekdayOf(end)) % 7);
  return daysFrom(first, last).map((iso) => {
    const n = Number(iso.slice(8));
    const weekday = weekdayOf(iso);
    return {
      iso,
      n,
      month: n === 1 || iso === start ? shortDate(iso).split(/\s/)[1] : "",
      inPlan: iso >= start && iso <= end,
      past: iso < today,
      eat: !off.has(iso),
      cook: cooks.has(iso),
      weekend: weekday === 0 || weekday === 6,
      label: longDate(iso),
    };
  });
}
