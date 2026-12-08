import type { Change, FieldValues } from "../src/lib/protocol.ts";
import { addDays, daysBetween } from "../src/lib/dates.ts";
import type { Assignee, CalendarEvent, ClockTime, IsoDate, Person } from "../src/lib/types.ts";
import { COLOR, report, TAG, type CalendarPort, type NewItem } from "./calendar.ts";
import { InvalidValue } from "./codecs.ts";
import { logChange, type Outcome, type Run } from "./run.ts";

/** Events added in the app ("+", "Wydarzenie"): create only. Editing is done in Google Calendar. */

export const CALENDAR_LOG = "Kalendarz Dom";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const LONGEST_DAYS = 366;

type NewEvent = Omit<CalendarEvent, "id">;

function text(value: unknown, required: boolean): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (trimmed.length > 500 || (required && trimmed === "")) throw new InvalidValue("bad text");
  return trimmed;
}

function date(value: unknown): IsoDate {
  if (typeof value !== "string" || !ISO.test(value) || addDays(value, 0) !== value) {
    throw new InvalidValue("bad date");
  }
  return value;
}

function clock(value: unknown): ClockTime | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !CLOCK.test(value)) throw new InvalidValue("bad time");
  return value;
}

function assignee(value: unknown, people: Person[]): Assignee {
  if (value === "both" || people.some((person) => person.id === value)) return value as Assignee;
  throw new InvalidValue("bad person");
}

/** Timed: both times, the end not before the start. All-day: no times. At most a year long. */
function checkSpan(event: NewEvent): void {
  if ((event.start === null) !== (event.end === null)) throw new InvalidValue("one time only");
  const days = daysBetween(event.date, event.endDate);
  if (days < 0 || days > LONGEST_DAYS) throw new InvalidValue("bad end date");
  if (days === 0 && event.start !== null && (event.end ?? "") < event.start) {
    throw new InvalidValue("ends before it starts");
  }
}

export function newEvent(values: FieldValues, people: Person[]): NewEvent {
  const start = date(values.date);
  const event: NewEvent = {
    who: assignee(values.who, people),
    title: text(values.title, true),
    place: text(values.place, false),
    date: start,
    endDate: values.endDate ? date(values.endDate) : start,
    start: clock(values.start),
    end: clock(values.end),
  };
  checkSpan(event);
  return event;
}

export function eventItem(event: NewEvent, rowId: string): NewItem {
  const allDay = event.start === null;
  return {
    title: event.title,
    place: event.place,
    allDay,
    start: { date: event.date, time: event.start ?? "00:00" },
    end: allDay
      ? { date: addDays(event.endDate, 1), time: "00:00" }
      : { date: event.endDate, time: event.end ?? "00:00" },
    color: COLOR[event.who] ?? "",
    tags: { [TAG.id]: rowId, [TAG.who]: event.who },
  };
}

/** The event may be there already when the answer to the first try got lost. */
function createOnce(calendar: CalendarPort, item: NewItem, rowId: string): void {
  const near = calendar.list(item.start.date, addDays(item.end.date, 1));
  if (near.some((found) => found.tags[TAG.id] === rowId)) return;
  calendar.create(item);
}

/** Without the calendar the event waits on the phone: the sheet cannot keep it. */
export function applyEvent(run: Run, change: Change): Outcome {
  if (change.action !== "create") return "skipped";
  if (!run.calendar) return "later";
  const event = newEvent(change.values, run.context.people);
  try {
    createOnce(run.calendar, eventItem(event, change.rowId), change.rowId);
  } catch (error) {
    report(run.log, error);
    return "later";
  }
  logChange(run, CALENDAR_LOG, change, `dodano: ${event.title}`);
  return "applied";
}
