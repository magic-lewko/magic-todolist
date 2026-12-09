import { DEFAULT_BUDGET, formatBudget } from "../src/lib/budget.ts";
import { DEFAULT_SECTIONS } from "../src/lib/sections.ts";
import { columnIndex, readSettings } from "./read.ts";
import { HEADERS, TAB } from "./schema.ts";
import type { Workbook } from "./workbook.ts";

/**
 * "Przygotuj arkusz" without Google: it only adds what is missing. Columns go at the end of a tab
 * and settings rows at the end of Ustawienia; nothing is removed, moved or overwritten, because the
 * script finds columns by name and people may have typed their own data.
 */

export const DEFAULT_SETTINGS: readonly (readonly [string, string])[] = [
  ["tryb", "para"],
  ["osoba_1", "Osoba 1"],
  ["osoba_2", "Osoba 2"],
  ["dzialy", DEFAULT_SECTIONS.join(", ")],
  ["budzet", formatBudget(DEFAULT_BUDGET)],
];

export interface SheetAdmin {
  /** Row 1 of the tab ([] when it is empty), or null when there is no such tab. */
  header(tab: string): string[] | null;
  /** Writes row 1 of an empty tab, making the tab when it is missing. */
  writeHeader(tab: string, header: string[]): void;
  /** Adds columns after the last used one. */
  addColumns(tab: string, columns: string[]): void;
}

export function prepareTabs(admin: SheetAdmin): void {
  for (const [name, wanted] of Object.entries(HEADERS)) {
    const current = admin.header(name);
    if (current === null || current.every((cell) => cell === "")) {
      admin.writeHeader(name, wanted);
      continue;
    }
    const missing = wanted.filter((column) => !current.includes(column));
    if (missing.length > 0) admin.addColumns(name, missing);
  }
}

/** Run after prepareTabs, on a workbook opened after it. */
export function fillSettings(book: Workbook): void {
  const tab = book.tab(TAB.settings);
  if (!tab) return;
  const present = readSettings(book);
  const columns = columnIndex(tab);
  const key = columns.get("klucz") ?? 0;
  const value = columns.get("wartosc") ?? 1;
  for (const [name, setting] of DEFAULT_SETTINGS) {
    if (present.has(name)) continue;
    const row = tab.header.map(() => "");
    row[key] = name;
    row[value] = setting;
    tab.append(row);
  }
}
