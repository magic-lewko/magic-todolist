import type { NewEvent } from "./actions.ts";
import { ASSISTANT } from "./assistant.ts";
import { calendarWindow, inWindow } from "./calendar.ts";
import { addDays, dayLabel } from "./dates.ts";
import { DEFAULT_START } from "./event-form.ts";
import { shopSection } from "./guess-dictionary.ts";
import { shopName, type AddType, type Guess, type GuessContext } from "./guess.ts";
import type { TaskDraft, When } from "./tasks.ts";
import type { ClockTime, IsoDate } from "./types.ts";

/** What a guess saves as each type, the line that shows it before saving, and what blocks it. */

const NBSP = String.fromCharCode(160);
const LAST_MINUTE = 23 * 60 + 59;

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

/** Why the guess cannot be saved yet, or null. */
export function problemOf(item: Guess, context: GuessContext): string | null {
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
  if (item.who === ASSISTANT) {
    const day = due === null ? "" : `, ${dayLabel(due, context.today)}`;
    return `${item.text}${day}, zrobi Asystent`;
  }
  if (due === null) return `${item.text}, bez terminu`;
  const time = item.time ? ` ${at(item.time)}` : "";
  return `${item.text}, ${dayLabel(due, context.today)}${time}`;
}

/** The line above the chips: "Dentysta, jutro o 18:00, w kalendarzu Dom". */
export function describe(item: Guess, context: GuessContext): string {
  const problem = problemOf(item, context);
  if (problem) return problem;
  if (item.type === "task") return taskLine(item, context);
  if (item.type === "shop") {
    const { name, section } = shopOf(item, context.household.sections);
    return `${name} na liście zakupów, dział ${section}`;
  }
  const event = eventOf(item, context);
  return `${item.text}, ${dayLabel(event.date, context.today)} ${at(event.start ?? "")}, w${NBSP}kalendarzu Dom`;
}

const ADDED: Record<AddType, string> = {
  task: "Dodano zadanie",
  shop: "Dodano do zakupów",
  event: "Dodano do kalendarza",
};

/** The line under the field after adding, while it stays open for the next thing (T17). */
export function addedLine(item: Guess): string {
  const name = item.type === "shop" ? shopName(item.text) : item.text;
  if (item.type === "task" && item.who === ASSISTANT) return `Zlecono Asystentowi: ${name}`;
  return `${ADDED[item.type]}: ${name}`;
}
