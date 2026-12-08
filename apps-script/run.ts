import type { Change } from "../src/lib/protocol.ts";
import type { Person } from "../src/lib/types.ts";
import type { CalendarPort } from "./calendar.ts";
import type { Context } from "./codecs.ts";
import { remember, type HistoryEntry, type Past } from "./history.ts";
import type { Workbook } from "./workbook.ts";

/** What applying one change needs. Runs under the script lock (core.ts). */

export type Outcome = "applied" | "skipped" | "conflict" | "later";

export interface Run {
  book: Workbook;
  context: Context;
  me: Person;
  /** When the change was made, local "YYYY-MM-DD HH:MM". */
  stamp: string;
  history: HistoryEntry[];
  past: Past;
  calendar: CalendarPort | null;
  log(error: unknown): void;
}

export function logChange(
  run: Run,
  tab: string,
  change: Change,
  action: string,
  fields: string[] = [],
): void {
  const entry: HistoryEntry = {
    at: run.stamp,
    who: run.me.name,
    action,
    tab,
    rowId: change.rowId,
    changeId: change.id,
    fields,
  };
  run.history.push(entry);
  remember(run.past, entry);
}
