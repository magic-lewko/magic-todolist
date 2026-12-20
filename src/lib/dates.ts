import type { IsoDate } from "./types.ts";

const DAY_MS = 86_400_000;

function parse(date: IsoDate): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toIsoDate(date: Date): IsoDate {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function today(now: Date = new Date()): IsoDate {
  return toIsoDate(now);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const result = parse(date);
  result.setDate(result.getDate() + days);
  return toIsoDate(result);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. Safe across DST changes. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  const start = parse(from);
  const end = parse(to);
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((utcEnd - utcStart) / DAY_MS);
}

const WEEKDAYS = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
const MONTHS = [
  "stycznia",
  "lutego",
  "marca",
  "kwietnia",
  "maja",
  "czerwca",
  "lipca",
  "sierpnia",
  "września",
  "października",
  "listopada",
  "grudnia",
];

const SHORT_MONTHS = [
  "sty",
  "lut",
  "mar",
  "kwi",
  "maj",
  "cze",
  "lip",
  "sie",
  "wrz",
  "paź",
  "lis",
  "gru",
];

/** "8 gru": a date in a narrow column next to a list row. */
export function shortDate(date: IsoDate): string {
  const value = parse(date);
  return `${value.getDate()} ${SHORT_MONTHS[value.getMonth()]}`;
}

/** "Wtorek, 8 grudnia" */
export function longDate(date: IsoDate): string {
  const value = parse(date);
  const weekday = WEEKDAYS[value.getDay()];
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${value.getDate()} ${MONTHS[value.getMonth()]}`;
}

/** "dziś", "jutro", "wczoraj" or "12 grudnia". */
export function dayLabel(date: IsoDate, today: IsoDate): string {
  const distance = daysBetween(today, date);
  if (distance === 0) return "dziś";
  if (distance === 1) return "jutro";
  if (distance === -1) return "wczoraj";
  const value = parse(date);
  return `${value.getDate()} ${MONTHS[value.getMonth()]}`;
}

/** Local "YYYY-MM-DD HH:MM", the form of the end of a status set by hand. */
export function localDateTime(date: Date): string {
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return `${toIsoDate(date)} ${time}`;
}
