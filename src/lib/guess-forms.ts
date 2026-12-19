import { inWindow, type DateWindow } from "./calendar.ts";
import { startDay, type FormDay } from "./event-form.ts";
import { eventOf, passedToday, shopOf } from "./guess-items.ts";
import type { Guess, GuessContext } from "./guess.ts";
import { guessSection } from "./shop.ts";
import type { Assignee, ClockTime, IsoDate } from "./types.ts";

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
