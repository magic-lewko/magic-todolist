import type { NewEvent } from "./actions.ts";
import { formatAmount, type NewExpense } from "./budget.ts";
import { calendarWindow, inWindow } from "./calendar.ts";
import { everyLabel } from "./chores.ts";
import { addDays, dayLabel } from "./dates.ts";
import { DEFAULT_START } from "./event-form.ts";
import { shopSection, spendCategory } from "./guess-dictionary.ts";
import { lastWeekday } from "./guess-when.ts";
import { shopName, type Guess, type GuessContext } from "./guess.ts";
import type { TaskDraft, When } from "./tasks.ts";
import type { ClockTime, IsoDate, PersonId } from "./types.ts";

/** What a guess saves as each type, the line that shows it before saving, and what blocks it. */

const NBSP = String.fromCharCode(160);
const LAST_MINUTE = 23 * 60 + 59;
const DEFAULT_EVERY_DAYS = 7;

const pad = (value: number) => String(value).padStart(2, "0");

/** An event from the field lasts an hour, but ends by midnight. */
export function hourLater(start: ClockTime): ClockTime {
  const [hours, minutes] = start.split(":").map(Number);
  const end = Math.min(hours * 60 + minutes + 60, LAST_MINUTE);
  return `${pad(Math.floor(end / 60))}:${pad(end % 60)}`;
}

function whenOf(due: IsoDate | null, today: IsoDate): When {
  if (due === null) return "none";
  if (due === today) return "today";
  return due === addDays(today, 1) ? "tomorrow" : "other";
}

/** A time without a day that has already passed today ("o 7" at 10:34). */
export function passedToday(item: Guess, context: GuessContext): boolean {
  const { now } = context;
  return item.day === null && item.time !== null && now !== undefined && item.time < now;
}

/** A time without a day is today, or tomorrow when it has passed; no time and no day: no date. */
function taskDue(item: Guess, context: GuessContext): IsoDate | null {
  if (item.day !== null || item.time === null) return item.day;
  return passedToday(item, context) ? addDays(context.today, 1) : context.today;
}

/** The task goes to the calendar when it has a time. */
export function taskDraftOf(item: Guess, context: GuessContext): TaskDraft {
  const due = taskDue(item, context);
  const when = whenOf(due, context.today);
  return {
    title: item.text,
    who: item.who,
    when,
    day: when === "other" ? (due ?? "") : "",
    time: due === null ? "" : (item.time ?? ""),
    inCalendar: true,
  };
}

/** The typed day, else the Kalendarz day or today; a passed time today means tomorrow. */
export function eventDate(item: Guess, context: GuessContext): IsoDate {
  if (item.day !== null) return item.day;
  const day = context.eventDay ?? context.today;
  return day === context.today && passedToday(item, context) ? addDays(day, 1) : day;
}

export function eventOf(item: Guess, context: GuessContext): NewEvent {
  const date = eventDate(item, context);
  const start = item.time ?? DEFAULT_START;
  return {
    who: item.who,
    title: item.text,
    place: "",
    date,
    endDate: date,
    start,
    end: hourLater(start),
  };
}

export function shopOf(
  item: Guess,
  sections: readonly string[],
): { name: string; section: string } {
  const name = shopName(item.text);
  return { name, section: shopSection(name, sections) };
}

/** A weekday on an expense is the last such day, never one ahead ("poniedziałek 30 zł"). */
function expenseDate(item: Guess, today: IsoDate): IsoDate {
  return item.weekday === null ? (item.day ?? today) : lastWeekday(item.weekday, today);
}

export function expenseOf(item: Guess, context: GuessContext): NewExpense {
  return {
    date: expenseDate(item, context.today),
    amount: item.amount ?? 0,
    category: spendCategory(item.text, context.household.budget),
    note: item.text,
    paidBy: item.who === "both" ? context.me : item.who,
  };
}

export function choreOf(item: Guess, me: PersonId) {
  return {
    name: item.text,
    everyDays: item.everyDays ?? DEFAULT_EVERY_DAYS,
    nextTurn: item.who === "both" ? me : item.who,
  };
}

/** Why the guess cannot be saved yet, or null. */
export function problemOf(item: Guess, context: GuessContext): string | null {
  if (item.type === "expense") {
    return item.amount === null ? "Dopisz kwotę, na przykład 45,90." : null;
  }
  const name = item.type === "shop" ? shopName(item.text) : item.text;
  if (name === "") return "Dopisz, co to jest.";
  const window = calendarWindow(context.today);
  if (item.type === "event" && !inWindow(eventOf(item, context).date, window)) {
    return "Kalendarz Dom sięga tydzień wstecz i 8 tygodni naprzód.";
  }
  return null;
}

const at = (time: ClockTime) => `o${NBSP}${time}`;

function taskLine(item: Guess, context: GuessContext): string {
  const due = taskDue(item, context);
  if (due === null) return `${item.text}, bez terminu`;
  const time = item.time ? ` ${at(item.time)}` : "";
  return `${item.text}, ${dayLabel(due, context.today)}${time}`;
}

function expenseLine(item: Guess, context: GuessContext): string {
  const expense = expenseOf(item, context);
  const parts = [formatAmount(expense.amount), expense.category, expense.note];
  if (expense.date !== context.today) parts.push(dayLabel(expense.date, context.today));
  return parts.filter((part) => part !== "").join(", ");
}

/** The line above the chips: "Dentysta, jutro o 18:00, w kalendarzu Dom". */
export function describe(item: Guess, context: GuessContext): string {
  const problem = problemOf(item, context);
  if (problem) return problem;
  if (item.type === "task") return taskLine(item, context);
  if (item.type === "expense") return expenseLine(item, context);
  if (item.type === "chore")
    return `${item.text}, ${everyLabel(choreOf(item, context.me).everyDays)}`;
  if (item.type === "shop") {
    const { name, section } = shopOf(item, context.household.sections);
    return `${name} na liście zakupów, dział ${section}`;
  }
  const event = eventOf(item, context);
  return `${item.text}, ${dayLabel(event.date, context.today)} ${at(event.start ?? "")}, w${NBSP}kalendarzu Dom`;
}
