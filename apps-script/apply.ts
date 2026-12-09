import type { Change, TableName } from "../src/lib/protocol.ts";
import type { IsoDate, Person } from "../src/lib/types.ts";
import { guarded, type CalendarPort } from "./calendar.ts";
import { InvalidValue, type Context } from "./codecs.ts";
import { applyEvent } from "./events.ts";
import { writeHistory, type HistoryEntry, type Past } from "./history.ts";
import { applyRow } from "./rows.ts";
import type { Outcome, Run } from "./run.ts";
import { applySettings, applyStatus } from "./status.ts";
import { reconcileTasks, storedEventId, touchesEvent } from "./task-events.ts";
import type { Workbook } from "./workbook.ts";

/** Applying the phone's changes to the sheet and the calendar. Runs under the script lock (core.ts). */

export interface ApplyOutcome {
  applied: string[];
  skipped: string[];
  conflicts: string[];
  later: string[];
}

export interface ApplyServices {
  calendar: CalendarPort | null;
  today: IsoDate;
  log(error: unknown): void;
}

const HANDLERS: Record<TableName, (run: Run, change: Change) => Outcome> = {
  tasks: applyRow,
  shopping: applyRow,
  chores: applyRow,
  expenses: applyRow,
  events: applyEvent,
  status: applyStatus,
  settings: applySettings,
};

function applyOne(run: Run, change: Change): Outcome {
  try {
    return HANDLERS[change.table](run, change);
  } catch (error) {
    if (error instanceof InvalidValue) return "skipped";
    throw error;
  }
}

function record(outcome: ApplyOutcome, id: string, result: Outcome): void {
  if (result === "applied") outcome.applied.push(id);
  else if (result === "skipped") outcome.skipped.push(id);
  else if (result === "later") outcome.later.push(id);
  else outcome.conflicts.push(id);
}

export function applyChanges(
  book: Workbook,
  context: Context,
  me: Person,
  changes: Change[],
  past: Past,
  services: ApplyServices,
): ApplyOutcome {
  const outcome: ApplyOutcome = { applied: [], skipped: [], conflicts: [], later: [] };
  const history: HistoryEntry[] = [];
  const calendar = guarded(services.calendar);
  const touched = new Map<string, string>();
  for (const change of changes) {
    if (past.seen.has(change.id)) {
      outcome.applied.push(change.id);
      continue;
    }
    const local = context.local(new Date(change.at));
    const stamp = `${local.date} ${local.time}`;
    const run: Run = { book, context, me, stamp, history, past, calendar, log: services.log };
    const task = change.table === "tasks";
    const before = task && change.action === "delete" ? storedEventId(book, change.rowId) : "";
    const result = applyOne(run, change);
    if (task && result === "applied" && touchesEvent(change)) touched.set(change.rowId, before);
    record(outcome, change.id, result);
    if (result !== "later") past.seen.add(change.id);
  }
  writeHistory(book, history);
  if (changes.length > 0) reconcileTasks({ ...services, book, context, calendar, past }, touched);
  return outcome;
}
