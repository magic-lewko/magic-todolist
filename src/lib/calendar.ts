import { addDays, daysBetween } from "./dates.ts";
import { isSolo, otherPerson, personName } from "./people.ts";
import type { CalendarEvent, ClockTime, Household, IsoDate, PersonId, Snapshot } from "./types.ts";

/** The Kalendarz screen: the date window, weeks, the events of a day and their labels. */

export const DAYS_BACK = 7;
export const DAYS_AHEAD = 56;

export interface DateWindow {
  first: IsoDate;
  last: IsoDate;
}

/** The days the script reads from the calendar "Dom": a week back to 8 weeks ahead. */
export function calendarWindow(today: IsoDate): DateWindow {
  return { first: addDays(today, -DAYS_BACK), last: addDays(today, DAYS_AHEAD) };
}

export function inWindow(day: IsoDate, window: DateWindow): boolean {
  return day >= window.first && day <= window.last;
}

export function clampToWindow(day: IsoDate, window: DateWindow): IsoDate {
  if (day < window.first) return window.first;
  return day > window.last ? window.last : day;
}

const A_MONDAY = "2024-01-01";
const SHORT_DAYS = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];
const MONTHS = [
  "Styczeń",
  "Luty",
  "Marzec",
  "Kwiecień",
  "Maj",
  "Czerwiec",
  "Lipiec",
  "Sierpień",
  "Wrzesień",
  "Październik",
  "Listopad",
  "Grudzień",
];

/** 0 for Monday to 6 for Sunday. */
function weekdayIndex(day: IsoDate): number {
  return ((daysBetween(A_MONDAY, day) % 7) + 7) % 7;
}

export function weekStart(day: IsoDate): IsoDate {
  return addDays(day, -weekdayIndex(day));
}

/** Monday to Sunday of the week of `day`. */
export function weekDays(day: IsoDate): IsoDate[] {
  const start = weekStart(day);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

/** "Pn" … "Nd" */
export function shortDay(day: IsoDate): string {
  return SHORT_DAYS[weekdayIndex(day)];
}

export function dayNumber(day: IsoDate): number {
  return Number(day.slice(8, 10));
}

/** "Grudzień 2026" */
export function monthTitle(day: IsoDate): string {
  return `${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;
}

/** Whether the arrow can show the previous (-1) or the next (1) week: some of its days are in the window. */
export function canShiftWeek(day: IsoDate, step: -1 | 1, window: DateWindow): boolean {
  const start = weekStart(day);
  return step < 0 ? start > window.first : addDays(start, 7) <= window.last;
}

/** The same weekday a week earlier or later, kept inside the window. */
export function shiftWeek(day: IsoDate, step: -1 | 1, window: DateWindow): IsoDate {
  return clampToWindow(addDays(day, 7 * step), window);
}

export type Whose = "mine" | "other" | "both";

export type Shown = Record<Whose, boolean>;

export const ALL_SHOWN: Shown = { mine: true, other: true, both: true };

export function whose(event: CalendarEvent, me: PersonId): Whose {
  if (event.who === "both") return "both";
  return event.who === me ? "mine" : "other";
}

/** "Twoje", the other person's name or "Wspólne". */
export function whoseLabel(event: CalendarEvent, household: Household, me: PersonId): string {
  if (event.who === "both") return "Wspólne";
  return event.who === me ? "Twoje" : personName(household, event.who);
}

/** "Biuro, Twoje" or only "Wspólne" when there is no place. */
export function eventMeta(event: CalendarEvent, household: Household, me: PersonId): string {
  const owner = whoseLabel(event, household, me);
  return event.place ? `${event.place}, ${owner}` : owner;
}

export interface Chip {
  whose: Whose;
  label: string;
}

/** "Ty", the other person, "Razem"; without the other person in the "Tylko ja" mode. */
export function chips(household: Household, me: PersonId): Chip[] {
  const other = otherPerson(household, me);
  return [
    { whose: "mine", label: "Ty" },
    ...(other ? [{ whose: "other" as const, label: other.name }] : []),
    { whose: "both", label: "Razem" },
  ];
}

/** The events the chips let through. "Tylko ja" never shows the other person's events. */
export function visibleEvents(snapshot: Snapshot, shown: Shown): CalendarEvent[] {
  const solo = isSolo(snapshot.household);
  return snapshot.events.filter((event) => {
    const owner = whose(event, snapshot.me);
    return shown[owner] && !(solo && owner === "other");
  });
}

function lastDay(event: CalendarEvent): IsoDate {
  return event.endDate < event.date ? event.date : event.endDate;
}

/** All-day events cover their last day; a timed event ending at 00:00 does not. */
export function covers(event: CalendarEvent, day: IsoDate): boolean {
  const end = lastDay(event);
  if (day < event.date || day > end) return false;
  if (event.start === null || day === event.date) return true;
  return !(day === end && event.end === "00:00");
}

/**
 * One line of the day list. `time` is the start, "cały dzień", or "do 06:00" on the day an event
 * past midnight ends; `until` is the end shown under the start.
 */
export interface DayEntry {
  event: CalendarEvent;
  whose: Whose;
  kind: "timed" | "allDay" | "ends";
  time: string;
  until: string;
  from: ClockTime;
}

function entryFor(event: CalendarEvent, day: IsoDate, me: PersonId): DayEntry {
  const owner = whose(event, me);
  const end = event.end ?? "";
  if (event.start === null || (day > event.date && day < lastDay(event))) {
    return { event, whose: owner, kind: "allDay", time: "cały dzień", until: "", from: "00:00" };
  }
  if (day > event.date) {
    return { event, whose: owner, kind: "ends", time: `do ${end}`, until: "", from: "00:00" };
  }
  return { event, whose: owner, kind: "timed", time: event.start, until: end, from: event.start };
}

function compareEntries(a: DayEntry, b: DayEntry): number {
  const allDay = a.kind === "allDay";
  if (allDay !== (b.kind === "allDay")) return allDay ? -1 : 1;
  return (
    (allDay ? a.event.date.localeCompare(b.event.date) : a.from.localeCompare(b.from)) ||
    (a.event.end ?? "").localeCompare(b.event.end ?? "") ||
    a.event.title.localeCompare(b.event.title, "pl")
  );
}

/** The events of one day: all-day and multi-day first, then by start. */
export function dayEntries(
  events: readonly CalendarEvent[],
  day: IsoDate,
  me: PersonId,
): DayEntry[] {
  return events
    .filter((event) => covers(event, day))
    .map((event) => entryFor(event, day, me))
    .sort(compareEntries);
}

/** "18:00-19:15", "22:00-06:00", "do 06:00" or "cały dzień". */
export function timeText(entry: DayEntry): string {
  return entry.until ? `${entry.time}-${entry.until}` : entry.time;
}

const DOT_ORDER: Whose[] = ["mine", "other", "both"];

/** One dot per owner with an event on that day, in the order of the chips. */
export function dayDots(events: readonly CalendarEvent[], day: IsoDate, me: PersonId): Whose[] {
  const owners = new Set(events.filter((event) => covers(event, day)).map((e) => whose(e, me)));
  return DOT_ORDER.filter((owner) => owners.has(owner));
}
