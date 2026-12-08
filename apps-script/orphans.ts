import { readText } from "./codecs.ts";
import { readSettings } from "./read.ts";
import { settingsTab, upsert } from "./status.ts";
import type { Workbook } from "./workbook.ts";

/**
 * Events of deleted tasks that the calendar did not let us delete. Their ids wait in Ustawienia,
 * row "wydarzenia_do_usuniecia", and every save tries again, so no reminder outlives its task.
 */

const KEY = "wydarzenia_do_usuniecia";

export function readOrphans(book: Workbook): string[] {
  return (readSettings(book).get(KEY) ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id !== "");
}

export function writeOrphans(book: Workbook, ids: Iterable<string>): void {
  const value = [...new Set(ids)].join(", ");
  const settings = settingsTab(book);
  if (!settings || value === readOrphans(book).join(", ")) return;
  upsert(settings.tab, (row) => readText(row[settings.key]) === KEY, {
    klucz: KEY,
    wartosc: value,
  });
}
