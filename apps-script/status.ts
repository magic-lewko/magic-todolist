import { formatBudget, parseBudget } from "../src/lib/budget.ts";
import type { CellValue, Change, FieldValues } from "../src/lib/protocol.ts";
import { addDays } from "../src/lib/dates.ts";
import type { PersonStatus } from "../src/lib/types.ts";
import {
  InvalidValue,
  readPerson,
  readStamp,
  readText,
  writeText,
  type Context,
} from "./codecs.ts";
import { columnIndex } from "./read.ts";
import { logChange, type Outcome, type Run } from "./run.ts";
import { TAB } from "./schema.ts";
import type { Raw, Tab, Workbook } from "./workbook.ts";

/**
 * The "Status" tab (one row per person: a status set by hand and its end) and the mode in
 * Ustawienia. A status is only its owner's, so the last one sent wins; for the mode the later
 * change wins, also when it arrives first.
 */

const UNTIL = /^(\d{4}-\d{2}-\d{2}) ([01]\d|2[0-3]):[0-5]\d$/;

function validUntil(value: CellValue | undefined): string {
  const text = typeof value === "string" ? value.trim() : "";
  const match = UNTIL.exec(text);
  if (!match || addDays(match[1], 0) !== match[1]) throw new InvalidValue("bad status end");
  return text;
}

/** Writes `cells` into the first row that `matches`, or adds the row. */
export function upsert(
  tab: Tab,
  matches: (row: Raw[]) => boolean,
  cells: Record<string, Raw>,
): void {
  const index = tab.rows().findIndex(matches);
  if (index === -1) {
    tab.append(tab.header.map((name) => cells[name] ?? ""));
    return;
  }
  const columns = columnIndex(tab);
  for (const [name, value] of Object.entries(cells)) {
    const column = columns.get(name);
    if (column !== undefined) tab.setCell(index, column, value);
  }
}

/** Rows with a label and a full end ("YYYY-MM-DD HH:MM"); an old "HH:MM" end says nothing. */
export function readStatuses(book: Workbook, context: Context): PersonStatus[] {
  const tab = book.tab(TAB.status);
  if (!tab) return [];
  const columns = columnIndex(tab);
  const cell = (row: Raw[], name: string) => row[columns.get(name) ?? -1];
  const seen = new Set<string>();
  const statuses: PersonStatus[] = [];
  for (const row of tab.rows()) {
    const person = readPerson(cell(row, "osoba"), context);
    if (!person || seen.has(person)) continue;
    seen.add(person);
    const label = readText(cell(row, "status_reczny"));
    const until = readStamp(cell(row, "do_godziny"), context);
    if (label !== "" && UNTIL.test(until)) statuses.push({ person, label, until });
  }
  return statuses;
}

/** Only your own status; an empty label goes back to the calendar. */
export function applyStatus(run: Run, change: Change): Outcome {
  if (change.action !== "update" || change.rowId !== run.me.id) return "skipped";
  const tab = run.book.tab(TAB.status);
  const osoba = tab ? columnIndex(tab).get("osoba") : undefined;
  if (!tab || osoba === undefined) return "skipped";
  const label = readText(writeText(change.values.label ?? ""));
  const until = label === "" ? "" : validUntil(change.values.until);
  upsert(tab, (row) => readPerson(row[osoba], run.context) === run.me.id, {
    osoba: run.me.name,
    status_reczny: writeText(label),
    do_godziny: until,
    zmieniono: run.stamp,
  });
  const action = label === "" ? "status z kalendarza" : `status: ${label}`;
  logChange(run, TAB.status, change, action, ["status_reczny", "do_godziny"]);
  return "applied";
}

const MODE_SETTING = { solo: "solo", duo: "para" } as const;

export function settingsTab(book: Workbook): { tab: Tab; key: number } | null {
  const tab = book.tab(TAB.settings);
  if (!tab) return null;
  const columns = columnIndex(tab);
  const key = columns.get("klucz");
  return key === undefined || !columns.has("wartosc") ? null : { tab, key };
}

interface Setting {
  name: string;
  value(values: FieldValues): string | null;
}

/** The settings the app changes: "Tylko ja" or "We dwoje", and the budget limits. */
const SETTINGS: Record<string, Setting> = {
  mode: {
    name: "tryb",
    value: ({ mode }) => (mode === "solo" || mode === "duo" ? MODE_SETTING[mode] : null),
  },
  budget: {
    name: "budzet",
    value: ({ budget }) => (typeof budget === "string" ? formatBudget(parseBudget(budget)) : null),
  },
};

function settingOf(change: Change): { setting: Setting; value: string } | null {
  if (change.action !== "update" || !Object.hasOwn(SETTINGS, change.rowId)) return null;
  const setting = SETTINGS[change.rowId];
  const value = setting.value(change.values);
  return value === null ? null : { setting, value };
}

/** The later change wins, also when it arrives first. */
export function applySettings(run: Run, change: Change): Outcome {
  const wanted = settingOf(change);
  const settings = settingsTab(run.book);
  if (!wanted || !settings) return "skipped";
  const { tab, key } = settings;
  const { name } = wanted.setting;
  const current = tab.rows().find((row) => readText(row[key]) === name);
  const changed = columnIndex(tab).get("zmieniono");
  if (current && changed !== undefined && readText(current[changed]) > run.stamp) {
    logChange(run, TAB.settings, change, `konflikt: ${name}`);
    return "conflict";
  }
  upsert(tab, (row) => readText(row[key]) === name, {
    klucz: name,
    wartosc: writeText(wanted.value),
    zmieniono: run.stamp,
  });
  logChange(run, TAB.settings, change, `${name}: ${wanted.value}`, ["wartosc"]);
  return "applied";
}
