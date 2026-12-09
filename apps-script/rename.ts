import type { Household } from "../src/lib/types.ts";
import { readText, writeText } from "./codecs.ts";
import { columnIndex, PERSON_SETTING } from "./read.ts";
import { TAB } from "./schema.ts";
import type { Workbook } from "./workbook.ts";

/**
 * The sheet links rows to people by name. When a name changes in Ustawienia, the same rename runs
 * over the person columns, so the tasks of that person stay theirs.
 */

const PERSON_COLUMNS: Record<string, string[]> = {
  [TAB.tasks]: ["kto", "zmienil"],
  [TAB.shopping]: ["dodal"],
  [TAB.chores]: ["ostatnio_kto", "nastepna_kolej"],
  [TAB.expenses]: ["placil", "dodal"],
  [TAB.status]: ["osoba"],
};

export interface Rename {
  from: string;
  to: string;
}

/** The household is read after the edit, so it already has the new name. */
export function renameFromEdit(
  setting: string,
  before: unknown,
  after: unknown,
  household: Household,
): Rename | null {
  const from = readText(typeof before === "string" ? before : "");
  const to = readText(typeof after === "string" ? after : "");
  const person = Object.entries(PERSON_SETTING).find(([, name]) => name === setting)?.[0];
  if (!person || from === "" || to === "") return null;
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  if (same(from, to) || same(to, "razem")) return null;
  const others = household.people.filter((item) => item.id !== person);
  return others.some((other) => same(other.name, to) || same(other.name, from))
    ? null
    : { from, to };
}

export function renamePerson(book: Workbook, { from, to }: Rename): number {
  const old = from.toLowerCase();
  const value = writeText(to);
  let changed = 0;
  for (const [name, columns] of Object.entries(PERSON_COLUMNS)) {
    const tab = book.tab(name);
    if (!tab) continue;
    const index = columnIndex(tab);
    const targets = columns.flatMap((column) => index.get(column) ?? []);
    tab.rows().forEach((row, rowIndex) => {
      for (const column of targets) {
        if (readText(row[column]).toLowerCase() !== old) continue;
        tab.setCell(rowIndex, column, value);
        changed += 1;
      }
    });
  }
  return changed;
}
