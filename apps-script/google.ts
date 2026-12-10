/// <reference types="google-apps-script" />
import type { PersonId } from "../src/lib/types.ts";
import type { Services } from "./core.ts";
import { googleCalendar } from "./google-calendar.ts";
import type { Raw, Tab, Workbook } from "./workbook.ts";

/** The Google side: the real sheet, the calendar, the script lock and the keys in the properties. */

type Sheet = GoogleAppsScript.Spreadsheet.Sheet;

const LOCK_WAIT_MS = 20_000;
const TEXT_FORMAT = "@";

export function spreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function googleTab(sheet: Sheet): Tab {
  const width = Math.max(sheet.getLastColumn(), 1);
  const header = sheet
    .getRange(1, 1, 1, width)
    .getValues()[0]
    .map((cell) => String(cell).trim());
  let rows: Raw[][] | null = null;
  const load = () => {
    const count = sheet.getLastRow() - 1;
    rows = count > 0 ? (sheet.getRange(2, 1, count, width).getValues() as Raw[][]) : [];
    return rows;
  };
  return {
    header,
    rows: () => rows ?? load(),
    tail(count) {
      const last = sheet.getLastRow();
      const first = Math.max(2, last - count + 1);
      return last < 2
        ? []
        : (sheet.getRange(first, 1, last - first + 1, width).getValues() as Raw[][]);
    },
    setCell(row, column, value) {
      sheet.getRange(row + 2, column + 1).setValue(value ?? "");
      (rows ?? load())[row][column] = value;
    },
    append(values) {
      const next = sheet.getLastRow() + 1;
      if (next > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
      const range = sheet.getRange(next, 1, 1, values.length);
      range.setNumberFormat(TEXT_FORMAT).setValues([values.map((value) => value ?? "")]);
      rows?.push(values);
    },
    deleteRow(row) {
      sheet.deleteRow(row + 2);
      rows?.splice(row, 1);
    },
  };
}

export function googleWorkbook(): Workbook {
  const opened = new Map<string, Tab>();
  return {
    tab(name) {
      if (!opened.has(name)) {
        const sheet = spreadsheet().getSheetByName(name);
        if (!sheet) return null;
        opened.set(name, googleTab(sheet));
      }
      return opened.get(name) ?? null;
    },
  };
}

const KEY_PROPERTY = (person: PersonId) => `key_${person}`;

export function readKeys(): Partial<Record<PersonId, string>> {
  const properties = PropertiesService.getScriptProperties();
  return {
    p1: properties.getProperty(KEY_PROPERTY("p1")) ?? undefined,
    p2: properties.getProperty(KEY_PROPERTY("p2")) ?? undefined,
  };
}

/** 64 hex characters from two random UUIDs (244 random bits). */
export function newKey(person: PersonId): string {
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  PropertiesService.getScriptProperties().setProperty(KEY_PROPERTY(person), key);
  return key;
}

/**
 * Every time of the household is in the script's time zone ("Europe/Warsaw" in appsscript.json).
 * Not the sheet's: the sheet made by clasp got America/Los_Angeles, and 12:00 showed as 03:00.
 */
const homeZone = () => Session.getScriptTimeZone();

/** Gives the sheet the household's time zone, so dates typed by hand mean the same day. */
export function alignTimeZone(): void {
  const book = spreadsheet();
  if (book.getSpreadsheetTimeZone() !== homeZone()) book.setSpreadsheetTimeZone(homeZone());
}

function local(date: Date) {
  const zone = homeZone();
  return {
    date: Utilities.formatDate(date, zone, "yyyy-MM-dd"),
    time: Utilities.formatDate(date, zone, "HH:mm"),
  };
}

export function exclusive<T>(work: () => T): T | "busy" {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) return "busy";
  try {
    const result = work();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}

export function googleServices(): Services {
  return {
    book: googleWorkbook(),
    keys: readKeys,
    local,
    newId: (prefix) => `${prefix}-${Utilities.getUuid().replace(/-/g, "").slice(0, 16)}`,
    now: () => new Date(),
    exclusive,
    calendar: googleCalendar(homeZone),
    log: (error) => console.error(error),
  };
}
