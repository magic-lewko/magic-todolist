import { localDateTime, today } from "./dates.ts";
import type { CalendarEvent, PersonId, PersonStatus, Snapshot } from "./types.ts";

/**
 * The status "Teraz" of one person: a status set by hand while it lasts, else the event of the
 * shared calendar running now (the person's own before a shared one), else an all-day event of
 * today, else nothing with the next event of the day.
 */

export const STATUS_OPTIONS = [
  "W drodze do domu",
  "Na zakupach",
  "Nie przeszkadzać",
  "U lekarza",
  "Śpię",
] as const;

const MANUAL_MINUTES = 60;

export type PersonNow =
  | { kind: "manual"; status: PersonStatus }
  | { kind: "event"; event: CalendarEvent }
  | { kind: "allDay"; event: CalendarEvent }
  | { kind: "none"; next: CalendarEvent | null };

export interface StatusCardText {
  title: string;
  place: string;
  until: string;
  source: string;
  idle: boolean;
}

/** The end of a status set now by hand: one hour later, with its date. */
export function statusUntil(now: Date): string {
  return localDateTime(new Date(now.getTime() + MANUAL_MINUTES * 60_000));
}

/** The person's status set by hand, while it has not ended yet. */
export function manualStatus(snapshot: Snapshot, person: PersonId, now: Date): PersonStatus | null {
  const at = localDateTime(now);
  const found = snapshot.statuses.find((status) => status.person === person);
  if (!found || found.label === "" || !(found.until > at)) return null;
  return found;
}

function belongsTo(event: CalendarEvent, person: PersonId): boolean {
  return event.who === person || event.who === "both";
}

function ownFirst(events: CalendarEvent[], person: PersonId): CalendarEvent | null {
  return events.find((event) => event.who === person) ?? events[0] ?? null;
}

function isTimed(event: CalendarEvent): event is CalendarEvent & { start: string; end: string } {
  return event.start !== null && event.end !== null;
}

/** Timed events running now; the one that started last first, as it says more. */
function runningNow(events: CalendarEvent[], at: string): CalendarEvent[] {
  return events
    .filter(isTimed)
    .filter((event) => `${event.date} ${event.start}` <= at && at < `${event.endDate} ${event.end}`)
    .sort((a, b) => `${b.date} ${b.start}`.localeCompare(`${a.date} ${a.start}`));
}

function allDayOn(events: CalendarEvent[], day: string): CalendarEvent[] {
  return events.filter(
    (event) => event.start === null && event.date <= day && day <= event.endDate,
  );
}

function nextToday(events: CalendarEvent[], day: string, at: string): CalendarEvent | null {
  const later = events
    .filter(isTimed)
    .filter((event) => event.date === day && `${event.date} ${event.start}` > at)
    .sort((a, b) => a.start.localeCompare(b.start));
  return later[0] ?? null;
}

export function personNow(snapshot: Snapshot, person: PersonId, now: Date): PersonNow {
  const status = manualStatus(snapshot, person, now);
  if (status) return { kind: "manual", status };
  const at = localDateTime(now);
  const day = today(now);
  const mine = snapshot.events.filter((event) => belongsTo(event, person));
  const running = ownFirst(runningNow(mine, at), person);
  if (running) return { kind: "event", event: running };
  const allDay = ownFirst(allDayOn(mine, day), person);
  if (allDay) return { kind: "allDay", event: allDay };
  return { kind: "none", next: nextToday(mine, day, at) };
}

function calendarSource(event: CalendarEvent): string {
  return event.who === "both" ? "z kalendarza, wspólne" : "z kalendarza";
}

function noneText(next: CalendarEvent | null): StatusCardText {
  const base = { title: "Nic w kalendarzu", place: "", idle: true };
  if (!next) return { ...base, until: "", source: "do końca dnia" };
  return { ...base, until: `do ${next.start}`, source: `potem: ${next.title}` };
}

/** The lines of a status card. */
export function statusCardText(state: PersonNow): StatusCardText {
  if (state.kind === "manual") {
    const until = `do ${state.status.until.slice(11)}`;
    return {
      title: state.status.label,
      place: "",
      until,
      source: "ustawione ręcznie",
      idle: false,
    };
  }
  if (state.kind === "none") return noneText(state.next);
  const event = state.event;
  const until = state.kind === "event" ? `do ${event.end}` : "cały dzień";
  return {
    title: event.title,
    place: event.place,
    until,
    source: calendarSource(event),
    idle: false,
  };
}
