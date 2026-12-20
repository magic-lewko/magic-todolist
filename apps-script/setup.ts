/// <reference types="google-apps-script" />
import { ASSISTANT_NAME } from "../src/lib/assistant.ts";
import type { PersonId } from "../src/lib/types.ts";
import { CALENDAR_HELP_TITLE, showCalendarHelp, showLinks } from "./dialogs.ts";
import { CALENDAR_NAME, CALENDAR_PROPERTY, savedCalendarId } from "./google-calendar.ts";
import {
  alignTimeZone,
  exclusive,
  googleWorkbook,
  newKey,
  readKeys,
  spreadsheet,
} from "./google.ts";
import { fillSettings, prepareTabs, type SheetAdmin } from "./prepare.ts";
import { PERSON_SETTING, readHousehold } from "./read.ts";
import { renameFromEdit, renamePerson } from "./rename.ts";
import { HEADERS, TAB } from "./schema.ts";

/**
 * The "Dom" menu: prepare the sheet and the calendar, show the links for the phones, replace a link.
 * "Przygotuj arkusz" can run again at any time: it only adds what is missing.
 */

const HISTORY_NOTE =
  "Nie czyść tej zakładki. Po kolumnie „zmiana” skrypt poznaje zmiany wysłane drugi raz.";

const sheetNamed = (name: string) => spreadsheet().getSheetByName(name);

const googleAdmin: SheetAdmin = {
  header(name) {
    const sheet = sheetNamed(name);
    if (!sheet) return null;
    const width = sheet.getLastColumn();
    if (width === 0) return [];
    return sheet
      .getRange(1, 1, 1, width)
      .getValues()[0]
      .map((cell) => String(cell).trim());
  },
  writeHeader(name, header) {
    const sheet = sheetNamed(name) ?? spreadsheet().insertSheet(name);
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
  },
  addColumns(name, columns) {
    const sheet = sheetNamed(name);
    if (!sheet) return;
    const last = sheet.getLastColumn();
    const lacking = last + columns.length - sheet.getMaxColumns();
    if (lacking > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), lacking);
    sheet.getRange(1, last + 1, 1, columns.length).setValues([columns]);
  },
};

/** Bold header, frozen row 1, and text format, so Sheets does not turn "8.12" into a date. */
function formatTabs() {
  for (const name of Object.keys(HEADERS)) {
    const sheet = sheetNamed(name);
    if (!sheet) continue;
    const width = Math.max(sheet.getLastColumn(), 1);
    sheet.getRange(1, 1, 1, width).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.getRange(2, 1, Math.max(sheet.getMaxRows() - 1, 1), width).setNumberFormat("@");
  }
}

function assigneeChoices() {
  const names = readHousehold(googleWorkbook()).people.map((person) => person.name);
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList([...names, "razem", ASSISTANT_NAME], true)
    .setAllowInvalid(true)
    .build();
  const sheet = sheetNamed(TAB.tasks);
  sheet?.getRange(2, 3, Math.max(sheet.getMaxRows() - 1, 1), 1).setDataValidation(rule);
}

function removeEmptyStartTab() {
  const book = spreadsheet();
  const known = new Set(Object.keys(HEADERS));
  for (const sheet of book.getSheets()) {
    if (!known.has(sheet.getName()) && sheet.getLastRow() === 0 && book.getSheets().length > 1) {
      book.deleteSheet(sheet);
    }
  }
}

/** The calendar "Dom": the saved one, else one named "Dom" that you own, else a new one. */
function ensureCalendar() {
  const saved = savedCalendarId();
  if (saved && CalendarApp.getCalendarById(saved)) return;
  const calendar =
    CalendarApp.getOwnedCalendarsByName(CALENDAR_NAME)[0] ??
    CalendarApp.createCalendar(CALENDAR_NAME);
  PropertiesService.getScriptProperties().setProperty(CALENDAR_PROPERTY, calendar.getId());
}

/** The tabs and columns the sheet was last prepared with, so a new one is added only once. */
const SCHEMA_PROPERTY = "tabs_schema";
const SCHEMA = JSON.stringify(HEADERS);

function rememberSchema(): void {
  PropertiesService.getScriptProperties().setProperty(SCHEMA_PROPERTY, SCHEMA);
}

/**
 * A new version of the script may bring a new tab ("Wydatki" in T8) or new columns ("wynik" and
 * "wiadomosc" in T18): the web app adds them itself.
 */
export function ensureTabs(): void {
  alignTimeZone();
  const present = new Set(
    spreadsheet()
      .getSheets()
      .map((sheet) => sheet.getName()),
  );
  const known = PropertiesService.getScriptProperties().getProperty(SCHEMA_PROPERTY) === SCHEMA;
  if (known && Object.keys(HEADERS).every((name) => present.has(name))) return;
  const done = exclusive(() => {
    prepareTabs(googleAdmin);
    fillSettings(googleWorkbook());
    formatTabs();
  });
  if (done !== "busy") rememberSchema();
}

export function setup(): void {
  alignTimeZone();
  prepareTabs(googleAdmin);
  rememberSchema();
  fillSettings(googleWorkbook());
  formatTabs();
  sheetNamed(TAB.history)?.getRange(1, 1).setNote(HISTORY_NOTE);
  assigneeChoices();
  removeEmptyStartTab();
  const keys = readKeys();
  for (const person of Object.keys(PERSON_SETTING)) {
    if (!keys[person]) newKey(person);
  }
  ensureCalendar();
  try {
    showLinks();
  } catch {
    console.log("Gotowe. Otwórz arkusz i menu Dom, Linki do telefonów.");
  }
}

export function replaceLink(person: PersonId): void {
  const ui = SpreadsheetApp.getUi();
  const name = readHousehold(googleWorkbook()).people.find((item) => item.id === person)?.name;
  const answer = ui.alert(
    `Nowy link: ${name}`,
    "Stary link przestanie działać od razu. Telefon z tym linkiem trzeba połączyć nowym. Wymienić?",
    ui.ButtonSet.YES_NO,
  );
  if (answer !== ui.Button.YES) return;
  newKey(person);
  showLinks();
}

/** A name changed in Ustawienia: the same person keeps their rows, and the "kto" list follows. */
export function onEdit(event: GoogleAppsScript.Events.SheetsOnEdit): void {
  const range = event.range;
  const sheet = range.getSheet();
  if (sheet.getName() !== TAB.settings || range.getColumn() !== 2 || range.getNumRows() > 1) return;
  const setting = String(sheet.getRange(range.getRow(), 1).getValue()).trim();
  const rename = renameFromEdit(
    setting,
    event.oldValue,
    event.value,
    readHousehold(googleWorkbook()),
  );
  if (!rename) return;
  const book = googleWorkbook();
  if (exclusive(() => renamePerson(book, rename)) === "busy") {
    event.source.toast("Nie zmieniłem imienia w zakładkach. Wpisz je jeszcze raz.", "Dom");
  }
  assigneeChoices();
}

export function onOpen(): void {
  try {
    assigneeChoices();
  } catch (error) {
    console.error(error);
  }
  SpreadsheetApp.getUi()
    .createMenu("Dom")
    .addItem("Linki do telefonów", "showLinks")
    .addItem(CALENDAR_HELP_TITLE, "showCalendarHelp")
    .addItem("Nowy link: osoba 1", "replaceLinkPerson1")
    .addItem("Nowy link: osoba 2", "replaceLinkPerson2")
    .addSeparator()
    .addItem("Przygotuj arkusz", "setup")
    .addToUi();
}

export { showCalendarHelp, showLinks };
