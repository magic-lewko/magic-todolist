import { columnIndex } from "./read.ts";
import { TAB } from "./schema.ts";
import type { Raw, Workbook } from "./workbook.ts";

/**
 * The "Historia" tab: one row per change, only appended. The script also reads it back:
 * - "zmiana" tells which changes were already applied, so a change sent twice is applied once;
 * - "czas" and "pola" tell when each field last changed, so a change made earlier on a phone
 *   without network cannot overwrite a newer one, even when the field went back to the old value.
 */

export interface HistoryEntry {
  at: string;
  who: string;
  action: string;
  tab: string;
  rowId: string;
  changeId: string;
  fields: string[];
}

export interface Past {
  seen: Set<string>;
  lastChange: Map<string, string>;
}

const REMEMBERED = 5000;

const fieldKey = (tab: string, rowId: string, column: string) => `${tab}\n${rowId}\n${column}`;

export function remember(past: Past, entry: HistoryEntry): void {
  past.seen.add(entry.changeId);
  for (const column of entry.fields) {
    const key = fieldKey(entry.tab, entry.rowId, column);
    if ((past.lastChange.get(key) ?? "") < entry.at) past.lastChange.set(key, entry.at);
  }
}

export function changedLater(past: Past, tab: string, rowId: string, column: string, at: string) {
  return (past.lastChange.get(fieldKey(tab, rowId, column)) ?? "") > at;
}

/** True when a change from the app ever wrote this field (as far as the history remembers). */
export function everChanged(past: Past, tab: string, rowId: string, column: string): boolean {
  return past.lastChange.has(fieldKey(tab, rowId, column));
}

export function readPast(book: Workbook): Past {
  const past: Past = { seen: new Set(), lastChange: new Map() };
  const tab = book.tab(TAB.history);
  if (!tab) return past;
  const columns = columnIndex(tab);
  const cell = (row: Raw[], name: string) => String(row[columns.get(name) ?? -1] ?? "").trim();
  for (const row of tab.tail(REMEMBERED)) {
    remember(past, {
      at: cell(row, "czas"),
      who: cell(row, "kto"),
      action: cell(row, "akcja"),
      tab: cell(row, "arkusz"),
      rowId: cell(row, "id"),
      changeId: cell(row, "zmiana"),
      fields: cell(row, "pola").split(",").filter(Boolean),
    });
  }
  return past;
}

export function writeHistory(book: Workbook, entries: HistoryEntry[]): void {
  const tab = book.tab(TAB.history);
  if (!tab) return;
  const cells: Record<string, (entry: HistoryEntry) => Raw> = {
    czas: (entry) => entry.at,
    kto: (entry) => entry.who,
    akcja: (entry) => entry.action,
    arkusz: (entry) => entry.tab,
    id: (entry) => entry.rowId,
    zmiana: (entry) => entry.changeId,
    pola: (entry) => entry.fields.join(","),
  };
  for (const entry of entries) {
    tab.append(tab.header.map((name) => cells[name]?.(entry) ?? ""));
  }
}
