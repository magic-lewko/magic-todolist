import { dayLabel, daysBetween, localDateTime, today } from "./dates.ts";
import { otherPerson } from "./people.ts";
import { personNow, type PersonNow } from "./status.ts";
import type { CalendarEvent, IsoDate, PersonId, Snapshot } from "./types.ts";

/**
 * The sentences at the top of "Dziś": mine (what now, until when, what next today), the other
 * person's in short, and the next event of both. "Now" is the status set by hand or the calendar,
 * as in src/lib/status.ts. Alone there is only my sentence, and it names the shared events too.
 */

export interface TodaySentences {
  me: string;
  other: string | null;
  together: string | null;
}

const NBSP = String.fromCharCode(160);

const PARTS_OF_DAY = [
  { before: "10:00", label: "Rano" },
  { before: "12:00", label: "Przed południem" },
  { before: "18:00", label: "Po południu" },
] as const;

type Timed = CalendarEvent & { start: string; end: string };

interface Context {
  snapshot: Snapshot;
  now: Date;
  day: IsoDate;
  at: string;
  names: string[];
  alone: boolean;
}

interface NowPart {
  text: string;
  end: string | null;
}

function isTimed(event: CalendarEvent): event is Timed {
  return event.start !== null && event.end !== null;
}

/** Timed events of today that have not started yet, the earliest first. */
function laterToday(events: readonly CalendarEvent[], context: Context): Timed[] {
  return events
    .filter(isTimed)
    .filter((event) => event.date === context.day && `${event.date} ${event.start}` > context.at)
    .sort((a, b) => a.start.localeCompare(b.start));
}

function upperFirst(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** "Siłownia" -> "siłownia" inside a sentence, but not "USG" or a name like "Kuba". */
function lowerFirst(text: string, names: readonly string[]): string {
  const word = text.split(" ")[0];
  const second = word.charAt(1);
  if (names.includes(word) || second !== second.toLowerCase()) return text;
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

function sentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}

/** "do jutra" or "do 14 grudnia". */
function untilDay(endDate: IsoDate, day: IsoDate): string {
  return daysBetween(day, endDate) === 1 ? "do jutra" : `do ${dayLabel(endDate, day)}`;
}

function eventNow(event: CalendarEvent, day: IsoDate): NowPart {
  const later = event.endDate > day;
  if (!isTimed(event)) {
    return {
      text: `${event.title} ${later ? untilDay(event.endDate, day) : "cały dzień"}`,
      end: null,
    };
  }
  if (later)
    return { text: `${event.title} ${untilDay(event.endDate, day)}, ${event.end}`, end: null };
  return { text: `${event.title} do ${event.end}`, end: event.end };
}

function nowPart(state: PersonNow, free: Timed | null, context: Context): NowPart {
  if (state.kind === "manual") {
    const end = state.status.until.slice(11);
    return { text: `${state.status.label} do ${end}`, end };
  }
  if (state.kind !== "none") return eventNow(state.event, context.day);
  if (!context.snapshot.calendarReady) return { text: "Brak danych z kalendarza", end: null };
  if (free) return { text: `Wolne do ${free.start}`, end: free.start };
  return { text: "Wolne do końca dnia", end: null };
}

function nextPart(next: Timed | undefined, end: string | null, names: readonly string[]): string {
  if (!next) return "";
  const title = lowerFirst(next.title, names);
  return next.start === end ? `, potem ${title}` : `, o${NBSP}${next.start} ${title}`;
}

interface PersonLine {
  state: PersonNow;
  now: NowPart;
  next: string;
}

/**
 * What the person does now and the next event of their own today. Shared events count for
 * "Wolne do", but have their own sentence when there are two of us.
 */
function personLine(person: PersonId, context: Context): PersonLine {
  const events = context.snapshot.events;
  const state = personNow(context.snapshot, person, context.now);
  const theirs = laterToday(
    events.filter((event) => event.who === person || event.who === "both"),
    context,
  );
  const own = context.alone ? theirs : theirs.filter((event) => event.who === person);
  const now = nowPart(state, theirs[0] ?? null, context);
  return { state, now, next: nextPart(own[0], now.end, context.names) };
}

function eventOf(state: PersonNow): CalendarEvent | null {
  return state.kind === "event" || state.kind === "allDay" ? state.event : null;
}

function sameEvent(a: PersonNow, b: PersonNow): boolean {
  const event = eventOf(a);
  return event !== null && eventOf(b)?.id === event.id;
}

function otherSentence(name: string, line: PersonLine, mine: PersonLine, names: string[]): string {
  if (sameEvent(line.state, mine.state)) return sentence(`${name} też${line.next}`);
  return sentence(`${name}: ${lowerFirst(line.now.text, names)}${line.next}`);
}

/** "Wieczorem razem: kolacja u rodziców, 19:30." The next event of both today. */
function togetherSentence(context: Context): string | null {
  const shared = context.snapshot.events.filter((event) => event.who === "both");
  const next = laterToday(shared, context)[0];
  if (!next) return null;
  const part = PARTS_OF_DAY.find((item) => next.start < item.before)?.label ?? "Wieczorem";
  return sentence(`${part} razem: ${lowerFirst(next.title, context.names)}, ${next.start}`);
}

export function todaySentences(snapshot: Snapshot, now: Date): TodaySentences {
  const partner = otherPerson(snapshot.household, snapshot.me);
  const context: Context = {
    snapshot,
    now,
    day: today(now),
    at: localDateTime(now),
    names: snapshot.household.people.map((person) => person.name),
    alone: partner === null,
  };
  const mine = personLine(snapshot.me, context);
  const me = sentence(`${upperFirst(mine.now.text)}${mine.next}`);
  if (!partner) return { me, other: null, together: null };
  const other = otherSentence(partner.name, personLine(partner.id, context), mine, context.names);
  return { me, other, together: togetherSentence(context) };
}
