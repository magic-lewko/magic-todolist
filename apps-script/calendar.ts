import { addDays } from "../src/lib/dates.ts";
import type {
  Assignee,
  CalendarEvent,
  ClockTime,
  Household,
  IsoDate,
  Snapshot,
} from "../src/lib/types.ts";

/**
 * The shared Google calendar "Dom" as the script logic sees it. google-calendar.ts talks to Google,
 * test-kit.ts keeps the same calendar in memory. Every time is local to the sheet.
 */

export interface LocalTime {
  date: IsoDate;
  time: ClockTime;
}

export interface NewItem {
  title: string;
  place: string;
  allDay: boolean;
  /** All-day: "00:00" of the first day and of the day after the last one, as Google keeps them. */
  start: LocalTime;
  end: LocalTime;
  /** Google event colour "1".."11", "" for the calendar's own colour. */
  color: string;
  tags: Record<string, string>;
}

export interface CalendarItem extends NewItem {
  id: string;
  creators: string[];
}

export interface CalendarPort {
  /** Every event that overlaps [from 00:00, to 00:00), in one read. */
  list(from: IsoDate, to: IsoDate): CalendarItem[];
  get(id: string): CalendarItem | null;
  /** Returns the id of the new event. */
  create(item: NewItem): string;
  /** Sets the title, the times, the colour and the given tags; other tags and the place stay. */
  update(id: string, item: NewItem): void;
  /** Deleting an event that is already gone is not an error. */
  remove(id: string): void;
  /** The e-mail of the sheet owner (the id of their default calendar). */
  ownerEmail(): string;
}

export const TAG = { id: "mtl_id", who: "mtl_who", task: "mtl_task" } as const;
export const TAG_KEYS: readonly string[] = Object.values(TAG);

/** Google event colours by person: 7 Peacock, 3 Grape, 5 Banana. */
export const COLOR: Readonly<Record<string, string>> = { p1: "7", p2: "3", both: "5" };

/** What the app reads: from a week back to 8 weeks ahead. */
export const WINDOW = { back: 7, ahead: 56 } as const;

/** Thrown for the rest of a request after the calendar failed once. */
export class CalendarDown extends Error {}

/** Logs a calendar failure once: the later CalendarDown of the same request says nothing new. */
export function report(log: (error: unknown) => void, error: unknown): void {
  if (!(error instanceof CalendarDown)) log(error);
}

/** One failure is enough: the rest of the request leaves the calendar alone and the sheet goes on. */
export function guarded(port: CalendarPort | null): CalendarPort | null {
  if (!port) return null;
  let broken = false;
  const wrap =
    <A extends unknown[], R>(call: (...args: A) => R) =>
    (...args: A): R => {
      if (broken) throw new CalendarDown("the calendar failed earlier in this request");
      try {
        return call(...args);
      } catch (error) {
        broken = true;
        throw error;
      }
    };
  return {
    list: wrap((from: IsoDate, to: IsoDate) => port.list(from, to)),
    get: wrap((id: string) => port.get(id)),
    create: wrap((item: NewItem) => port.create(item)),
    update: wrap((id: string, item: NewItem) => port.update(id, item)),
    remove: wrap((id: string) => port.remove(id)),
    ownerEmail: wrap(() => port.ownerEmail()),
  };
}

function isAssignee(value: string | undefined, household: Household): value is Assignee {
  return value === "both" || household.people.some((person) => person.id === value);
}

/** Tag from the app first, then the colour someone chose, then who typed the event in. */
export function eventWho(item: CalendarItem, household: Household, owner: () => string): Assignee {
  const tagged = item.tags[TAG.who];
  if (isAssignee(tagged, household)) return tagged;
  const colored = Object.keys(COLOR).find((who) => COLOR[who] === item.color);
  if (colored && isAssignee(colored, household)) return colored;
  const creators = item.creators.map((email) => email.trim().toLowerCase());
  if (creators.length === 0 || creators.includes(owner())) return "p1";
  return household.mode === "solo" ? "p1" : "p2";
}

/** A repeating event comes once per day with the same Google id; the app needs unique ids. */
function uniqueId(id: string, date: IsoDate, seen: Set<string>): string {
  let candidate = seen.has(id) ? `${id}#${date}` : id;
  for (let count = 2; seen.has(candidate); count += 1) candidate = `${id}#${date}#${count}`;
  seen.add(candidate);
  return candidate;
}

export function toEvent(item: CalendarItem, who: Assignee, seen: Set<string>): CalendarEvent {
  const id = uniqueId(item.tags[TAG.id] || item.id, item.start.date, seen);
  const common = { id, who, title: item.title, place: item.place, date: item.start.date };
  if (!item.allDay) {
    return { ...common, endDate: item.end.date, start: item.start.time, end: item.end.time };
  }
  const last = addDays(item.end.date, -1);
  return {
    ...common,
    endDate: last < item.start.date ? item.start.date : last,
    start: null,
    end: null,
  };
}

const order = (event: CalendarEvent) => `${event.date} ${event.start ?? ""}`;

type CalendarPart = Pick<Snapshot, "events" | "calendarReady">;

/** One read of the window. Without the calendar the app says so, and the rest still loads. */
export function readEvents(
  calendar: CalendarPort | null,
  household: Household,
  today: IsoDate,
  log: (error: unknown) => void,
): CalendarPart {
  if (!calendar) return { events: [], calendarReady: false };
  try {
    const items = calendar.list(addDays(today, -WINDOW.back), addDays(today, WINDOW.ahead + 1));
    let owner: string | null = null;
    const ownerEmail = () => (owner ??= calendar.ownerEmail().trim().toLowerCase());
    const seen = new Set<string>();
    const events = items.map((item) => toEvent(item, eventWho(item, household, ownerEmail), seen));
    events.sort((a, b) => order(a).localeCompare(order(b)));
    return { events, calendarReady: true };
  } catch (error) {
    log(error);
    return { events: [], calendarReady: false };
  }
}
