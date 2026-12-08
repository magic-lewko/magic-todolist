/// <reference types="google-apps-script" />
import { googleWorkbook, readKeys } from "./google.ts";
import { readHousehold } from "./read.ts";

/** Dialogs of the "Dom" menu: the links for the phones and how to share the calendar "Dom". */

declare const DEPLOYMENT_ID: string;

const APP_URL = "https://magic-lewko.github.io/magic-todolist/";
export const CALENDAR_HELP_TITLE = "Kalendarz Dom: jak udostępnić";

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
  const calendar = escape(
    `Kalendarz „Dom” udostępnij drugiej osobie: menu Dom, ${CALENDAR_HELP_TITLE}.`,
  );
  const html = `<style>body{font:14px sans-serif}input{width:100%;margin:4px 0}button{margin-bottom:12px}</style>
    <p>Każda osoba wkleja swój link w aplikacji: kółko z inicjałem, Ustawienia. Na Androidzie można też otworzyć link.</p>
    ${rows.join("")}<p>Nikomu innemu nie wysyłaj tych linków. Gdy link wycieknie, wymień go w menu Dom.</p>
    <p>${calendar}</p>
    <script>${COPY_SCRIPT}</script>`;
  ui.showModalDialog(
    HtmlService.createHtmlOutput(html).setWidth(520).setHeight(420),
    "Linki do telefonów",
  );
}

const CALENDAR_LEAD =
  "Wydarzenia z aplikacji są w Twoim Kalendarzu Google „Dom”. Druga osoba widzi je i dostaje przypomnienia, gdy udostępnisz jej ten kalendarz.";

const CALENDAR_STEPS = [
  "Na komputerze otwórz Kalendarz Google (calendar.google.com). Przy kalendarzu „Dom” kliknij trzy kropki, potem „Ustawienia i udostępnianie”.",
  "W części „Udostępnij określonym osobom” dodaj e-mail drugiej osoby z uprawnieniem „Wprowadzanie zmian w wydarzeniach”.",
  "Druga osoba otwiera e-mail z zaproszeniem i dodaje kalendarz „Dom”.",
  "Telefon z aplikacją Kalendarz Google: Ustawienia, „Dom”, włącz powiadomienia.",
  "iPhone z systemowym Kalendarzem: otwórz w przeglądarce calendar.google.com/calendar/syncselect, zaznacz „Dom” i zapisz. Kalendarz „Dom” pojawi się w aplikacji Kalendarz.",
  "Każda osoba sama ustawia swoje przypomnienia: Google trzyma je osobno dla każdego konta.",
];

export function showCalendarHelp(): void {
  const steps = CALENDAR_STEPS.map((step) => `<li>${escape(step)}</li>`).join("");
  const html = `<style>body{font:14px sans-serif;line-height:1.45}li{margin-bottom:8px}</style>
    <p>${escape(CALENDAR_LEAD)}</p><ol>${steps}</ol>`;
  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(html).setWidth(520).setHeight(440),
    CALENDAR_HELP_TITLE,
  );
}
