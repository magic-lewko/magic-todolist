import { inWindow, type DateWindow } from "./calendar.ts";
import { addDays, daysBetween } from "./dates.ts";
import { otherPerson } from "./people.ts";
import type { Assignee, ClockTime, Household, IsoDate, PersonId } from "./types.ts";

/** Choices of the form "Dodaj wydarzenie". Pure functions, the form only holds the state. */

const FIRST_MINUTE = 6 * 60;
const LAST_MINUTE = 23 * 60;

function toMinutes(time: ClockTime): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function toTime(minutes: number): ClockTime {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** 06:00, 06:30 … 23:00 */
export const TIME_OPTIONS: readonly ClockTime[] = Array.from(
  { length: (LAST_MINUTE - FIRST_MINUTE) / 30 + 1 },
  (_, index) => toTime(FIRST_MINUTE + index * 30),
);

export const DEFAULT_START: ClockTime = "18:00";
export const DEFAULT_END: ClockTime = "19:00";

/** "Do" after a new "Od": an hour later when it is not after the start any more (23:00 at most). */
export function endAfter(start: ClockTime, end: ClockTime): ClockTime {
  if (end > start) return end;
  return toTime(Math.min(toMinutes(start) + 60, LAST_MINUTE));
}

export type DayChoice = 0 | 1 | 2 | "other";

export const DAY_CHOICES: { choice: DayChoice; label: string }[] = [
  { choice: 0, label: "Dziś" },
  { choice: 1, label: "Jutro" },
  { choice: 2, label: "Pojutrze" },
  { choice: "other", label: "Inny dzień" },
];

export interface FormDay {
  choice: DayChoice;
  other: IsoDate;
}

/**
 * The day the form starts with: the day selected in Kalendarz when it is today or later
 * ("Dziś", "Jutro", "Pojutrze" or "Inny dzień" with that date), else today.
 */
export function startDay(selected: IsoDate | null, today: IsoDate, window: DateWindow): FormDay {
  const fallback = addDays(today, 3);
  if (selected === null || selected < today || !inWindow(selected, window)) {
    return { choice: 0, other: fallback };
  }
  const ahead = daysBetween(today, selected);
  if (ahead <= 2) return { choice: ahead as 0 | 1 | 2, other: fallback };
  return { choice: "other", other: selected };
}

export function chosenDate(day: FormDay, today: IsoDate): IsoDate {
  return day.choice === "other" ? day.other : addDays(today, day.choice);
}

/** "Dla kogo": "Ty", the other person and "Razem"; only "Ty" and "Razem" in the mode "Tylko ja". */
export function ownerChoices(
  household: Household,
  me: PersonId,
): { who: Assignee; label: string }[] {
  const other = otherPerson(household, me);
  return [
    { who: me, label: "Ty" },
    ...(other ? [{ who: other.id, label: other.name }] : []),
    { who: "both", label: "Razem" },
  ];
}
