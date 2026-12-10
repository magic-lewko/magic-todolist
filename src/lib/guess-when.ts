import { validEveryDays } from "./chores.ts";
import { addDays, daysBetween } from "./dates.ts";
import type { ClockTime, IsoDate } from "./types.ts";

/** Single words of the quick "Dodaj" field that say when: a time, a day, a date or a repeat. */

const A_MONDAY = "2024-01-01";
const LOOSE_TIME = /^(\d{1,2})(?:[:.](\d{2}))?$/;
const COLON_TIME = /^(\d{1,2}):(\d{2})$/;
const DOT_TIME = /^(\d{1,2})\.(\d{2})$/;
const DATE = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{2}|\d{4}))?$/;

const DAY_WORDS = new Map<string, number>([
  ["przedwczoraj", -2],
  ["wczoraj", -1],
  ["dziś", 0],
  ["dzis", 0],
  ["dzisiaj", 0],
  ["jutro", 1],
  ["jutra", 1],
  ["pojutrze", 2],
]);

const WEEKDAYS: readonly string[][] = [
  ["poniedziałek", "poniedzialek", "poniedziałku", "poniedzialku"],
  ["wtorek", "wtorku"],
  ["środa", "środę", "środy", "sroda", "srode", "srody"],
  ["czwartek", "czwartku"],
  ["piątek", "piątku", "piatek", "piatku"],
  ["sobota", "sobotę", "soboty", "sobote"],
  ["niedziela", "niedzielę", "niedzieli", "niedziele"],
];

const EVERY = new Map<string, number>([
  ["dzień", 1],
  ["dzien", 1],
  ["tydzień", 7],
  ["tydzien", 7],
  ["miesiąc", 30],
  ["miesiac", 30],
]);

const UNIT_DAYS = new Map<string, number>([
  ["dni", 1],
  ["dzień", 1],
  ["dzien", 1],
  ["tygodnie", 7],
  ["tygodni", 7],
  ["miesiące", 30],
  ["miesiace", 30],
  ["miesięcy", 30],
  ["miesiecy", 30],
]);

const COUNT_WORDS = new Map([
  ["dwa", 2],
  ["trzy", 3],
  ["cztery", 4],
]);

const pad = (value: number) => String(value).padStart(2, "0");

function clock(pattern: RegExp, word: string): ClockTime | null {
  const match = pattern.exec(word);
  if (!match) return null;
  const [hours, minutes] = [Number(match[1]), Number(match[2] ?? 0)];
  return hours <= 23 && minutes <= 59 ? `${pad(hours)}:${pad(minutes)}` : null;
}

/** "18:00" */
export const colonTime = (word: string) => clock(COLON_TIME, word);

/** "18.00"; read after dates, so "12.12" is a date. */
export const dotTime = (word: string) => clock(DOT_TIME, word);

/** "18", "18:00" or "18.00", after "o" or "godz.". */
export const looseTime = (word: string) => clock(LOOSE_TIME, word);

/** A real day `day.month.year`, or null for 31.02 and the like. */
function realDay(day: number, month: number, year: number): IsoDate | null {
  const iso = `${year}-${pad(month)}-${pad(day)}`;
  return month >= 1 && month <= 12 && day >= 1 && addDays(iso, 0) === iso ? iso : null;
}

/** "12.12" without a year: of last, this or next year, whichever is closest to today. */
function nearestDay(day: number, month: number, today: IsoDate): IsoDate | null {
  const year = Number(today.slice(0, 4));
  const options = [year - 1, year, year + 1]
    .map((candidate) => realDay(day, month, candidate))
    .filter((iso): iso is IsoDate => iso !== null);
  const distance = (iso: IsoDate) => Math.abs(daysBetween(today, iso));
  return options.sort((a, b) => distance(a) - distance(b))[0] ?? null;
}

/** "12.12", "12.12.2027" or "5.1.27". */
export function dateOf(word: string, today: IsoDate): IsoDate | null {
  const match = DATE.exec(word);
  if (!match) return null;
  const [day, month] = [Number(match[1]), Number(match[2])];
  if (!match[3]) return nearestDay(day, month, today);
  const year = Number(match[3]);
  return realDay(day, month, year < 100 ? 2000 + year : year);
}

/** 0 for Monday to 6 for Sunday; null when the word is no weekday. */
export function weekdayIndex(word: string): number | null {
  const index = WEEKDAYS.findIndex((forms) => forms.includes(word));
  return index === -1 ? null : index;
}

const weekdayOfDay = (day: IsoDate) => ((daysBetween(A_MONDAY, day) % 7) + 7) % 7;

/** The next such weekday, one to seven days ahead ("w piątek" on a Friday is next week). */
export function nextWeekday(index: number, today: IsoDate): IsoDate {
  return addDays(today, (index - weekdayOfDay(today) + 7) % 7 || 7);
}

/** The last such weekday, today when today is that day: the day of an expense. */
export function lastWeekday(index: number, today: IsoDate): IsoDate {
  return addDays(today, -((weekdayOfDay(today) - index + 7) % 7));
}

/** "wczoraj", "dziś", "jutro", "pojutrze" or a weekday ("piątek", "środę", "do piątku"). */
export function dayOf(word: string, today: IsoDate): IsoDate | null {
  const offset = DAY_WORDS.get(word);
  if (offset !== undefined) return addDays(today, offset);
  const index = weekdayIndex(word);
  return index === null ? null : nextWeekday(index, today);
}

function countOf(word: string): number | null {
  return COUNT_WORDS.get(word) ?? (/^\d{1,3}$/.test(word) ? Number(word) : null);
}

/**
 * "codziennie", "co tydzień", "co miesiąc", "co 3 dni", "co dwa tygodnie": the days between
 * and how many words it took, from the words at the start of `words`.
 */
export function everyOf(words: readonly string[]): { days: number; take: number } | null {
  const [first, second = "", third = ""] = words;
  if (first === "codziennie") return { days: 1, take: 1 };
  if (first !== "co") return null;
  const simple = EVERY.get(second);
  if (simple) return { days: simple, take: 2 };
  const count = countOf(second);
  const days = validEveryDays(count === null ? null : count * (UNIT_DAYS.get(third) ?? NaN));
  return days ? { days, take: 3 } : null;
}
