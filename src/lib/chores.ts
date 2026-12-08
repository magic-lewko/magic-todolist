import { addDays, daysBetween } from "./dates.ts";
import { isSolo, personName } from "./people.ts";
import { choreDue } from "./summary.ts";
import type { Chore, IsoDate, Snapshot } from "./types.ts";

/** The chores taken in turns: when each is due, whose turn it is and the header of "Obowiązki". */

export const INTERVALS = [
  { days: 1, label: "codziennie" },
  { days: 7, label: "co tydzień" },
  { days: 14, label: "co 2 tygodnie" },
  { days: 30, label: "co miesiąc" },
] as const;

export const MAX_EVERY_DAYS = 365;
const SOON_DAYS = 2;
const MIN_BAR = 4;

/** The day a chore is due; a chore never done is due today. */
export function dueDay(chore: Chore, day: IsoDate): IsoDate {
  return choreDue(chore) ?? day;
}

/** All chores, the most urgent first (the sheet order when equal). */
export function choreList(snapshot: Snapshot, day: IsoDate): Chore[] {
  return [...snapshot.chores].sort((a, b) => dueDay(a, day).localeCompare(dueDay(b, day)));
}

export function choresForToday(snapshot: Snapshot, day: IsoDate): Chore[] {
  return choreList(snapshot, day).filter((chore) => dueDay(chore, day) <= day);
}

/** "Zaległe 2 dni", "Zaległe 1 dzień", "Dziś", "Jutro", "Za 3 dni". */
export function dueLabel(chore: Chore, day: IsoDate): { text: string; late: boolean } {
  const distance = daysBetween(day, dueDay(chore, day));
  if (distance < 0) {
    const late = -distance;
    return { text: `Zaległe ${late} ${late === 1 ? "dzień" : "dni"}`, late: true };
  }
  if (distance === 0) return { text: "Dziś", late: false };
  if (distance === 1) return { text: "Jutro", late: false };
  return { text: `Za ${distance} dni`, late: false };
}

export function everyLabel(days: number): string {
  return INTERVALS.find((item) => item.days === days)?.label ?? `co ${days} dni`;
}

/** "kolej: Twoja" or "kolej: Kuba"; nothing when alone or when nobody is set. */
export function turnLabel(chore: Chore, snapshot: Snapshot): string | null {
  if (isSolo(snapshot.household) || chore.nextTurn === null) return null;
  if (chore.nextTurn === snapshot.me) return "kolej: Twoja";
  return `kolej: ${personName(snapshot.household, chore.nextTurn)}`;
}

export type BarTone = "late" | "soon" | "ok";

/** How much of the interval has passed (4-100 %) and the colour of the bar. */
export function progress(chore: Chore, day: IsoDate): { width: number; tone: BarTone } {
  const passed = chore.lastDone === null ? chore.everyDays : daysBetween(chore.lastDone, day);
  const ratio = Math.min(passed / Math.max(chore.everyDays, 1), 1);
  const distance = daysBetween(day, dueDay(chore, day));
  let tone: BarTone = "ok";
  if (distance < 0) tone = "late";
  else if (distance <= 1) tone = "soon";
  return { width: Math.max(ratio * 100, MIN_BAR), tone };
}

/** The header: what is due within 2 days (with a partner: only where it is my turn). */
export function choresSubtitle(snapshot: Snapshot, day: IsoDate): string {
  const solo = isSolo(snapshot.household);
  const limit = addDays(day, SOON_DAYS);
  const soon = snapshot.chores.filter(
    (chore) => (solo || chore.nextTurn === snapshot.me) && dueDay(chore, day) <= limit,
  ).length;
  if (solo) return soon > 0 ? `W ciągu 2 dni: ${soon}` : "Nic pilnego";
  return soon > 0 ? `Twoja kolej: ${soon} w ciągu 2 dni` : "Nic pilnego po Twojej stronie";
}

/** The number of days from the form, or null when it is not a whole number from 1 to 365. */
export function validEveryDays(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= 1 && value <= MAX_EVERY_DAYS ? value : null;
}
