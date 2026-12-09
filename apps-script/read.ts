import type { CellValue, SheetTable } from "../src/lib/protocol.ts";
import { parseBudget } from "../src/lib/budget.ts";
import { parseSections } from "../src/lib/sections.ts";
import type { Household, Person, PersonId, Snapshot } from "../src/lib/types.ts";
import type { Context } from "./codecs.ts";
import { TAB, TABLES, type TableSpec } from "./schema.ts";
import type { Raw, Tab, Workbook } from "./workbook.ts";

/**
 * Reading the sheet into the app's Snapshot. Rows typed by hand without an id get one here, and so
 * does a row copied with its id, so one tap never changes two rows.
 */

export type Item = Record<string, CellValue> & { id: string };

export const PERSON_SETTING: Record<PersonId, string> = { p1: "osoba_1", p2: "osoba_2" };

export function columnIndex(tab: Tab): Map<string, number> {
  return new Map(tab.header.map((name, index) => [name, index]));
}

function isEmpty(row: Raw[]): boolean {
  return row.every((cell) => cell === null || String(cell).trim() === "");
}

export function readSettings(book: Workbook): Map<string, string> {
  const settings = new Map<string, string>();
  const tab = book.tab(TAB.settings);
  if (!tab) return settings;
  const columns = columnIndex(tab);
  const key = columns.get("klucz") ?? 0;
  const value = columns.get("wartosc") ?? 1;
  for (const row of tab.rows()) {
    settings.set(String(row[key] ?? "").trim(), String(row[value] ?? "").trim());
  }
  return settings;
}

export function readHousehold(book: Workbook): Household {
  const settings = readSettings(book);
  const people: Person[] = Object.entries(PERSON_SETTING).map(([id, setting], index) => ({
    id,
    name: settings.get(setting) || `Osoba ${index + 1}`,
  }));
  const sections = parseSections(settings.get("dzialy") ?? "");
  const budget = parseBudget(settings.get("budzet") ?? "");
  return { mode: settings.get("tryb") === "solo" ? "solo" : "duo", people, sections, budget };
}

export function rowItem(spec: TableSpec, tab: Tab, row: Raw[], context: Context): Item {
  const columns = columnIndex(tab);
  const item: Item = { id: String(row[columns.get("id") ?? -1] ?? "").trim() };
  for (const [name, field] of Object.entries(spec.fields)) {
    const index = columns.get(field.column);
    item[name] = field.read(index === undefined ? undefined : row[index], context);
  }
  return item;
}

export function findRow(tab: Tab, id: string): number {
  const idColumn = columnIndex(tab).get("id");
  if (idColumn === undefined) return -1;
  return tab.rows().findIndex((row) => String(row[idColumn] ?? "").trim() === id);
}

function readTable(
  book: Workbook,
  spec: TableSpec,
  context: Context,
  newId: (prefix: string) => string,
): Item[] {
  const tab = book.tab(spec.tab);
  if (!tab) return [];
  const idColumn = columnIndex(tab).get("id");
  const items: Item[] = [];
  const seen = new Set<string>();
  tab.rows().forEach((row, index) => {
    if (isEmpty(row)) return;
    const id = idColumn === undefined ? "" : String(row[idColumn] ?? "").trim();
    if (idColumn !== undefined && (id === "" || seen.has(id))) {
      tab.setCell(index, idColumn, newId(spec.idPrefix));
    }
    const item = rowItem(spec, tab, tab.rows()[index], context);
    seen.add(item.id);
    items.push(item);
  });
  return items.filter((item) => item.id !== "");
}

export function readSnapshot(
  book: Workbook,
  household: Household,
  context: Context,
  me: PersonId,
  newId: (prefix: string) => string,
): Snapshot {
  const table = (name: SheetTable) => readTable(book, TABLES[name], context, newId);
  return {
    household,
    me,
    tasks: table("tasks") as unknown as Snapshot["tasks"],
    shopping: table("shopping") as unknown as Snapshot["shopping"],
    chores: table("chores") as unknown as Snapshot["chores"],
    expenses: table("expenses") as unknown as Snapshot["expenses"],
    events: [],
    statuses: [],
    calendarReady: false,
  };
}
