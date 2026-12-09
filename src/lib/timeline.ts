import { otherPerson, person } from "./people.ts";
import type { Assignee, CalendarEvent, IsoDate, Person, Snapshot } from "./types.ts";

/**
 * The day plan on "Dziś": 06:00 to 24:00 of today, one lane per person (me first), each lane with
 * the person's and the shared timed events. All-day events of today are chips above it.
 */

const DAY_START = 6 * 60;
const DAY_END = 24 * 60;
const TITLE_MIN_WIDTH = 14;

export const TICKS = [6, 9, 12, 15, 18, 21, 24].map((hour) => ({
  hour,
  left: percent(hour * 60),
}));

export interface TimelineBlock {
  id: string;
  who: Assignee;
  title: string;
  label: string;
  left: number;
  width: number;
  /** Minute of the day the block ends at on the plan. */
  end: number;
  showTitle: boolean;
}

export interface TimelineLane {
  person: Person;
  blocks: TimelineBlock[];
}

export interface DayChip {
  id: string;
  who: Assignee;
  title: string;
}

function percent(minutes: number): number {
  const clipped = Math.min(Math.max(minutes, DAY_START), DAY_END);
  return ((clipped - DAY_START) / (DAY_END - DAY_START)) * 100;
}

function minutes(time: string): number {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

/** Minutes of today the event covers, or null when it is not on today's plan. */
function span(event: CalendarEvent, day: IsoDate): [number, number] | null {
  if (event.start === null || event.end === null) return null;
  if (event.date > day || event.endDate < day) return null;
  const from = event.date < day ? 0 : minutes(event.start);
  const to = event.endDate > day ? DAY_END : minutes(event.end);
  const start = Math.max(from, DAY_START);
  const end = Math.min(to, DAY_END);
  return end > start ? [start, end] : null;
}

function block(event: CalendarEvent, day: IsoDate): TimelineBlock | null {
  const covered = span(event, day);
  if (!covered) return null;
  const left = percent(covered[0]);
  const width = percent(covered[1]) - left;
  return {
    id: event.id,
    who: event.who,
    title: event.title,
    label: `${event.title} ${event.start}-${event.end}`,
    left,
    width,
    end: covered[1],
    showTitle: width > TITLE_MIN_WIDTH,
  };
}

/** Me first, then the other person (nobody else in the "Tylko ja" mode). */
export function lanePeople(snapshot: Snapshot): Person[] {
  const me = person(snapshot.household, snapshot.me) ?? { id: snapshot.me, name: "?" };
  const other = otherPerson(snapshot.household, snapshot.me);
  return other ? [me, other] : [me];
}

export function timelineLanes(snapshot: Snapshot, day: IsoDate): TimelineLane[] {
  return lanePeople(snapshot).map((owner) => ({
    person: owner,
    blocks: snapshot.events
      .filter((event) => event.who === owner.id || event.who === "both")
      .map((event) => block(event, day))
      .filter((item): item is TimelineBlock => item !== null)
      .sort((a, b) => a.left - b.left),
  }));
}

/** All-day events of today of the people on the plan, or shared. */
export function allDayChips(snapshot: Snapshot, day: IsoDate): DayChip[] {
  const shown = new Set<Assignee>([...lanePeople(snapshot).map((item) => item.id), "both"]);
  return snapshot.events
    .filter((event) => event.start === null && event.date <= day && day <= event.endDate)
    .filter((event) => shown.has(event.who))
    .map((event) => ({ id: event.id, who: event.who, title: event.title }));
}

/** Where the "now" line is, in percent of the plan's width. */
export function nowPercent(now: Date): number {
  return percent(now.getHours() * 60 + now.getMinutes());
}

/** True when the block is over at this time; the plan dims such blocks. */
export function hasEnded(block: TimelineBlock, now: Date): boolean {
  return block.end <= now.getHours() * 60 + now.getMinutes();
}
