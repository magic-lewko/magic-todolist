import { addDays, toIsoDate } from "../src/lib/dates.ts";
import type { ClockTime, IsoDate } from "../src/lib/types.ts";
import type { CalendarItem, CalendarPort, LocalTime, NewItem } from "./calendar.ts";
import type { Services } from "./core.ts";
import type { SheetAdmin } from "./prepare.ts";
import { HEADERS, TAB } from "./schema.ts";
import { memoryWorkbook, type MemoryWorkbook, type Raw } from "./workbook.ts";

/** A household sheet and its "Dom" calendar in memory for Vitest and the e2e fake script. */

export const KEY_P1 = "a".repeat(64);
export const KEY_P2 = "b".repeat(64);
export const OWNER_EMAIL = "mateusz@example.com";
export const PARTNER_EMAIL = "ania@example.com";

export function emptyHousehold(
  names: [string, string] = ["Mateusz", "Ania"],
): Record<string, Raw[][]> {
  const tabs: Record<string, Raw[][]> = {};
  for (const [tab, header] of Object.entries(HEADERS)) tabs[tab] = [[...header]];
  tabs[TAB.settings].push(
    ["tryb", "para", ""],
    ["osoba_1", names[0], ""],
    ["osoba_2", names[1], ""],
  );
  return tabs;
}

export function localTime(date: Date) {
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return { date: toIsoDate(date), time };
}

/** An event typed in Google Calendar by hand. No times: all day, `endDate` is the last day. */
export interface HandEvent {
  title: string;
  place?: string;
  date: IsoDate;
  endDate?: IsoDate;
  start?: ClockTime | null;
  end?: ClockTime | null;
  /** Google colour "1".."11", empty for the calendar's colour. */
  color?: string;
}

export interface MemoryCalendar extends CalendarPort {
  /** Every call throws while true, like a deleted calendar or a Google limit. */
  failing: boolean;
  /** How many times the events were read. */
  reads: number;
  all(): CalendarItem[];
  addByHand(event: HandEvent, creator: string): string;
}

const moment = (time: LocalTime) => `${time.date} ${time.time}`;
const copy = (item: CalendarItem): CalendarItem => JSON.parse(JSON.stringify(item));

function handItem(event: HandEvent): NewItem {
  const allDay = !event.start;
  const last = event.endDate ?? event.date;
  return {
    title: event.title,
    place: event.place ?? "",
    allDay,
    start: { date: event.date, time: event.start || "00:00" },
    end: allDay
      ? { date: addDays(last, 1), time: "00:00" }
      : { date: last, time: event.end || event.start || "" },
    color: event.color ?? "",
    tags: {},
  };
}

/** The calendar "Dom" in memory: Google's shapes (an all-day end is the day after). */
export function memoryCalendar(owner = OWNER_EMAIL): MemoryCalendar {
  const items: CalendarItem[] = [];
  let counter = 0;
  const check = () => {
    if (calendar.failing) throw new Error("Calendar unavailable");
  };
  const find = (id: string) => items.find((item) => item.id === id);
  const add = (item: NewItem, creator: string) => {
    counter += 1;
    const id = `event${counter}@google.com`;
    items.push(copy({ ...item, id, creators: [creator] }));
    return id;
  };
  const calendar: MemoryCalendar = {
    failing: false,
    reads: 0,
    list(from, to) {
      check();
      calendar.reads += 1;
      const [start, end] = [`${from} 00:00`, `${to} 00:00`];
      const overlaps = (item: CalendarItem) =>
        moment(item.start) < end && (moment(item.end) > start || moment(item.start) >= start);
      return items.filter(overlaps).map(copy);
    },
    get(id) {
      check();
      const item = find(id);
      return item ? copy(item) : null;
    },
    create(item) {
      check();
      return add(item, owner);
    },
    update(id, item) {
      check();
      const found = find(id);
      if (!found) throw new Error(`No event ${id}`);
      const { title, allDay, start, end, color } = item;
      Object.assign(found, {
        title,
        allDay,
        start,
        end,
        color,
        tags: { ...found.tags, ...item.tags },
      });
    },
    remove(id) {
      check();
      const index = items.findIndex((item) => item.id === id);
      if (index !== -1) items.splice(index, 1);
    },
    ownerEmail() {
      check();
      return owner;
    },
    all: () => items.map(copy),
    addByHand: (event, creator) => add(handItem(event), creator),
  };
  return calendar;
}

export interface FakeServices extends Services {
  book: MemoryWorkbook;
  calendar: MemoryCalendar;
  busy: boolean;
}

export function memoryServices(
  tabs: Record<string, Raw[][]>,
  now = () => new Date(),
): FakeServices {
  let counter = 0;
  const services: FakeServices = {
    book: memoryWorkbook(tabs),
    calendar: memoryCalendar(),
    busy: false,
    keys: () => ({ p1: KEY_P1, p2: KEY_P2 }),
    local: localTime,
    newId: (prefix) => `${prefix}-auto${(counter += 1)}`,
    now,
    exclusive: (work) => (services.busy ? "busy" : work()),
  };
  return services;
}

/** "Przygotuj arkusz" on tabs in memory (before memoryWorkbook opens them). */
export function memoryAdmin(tabs: Record<string, Raw[][]>): SheetAdmin {
  return {
    header: (name) =>
      name in tabs ? (tabs[name][0] ?? []).map((cell) => String(cell ?? "").trim()) : null,
    writeHeader(name, header) {
      tabs[name] ??= [];
      tabs[name][0] = [...header];
    },
    addColumns(name, columns) {
      tabs[name][0].push(...columns);
    },
  };
}
