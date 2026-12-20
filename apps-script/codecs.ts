import { ASSISTANT, ASSISTANT_NAME } from "../src/lib/assistant.ts";
import { amountText, parseAmount } from "../src/lib/budget.ts";
import type { CellValue } from "../src/lib/protocol.ts";
import type { Assignee, ClockTime, IsoDate, Person, PersonId } from "../src/lib/types.ts";
import type { Raw } from "./workbook.ts";

/**
 * Cells to app values and back. People edit the sheet by hand, so reading never throws: a cell that
 * makes no sense becomes empty and the rest of the row stays. Writing checks the value and throws
 * InvalidValue, so one bad change is skipped instead of breaking the whole batch.
 */

export interface Context {
  people: Person[];
  local(date: Date): { date: IsoDate; time: ClockTime };
}

export class InvalidValue extends Error {}

const BOTH = "razem";
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DOTTED_DATE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;
const TIME = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;
const FORMULA_START = /^[=+\-@]/;
const FORCED_TEXT = /^'(?=[=+\-@])/;

const pad = (value: number) => String(value).padStart(2, "0");

export function readText(raw: Raw | undefined): string {
  if (raw === null || raw === undefined) return "";
  return String(raw).trim().replace(FORCED_TEXT, "");
}

/** Keeps "=2+2" or "-1 kg" as text: Sheets would read it as a formula or a number. */
export function writeText(value: CellValue): string {
  const text = value === null ? "" : String(value).trim();
  if (text.length > 500) throw new InvalidValue("text too long");
  return FORMULA_START.test(text) ? `'${text}` : text;
}

/** The Asystent's result and message: longer than a title, still plain text. */
export function writeLongText(value: CellValue): string {
  const text = value === null ? "" : String(value).trim();
  if (text.length > 5000) throw new InvalidValue("text too long");
  return FORMULA_START.test(text) ? `'${text}` : text;
}

function validDate(year: number, month: number, day: number): IsoDate | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function readDate(raw: Raw | undefined, context: Context): IsoDate | null {
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : context.local(raw).date;
  const text = readText(raw);
  const iso = ISO_DATE.exec(text);
  if (iso) return validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const dotted = DOTTED_DATE.exec(text);
  if (dotted) return validDate(Number(dotted[3]), Number(dotted[2]), Number(dotted[1]));
  return null;
}

export function writeDate(value: CellValue): string {
  if (value === null || value === "") return "";
  if (typeof value !== "string" || !ISO_DATE.test(value)) throw new InvalidValue("bad date");
  return value;
}

export function readTime(raw: Raw | undefined, context: Context): ClockTime | null {
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : context.local(raw).time;
  const match = TIME.exec(readText(raw));
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return null;
  return `${pad(Number(match[1]))}:${match[2]}`;
}

export function writeTime(value: CellValue): string {
  if (value === null || value === "") return "";
  if (typeof value !== "string" || !TIME.test(value)) throw new InvalidValue("bad time");
  return value;
}

export function readFlag(raw: Raw | undefined, yes: string): boolean {
  if (raw === true) return true;
  return readText(raw).toLowerCase() === yes;
}

export function writeFlag(value: CellValue, yes: string, no: string): string {
  if (typeof value !== "boolean") throw new InvalidValue("bad flag");
  return value ? yes : no;
}

export function readCount(raw: Raw | undefined, fallback: number): number {
  const value = typeof raw === "number" ? raw : Number(readText(raw));
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function writeCount(value: CellValue): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 3650) {
    throw new InvalidValue("bad number");
  }
  return value;
}

/** "45,90", "45.9", 45.9 or "45 zł" -> 4590 grosze; 0 when the cell is not an amount. */
export function readAmount(raw: Raw | undefined): number {
  if (typeof raw === "number") return raw > 0 && Number.isFinite(raw) ? Math.round(raw * 100) : 0;
  return parseAmount(readText(raw)) ?? 0;
}

/** Grosze -> "45,90", the way people type amounts in a Polish sheet. */
export function writeAmount(value: CellValue): string {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 100_000_000) {
    throw new InvalidValue("bad amount");
  }
  return amountText(value);
}

export function readPerson(raw: Raw | undefined, context: Context): PersonId | null {
  const name = readText(raw).toLowerCase();
  return context.people.find((person) => person.name.toLowerCase() === name)?.id ?? null;
}

export function writePerson(value: CellValue, context: Context): string {
  const person = context.people.find((item) => item.id === value);
  if (!person) throw new InvalidValue("unknown person");
  return person.name;
}

/** A person, "Asystent" (T18) or "razem"; a name nobody has counts as both. */
export function readAssignee(raw: Raw | undefined, context: Context): Assignee {
  if (readText(raw).toLowerCase() === ASSISTANT_NAME.toLowerCase()) return ASSISTANT;
  return readPerson(raw, context) ?? "both";
}

export function writeAssignee(value: CellValue, context: Context): string {
  if (value === ASSISTANT) return ASSISTANT_NAME;
  return value === "both" ? BOTH : writePerson(value, context);
}

export function readStamp(raw: Raw | undefined, context: Context): string {
  if (!(raw instanceof Date)) return readText(raw);
  const local = context.local(raw);
  return `${local.date} ${local.time}`;
}
