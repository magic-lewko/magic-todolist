import { parseAmount } from "./budget.ts";
import {
  colonTime,
  dateOf,
  dayOf,
  dotTime,
  everyOf,
  looseTime,
  weekdayIndex,
} from "./guess-when.ts";
import type { Assignee, ClockTime, IsoDate, Person } from "./types.ts";

/**
 * Reads the words of the quick "Dodaj" field: days, times, amounts, repeats and people. Every word
 * it understands leaves the text; the rest is the title. The first match of each kind wins, a
 * second one stays in the title.
 */

export interface Signals {
  words: string[];
  day: IsoDate | null;
  /** 0 (Monday) to 6 when the day came from a weekday name: an expense takes the last such day. */
  weekday: number | null;
  time: ClockTime | null;
  amount: number | null;
  everyDays: number | null;
  who: Assignee | null;
}

type Found = Partial<Omit<Signals, "words">>;

interface Scan {
  low: string[];
  today: IsoDate;
  people: readonly Person[];
}

interface Hit {
  take: number;
  found: Found;
}

type Rule = (scan: Scan, at: number) => Hit | null;

const NUMBER = /^\d{1,7}(?:[.,]\d{1,2})?$/;
const MONEY = /^(\d{1,7}(?:[.,]\d{1,2})?)(?:zł|zl|pln)$/;
const BARE_MONEY = /^\d{1,7}[.,]\d{1,2}$/;
const CURRENCY = new Set(["zł", "zl", "pln", "złotych", "zlotych"]);
const DECIMAL = /^\d+(?:[.,]\d+)?$/;
const WITH_UNIT = /^\d+(?:[.,]\d+)?(?:l|ml|kg|g|dag|dkg|szt|%|op)$/;
const UNITS = new Set([
  "l",
  "ml",
  "kg",
  "g",
  "dag",
  "dkg",
  "szt",
  "sztuk",
  "sztuki",
  "%",
  "op",
  "opak",
]);
const DIGIT_GROUPS = /(^|\s)(\d{1,3}(?:[ \u00a0]\d{3})+)(?!\d)/g;
const TIME_PREFIX = ["o", "od", "godz", "godzina", "około", "ok"];
const DAY_PREFIX = ["na", "do", "od", "w", "we", "dnia"];
const OTHER_PREPOSITIONS = new Set(["do", "od", "u", "z", "ze", "bez", "koło", "obok", "zamiast"]);
const TOGETHER = new Set(["razem", "oboje"]);

function one<K extends keyof Found>(key: K, value: Found[K] | null, take = 1): Hit | null {
  return value === null || value === undefined ? null : { take, found: { [key]: value } as Found };
}

function withPrefix(prefixes: readonly string[], rule: Rule): Rule {
  return (scan, at) => {
    const own = rule(scan, at);
    if (own || !prefixes.includes(scan.low[at])) return own;
    const next = rule(scan, at + 1);
    return next ? { ...next, take: next.take + 1 } : null;
  };
}

const word = (scan: Scan, at: number) => scan.low[at] ?? "";

/** "1,5 l", "0,5kg", "3,2%", "2 szt": an amount of a product, not money. The words that it takes. */
function quantityAt(low: readonly string[], at: number): number {
  if (WITH_UNIT.test(low[at] ?? "")) return 1;
  return DECIMAL.test(low[at] ?? "") && UNITS.has(low[at + 1] ?? "") ? 2 : 0;
}

const quantity: Rule = (scan, at) => {
  const take = quantityAt(scan.low, at);
  return take > 0 ? { take, found: {} } : null;
};

const dayWord: Rule = (scan, at) => {
  const day = dayOf(word(scan, at), scan.today);
  return day ? { take: 1, found: { day, weekday: weekdayIndex(word(scan, at)) } } : null;
};

const every: Rule = (scan, at) => {
  const found = everyOf(scan.low.slice(at, at + 3));
  return one("everyDays", found?.days ?? null, found?.take);
};

/** "120 zł", "120zł", "45,90 zł". */
const money: Rule = (scan, at) => {
  const joined = MONEY.exec(word(scan, at));
  if (joined) return one("amount", parseAmount(joined[1]));
  const next = NUMBER.test(word(scan, at)) && CURRENCY.has(word(scan, at + 1));
  return next ? one("amount", parseAmount(word(scan, at)), 2) : null;
};

const prefixedTime: Rule = (scan, at) =>
  TIME_PREFIX.includes(word(scan, at)) ? one("time", looseTime(word(scan, at + 1)), 2) : null;

const RULES: readonly Rule[] = [
  quantity,
  every,
  money,
  prefixedTime,
  withPrefix(["na"], (scan, at) => one("time", colonTime(word(scan, at)))),
  withPrefix(DAY_PREFIX, (scan, at) => one("day", dateOf(word(scan, at), scan.today))),
  (scan, at) => one("time", dotTime(word(scan, at))),
  (scan, at) =>
    BARE_MONEY.test(word(scan, at)) ? one("amount", parseAmount(word(scan, at))) : null,
  withPrefix(DAY_PREFIX, dayWord),
  (scan, at) =>
    scan.people.length > 0 && TOGETHER.has(word(scan, at)) ? one("who", "both") : null,
  nameInTitle,
  withPrefix(["dla"], (scan, at) => one("who", personAt(scan, at)?.id ?? null)),
];

/**
 * The name or its genitive, as in "dla Kuby": "Kuba", "Kuby", "Ani", "Oli", "Mateusza". Other
 * forms ("Kubę", "z Kubą") are objects of the sentence, not the person it is for.
 */
export function isNameForm(text: string, name: string): boolean {
  const full = name.trim().toLowerCase();
  const stem = /[aeiouyąę]$/.test(full) ? full.slice(0, -1) : full;
  const ends = full.endsWith("ia") ? ["", "a", "y", "i"] : ["a", "y", "i"];
  return text === full || (stem.length >= 2 && ends.some((end) => text === stem + end));
}

function personAt(scan: Scan, at: number): Person | null {
  return scan.people.find((person) => isNameForm(word(scan, at), person.name)) ?? null;
}

/** "do Kuby", "od Ani": a name after another preposition is part of the title, not the person. */
function nameInTitle(scan: Scan, at: number): Hit | null {
  const kept = OTHER_PREPOSITIONS.has(word(scan, at)) && personAt(scan, at + 1) !== null;
  return kept ? { take: 2, found: {} } : null;
}

const clean = (token: string) =>
  token
    .toLowerCase()
    .replace(/^[("„'“]+/, "")
    .replace(/[)"”',;!?.:]+$/, "");

/** The words without numbers and quantities: "mąka 1 kg" -> "mąka", for counting the words. */
export function withoutQuantities(words: readonly string[]): string[] {
  const low = words.map(clean);
  const number = (index: number) => DECIMAL.test(low[index] ?? "");
  return words.filter(
    (_, index) =>
      !number(index) &&
      !WITH_UNIT.test(low[index]) &&
      !(UNITS.has(low[index]) && number(index - 1)),
  );
}

/** "2 500 zł" -> "2500 zł", "1 234,50" -> "1234,50" (also with non-breaking spaces). */
export function joinDigitGroups(text: string): string {
  return text.replace(
    DIGIT_GROUPS,
    (_, lead: string, number: string) => lead + number.replace(/\s/g, ""),
  );
}

function isNew(signals: Signals, found: Found): boolean {
  const keys = Object.keys(found) as (keyof Found)[];
  return keys.length > 0 && keys.every((key) => signals[key] === null);
}

/** The signals of `text`; `people` are the names to look for (none in the "Tylko ja" mode). */
export function readSignals(text: string, today: IsoDate, people: readonly Person[]): Signals {
  const tokens = joinDigitGroups(text.trim()).split(/\s+/).filter(Boolean);
  const scan: Scan = { low: tokens.map(clean), today, people };
  const signals: Signals = {
    words: [],
    day: null,
    weekday: null,
    time: null,
    amount: null,
    everyDays: null,
    who: null,
  };
  let at = 0;
  while (at < tokens.length) {
    const hit = RULES.map((rule) => rule(scan, at)).find((item) => item !== null) ?? null;
    const take = hit?.take ?? 1;
    if (hit && isNew(signals, hit.found)) Object.assign(signals, hit.found);
    else signals.words.push(...tokens.slice(at, at + take));
    at += take;
  }
  return signals;
}
