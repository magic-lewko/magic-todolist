import type { Change } from "../src/lib/protocol.ts";
import { ASSISTANT } from "../src/lib/assistant.ts";
import { addDays } from "../src/lib/dates.ts";
import type { ClockTime, IsoDate } from "../src/lib/types.ts";
import {
  COLOR,
  report,
  TAG,
  type CalendarItem,
  type CalendarPort,
  type LocalTime,
  type NewItem,
} from "./calendar.ts";
import { readText, type Context } from "./codecs.ts";
import { everChanged, type Past } from "./history.ts";
import { readOrphans, writeOrphans } from "./orphans.ts";
import { columnIndex, findRow, rowItem, type Item } from "./read.ts";
import { TAB, TABLES } from "./schema.ts";
import type { Tab, Workbook } from "./workbook.ts";

/**
 * A task with a day, a time and "Dodaj też do Kalendarza Google" has a one-hour event in "Dom", and
 * the event id is in the "wydarzenie" column. After every change of a task from the app the event
 * follows the row, or goes when the row no longer asks for it. A calendar failure never stops the
 * sheet: a later save tries again (a row without its event, a row with an event it no longer wants,
 * the event of a deleted task kept in orphans.ts).
 */

export const EVENT_COLUMN = "wydarzenie";
const RETRIES = 5;
const CALENDAR_FIELDS = new Set(["title", "who", "due", "time", "inCalendar"]);
const LAST_MINUTE = 23 * 60 + 59;

export interface TaskEventJob {
  book: Workbook;
  context: Context;
  calendar: CalendarPort | null;
  past: Past;
  today: IsoDate;
  log(error: unknown): void;
}

/** Ticking a task done does not touch its event. */
export function touchesEvent(change: Change): boolean {
  if (change.action !== "update") return true;
  return Object.keys(change.values).some((name) => CALENDAR_FIELDS.has(name));
}

const eventColumn = (tab: Tab) => columnIndex(tab).get(EVENT_COLUMN);

/** Read before a delete, so the event of a deleted row can go too. */
export function storedEventId(book: Workbook, rowId: string): string {
  const tab = book.tab(TAB.tasks);
  const column = tab ? eventColumn(tab) : undefined;
  if (!tab || column === undefined) return "";
  const row = findRow(tab, rowId);
  return row === -1 ? "" : readText(tab.rows()[row][column]);
}

function hourLater(time: ClockTime): ClockTime {
  const [hours, minutes] = time.split(":").map(Number);
  const end = Math.min(hours * 60 + minutes + 60, LAST_MINUTE);
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

/** The event the row asks for, or null when it asks for none. A task of the Asystent has none. */
export function taskItem(task: Item | null): NewItem | null {
  if (!task?.inCalendar || typeof task.due !== "string" || typeof task.time !== "string") {
    return null;
  }
  if (task.who === ASSISTANT) return null;
  const who = String(task.who);
  return {
    title: String(task.title),
    place: "",
    allDay: false,
    start: { date: task.due, time: task.time },
    end: { date: task.due, time: hourLater(task.time) },
    color: COLOR[who] ?? "",
    tags: { [TAG.who]: who, [TAG.task]: task.id },
  };
}

const moment = (time: LocalTime) => `${time.date} ${time.time}`;

const signature = (item: NewItem) =>
  JSON.stringify([
    item.title,
    item.allDay,
    moment(item.start),
    moment(item.end),
    item.color,
    item.tags[TAG.who] ?? "",
    item.tags[TAG.task] ?? "",
  ]);

/** The stored event, else one tagged with the task: made before an answer got lost. */
function findEvent(calendar: CalendarPort, stored: string, rowId: string, day: IsoDate) {
  const current = stored ? calendar.get(stored) : null;
  if (current) return current;
  const near = calendar.list(day, addDays(day, 1));
  return near.find((item: CalendarItem) => item.tags[TAG.task] === rowId) ?? null;
}

function bringToRow(calendar: CalendarPort, wanted: NewItem, stored: string, rowId: string) {
  const found = findEvent(calendar, stored, rowId, wanted.start.date);
  if (!found) return calendar.create(wanted);
  if (signature(found) !== signature(wanted)) calendar.update(found.id, wanted);
  return found.id;
}

function reconcile(
  job: TaskEventJob,
  calendar: CalendarPort,
  tab: Tab,
  column: number,
  rowId: string,
  before: string,
) {
  const row = findRow(tab, rowId);
  const task = row === -1 ? null : rowItem(TABLES.tasks, tab, tab.rows()[row], job.context);
  const stored = row === -1 ? before : readText(tab.rows()[row][column]);
  const wanted = taskItem(task);
  let id = "";
  if (wanted) id = bringToRow(calendar, wanted, stored, rowId);
  else if (stored) calendar.remove(stored);
  if (row !== -1 && id !== stored) tab.setCell(row, column, id);
}

/** A row with an event it no longer wants, or a row from the app that wants one and has none. */
function needsRetry(job: TaskEventJob, task: Item, stored: string): boolean {
  const wanted = taskItem(task);
  if (stored !== "") return wanted === null;
  if (!wanted || wanted.start.date < job.today) return false;
  return everChanged(job.past, TAB.tasks, task.id, "w_kalendarzu");
}

/** The rows the calendar failed for earlier: a few per save. */
function retries(job: TaskEventJob, tab: Tab, column: number, skip: Map<string, string>) {
  const ids: string[] = [];
  for (const raw of tab.rows()) {
    if (ids.length === RETRIES) break;
    const task = rowItem(TABLES.tasks, tab, raw, job.context);
    if (task.id === "" || skip.has(task.id)) continue;
    if (needsRetry(job, task, readText(raw[column]))) ids.push(task.id);
  }
  return ids;
}

/** Deletes the events of deleted tasks that failed before; keeps the ones that fail again. */
function removeOrphans(job: TaskEventJob, calendar: CalendarPort, orphans: Set<string>): void {
  for (const id of [...orphans].slice(0, RETRIES)) {
    try {
      calendar.remove(id);
      orphans.delete(id);
    } catch (error) {
      report(job.log, error);
    }
  }
}

/** `touched`: row id -> the event id the row had before (for deleted rows). */
export function reconcileTasks(job: TaskEventJob, touched: Map<string, string>): void {
  const { calendar } = job;
  const tab = job.book.tab(TAB.tasks);
  const column = tab ? eventColumn(tab) : undefined;
  if (!calendar || !tab || column === undefined) return;
  const orphans = new Set(readOrphans(job.book));
  removeOrphans(job, calendar, orphans);
  const work = [...touched, ...retries(job, tab, column, touched).map((id) => [id, ""] as const)];
  for (const [rowId, before] of work) {
    try {
      reconcile(job, calendar, tab, column, rowId, before);
    } catch (error) {
      report(job.log, error);
      if (before !== "" && findRow(tab, rowId) === -1) orphans.add(before);
    }
  }
  writeOrphans(job.book, orphans);
}
