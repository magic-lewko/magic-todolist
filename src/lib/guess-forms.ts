import { amountText } from "./budget.ts";
import { inWindow, type DateWindow } from "./calendar.ts";
import { startDay, type FormDay } from "./event-form.ts";
import { choreOf, eventOf, expenseOf, passedToday, shopOf } from "./guess-items.ts";
import type { Guess, GuessContext } from "./guess.ts";
import { guessSection } from "./shop.ts";
import type { Assignee, ClockTime, IsoDate, PersonId } from "./types.ts";

/** "Szczegóły": the full form of the chosen type starts with what the quick field guessed. */

/** `section` null: the form keeps guessing the department from the name. */
export interface ShopStart {
  name: string;
  section: string | null;
}

/** `date` null: the form starts on its own day (the day chosen in Kalendarz, else today). */
export interface EventStart {
  title: string;
  who: Assignee;
  date: IsoDate | null;
  start: ClockTime;
  end: ClockTime;
}

export interface ExpenseStart {
  amount: string;
  category: string;
  note: string;
  date: IsoDate;
  paidBy: PersonId;
}

export interface ChoreStart {
  name: string;
  everyDays: number;
  turn: PersonId;
}

export function shopStart(item: Guess, sections: readonly string[]): ShopStart {
  const { name, section } = shopOf(item, sections);
  return { name, section: section === guessSection(name, sections) ? null : section };
}

export function eventStart(item: Guess, context: GuessContext): EventStart {
  const { title, who, date, start, end } = eventOf(item, context);
  const given = item.day !== null || passedToday(item, context);
  return { title, who, date: given ? date : null, start: start ?? "", end: end ?? "" };
}

/**
 * The event form's day for a guessed date. "Dziś", "Jutro", "Pojutrze" or "Inny dzień" as
 * startDay() gives them; a past day (or one beyond the calendar) stays as "Inny dzień" with that
 * date instead of turning into today, and the form then says whether it can be saved.
 */
export function guessedFormDay(date: IsoDate, today: IsoDate, window: DateWindow): FormDay {
  if (date >= today && inWindow(date, window)) return startDay(date, today, window);
  return { choice: "other", other: date };
}

export function expenseStart(item: Guess, context: GuessContext): ExpenseStart {
  const { date, category, note, paidBy } = expenseOf(item, context);
  const amount = item.amount === null ? "" : amountText(item.amount);
  return { amount, category, note, date, paidBy };
}

export function choreStart(item: Guess, me: PersonId): ChoreStart {
  const { name, everyDays, nextTurn } = choreOf(item, me);
  return { name, everyDays, turn: nextTurn };
}
