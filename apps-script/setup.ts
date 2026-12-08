/// <reference types="google-apps-script" />
import type { PersonId } from "../src/lib/types.ts";
import { googleServices, googleWorkbook, newKey, readKeys, spreadsheet } from "./google.ts";
import { PERSON_SETTING, readHousehold } from "./read.ts";
import { renameFromEdit, renamePerson } from "./rename.ts";
import { HEADERS, TAB } from "./schema.ts";

/** The "Dom" menu: prepare the sheet, show the links for the phones and replace a link. */

declare const DEPLOYMENT_ID: string;

const APP_URL = "https://magic-lewko.github.io/magic-todolist/";
const HISTORY_NOTE =
  "Nie czyść tej zakładki. Po kolumnie „zmiana” skrypt poznaje zmiany wysłane drugi raz.";
const DEFAULT_SETTINGS = [
  ["tryb", "para"],
  ["osoba_1", "Osoba 1"],
  ["osoba_2", "Osoba 2"],
];

function ensureTab(name: string, header: string[]) {
  const book = spreadsheet();
  const sheet = book.getSheetByName(name) ?? book.insertSheet(name);
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, header.length).setValues([header]);
  sheet.getRange(1, 1, 1, header.length).setFontWeight("bold");
  sheet.setFrozenRows(1);
  const rows = Math.max(sheet.getMaxRows() - 1, 1);
  sheet.getRange(2, 1, rows, header.length).setNumberFormat("@");
  return sheet;
}

function fillSettings() {
  const sheet = ensureTab(TAB.settings, HEADERS[TAB.settings]);
  const present = new Set(
    sheet
      .getRange(1, 1, sheet.getLastRow(), 1)
      .getValues()
      .map((row) => String(row[0])),
  );
  for (const [key, value] of DEFAULT_SETTINGS) {
    if (!present.has(key)) sheet.appendRow([key, value, ""]);
  }
}

function assigneeChoices() {
  const names = readHousehold(googleWorkbook()).people.map((person) => person.name);
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList([...names, "razem"], true)
    .setAllowInvalid(true)
    .build();
  const sheet = spreadsheet().getSheetByName(TAB.tasks);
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

export function setup(): void {
  for (const [name, header] of Object.entries(HEADERS)) ensureTab(name, header);
  fillSettings();
  spreadsheet().getSheetByName(TAB.history)?.getRange(1, 1).setNote(HISTORY_NOTE);
  assigneeChoices();
  removeEmptyStartTab();
  const keys = readKeys();
  for (const person of Object.keys(PERSON_SETTING)) {
    if (!keys[person]) newKey(person);
  }
  try {
    showLinks();
  } catch {
    console.log("Gotowe. Otwórz arkusz i menu Dom, Linki do telefonów.");
  }
}

const COPY_SCRIPT = `function copyLink(button) {
  var input = button.previousElementSibling;
  var done = function () { button.textContent = "Skopiowano"; };
  var fallback = function () { input.select(); if (document.execCommand("copy")) done(); };
  if (navigator.clipboard) navigator.clipboard.writeText(input.value).then(done, fallback);
  else fallback();
}`;

const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function linkFor(key: string): string {
  return `${APP_URL}#/polacz?s=${encodeURIComponent(DEPLOYMENT_ID)}&k=${key}`;
}

export function showLinks(): void {
  const ui = SpreadsheetApp.getUi();
  if (!DEPLOYMENT_ID) {
    ui.alert("Skrypt nie jest jeszcze wdrożony. Wdróż go poleceniem pnpm script:deploy.");
    return;
  }
  const keys = readKeys();
  const people = readHousehold(googleWorkbook()).people;
  const rows = people.map((person) => {
    const key = keys[person.id];
    const link = key ? escape(linkFor(key)) : "";
    return `<h3>${escape(person.name)}</h3><input readonly value="${link}" onclick="this.select()">
      <button onclick="copyLink(this)">Kopiuj</button>`;
  });
  const html = `<style>body{font:14px sans-serif}input{width:100%;margin:4px 0}button{margin-bottom:12px}</style>
    <p>Każda osoba wkleja swój link w aplikacji: kółko z inicjałem, Ustawienia. Na Androidzie można też otworzyć link.</p>
    ${rows.join("")}<p>Nikomu innemu nie wysyłaj tych linków. Gdy link wycieknie, wymień go w menu Dom.</p>
    <script>${COPY_SCRIPT}</script>`;
  ui.showModalDialog(
    HtmlService.createHtmlOutput(html).setWidth(520).setHeight(380),
    "Linki do telefonów",
  );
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
  const services = googleServices();
  if (services.exclusive(() => renamePerson(services.book, rename)) === "busy") {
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
    .addItem("Nowy link: osoba 1", "replaceLinkPerson1")
    .addItem("Nowy link: osoba 2", "replaceLinkPerson2")
    .addSeparator()
    .addItem("Przygotuj arkusz", "setup")
    .addToUi();
}
