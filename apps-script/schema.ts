import type { CellValue, SheetTable } from "../src/lib/protocol.ts";
import { addDays } from "../src/lib/dates.ts";
import {
  readAmount,
  readAssignee,
  readCount,
  readDate,
  readFlag,
  readPerson,
  readStamp,
  readText,
  readTime,
  writeAmount,
  writeAssignee,
  writeCount,
  writeDate,
  writeFlag,
  writeLongText,
  writePerson,
  writeText,
  writeTime,
  type Context,
} from "./codecs.ts";
import type { Raw } from "./workbook.ts";

/** Tabs and columns of the "Dom" sheet, as in the mockup. Row 1 of each tab holds these names. */

export const TAB = {
  tasks: "Zadania",
  shopping: "Zakupy",
  chores: "Obowiązki",
  expenses: "Wydatki",
  status: "Status",
  history: "Historia",
  settings: "Ustawienia",
} as const;

export const HEADERS: Record<string, string[]> = {
  [TAB.tasks]: [
    "id",
    "tytul",
    "kto",
    "termin",
    "godzina",
    "status",
    "w_kalendarzu",
    "zmienil",
    "zmieniono",
    "wydarzenie",
    "wynik",
    "wiadomosc",
  ],
  [TAB.shopping]: ["id", "produkt", "ilosc", "dzial", "kupione", "dodal"],
  [TAB.chores]: [
    "id",
    "nazwa",
    "co_ile_dni",
    "ostatnio",
    "ostatnio_kto",
    "nastepna_kolej",
    "termin",
  ],
  [TAB.expenses]: ["id", "data", "kwota", "kategoria", "opis", "placil", "dodal"],
  [TAB.status]: ["osoba", "status_reczny", "do_godziny", "zmieniono"],
  [TAB.history]: ["czas", "kto", "akcja", "arkusz", "id", "zmiana", "pola"],
  [TAB.settings]: ["klucz", "wartosc", "zmieniono"],
};

export interface Field {
  column: string;
  read(raw: Raw | undefined, context: Context): CellValue;
  /** Missing for fields the phone cannot change (they are set by the script). */
  write?(value: CellValue, context: Context): Raw;
}

/** Columns the script fills from other fields, as text (no formulas: they break appending rows). */
export interface Derived {
  /** The fields whose change fills the columns again. */
  from: string[];
  cells(item: Record<string, CellValue>): Record<string, Raw>;
}

export interface TableSpec {
  tab: string;
  idPrefix: string;
  fields: Record<string, Field>;
  /** Columns the script fills on every change: who and when. */
  changedBy?: string;
  changedAt?: string;
  /** Column the script fills when a row is created. */
  addedBy?: string;
  derived?: Derived;
}

const text = (column: string): Field => ({ column, read: readText, write: writeText });
const date = (column: string): Field => ({ column, read: readDate, write: writeDate });
/** Empty for nobody: a chore that was never done has no "ostatnio_kto". */
const person = (column: string): Field => ({
  column,
  read: readPerson,
  write: (value, context) => (value === null ? "" : writePerson(value, context)),
});
const flag = (column: string, yes: string, no: string): Field => ({
  column,
  read: (raw) => readFlag(raw, yes),
  write: (value) => writeFlag(value, yes, no),
});

export const TABLES: Record<SheetTable, TableSpec> = {
  tasks: {
    tab: TAB.tasks,
    idPrefix: "t",
    changedBy: "zmienil",
    changedAt: "zmieniono",
    fields: {
      title: text("tytul"),
      who: { column: "kto", read: readAssignee, write: writeAssignee },
      due: date("termin"),
      time: { column: "godzina", read: readTime, write: writeTime },
      done: flag("status", "zrobione", "do zrobienia"),
      inCalendar: flag("w_kalendarzu", "tak", ""),
      changedBy: { column: "zmienil", read: (raw, context) => readPerson(raw, context) ?? "" },
      changedAt: { column: "zmieniono", read: readStamp },
      result: { column: "wynik", read: readText, write: writeLongText },
      message: { column: "wiadomosc", read: readText, write: writeLongText },
    },
  },
  shopping: {
    tab: TAB.shopping,
    idPrefix: "s",
    addedBy: "dodal",
    fields: {
      name: text("produkt"),
      quantity: text("ilosc"),
      section: text("dzial"),
      bought: flag("kupione", "tak", "nie"),
      addedBy: { column: "dodal", read: (raw, context) => readPerson(raw, context) ?? "" },
    },
  },
  expenses: {
    tab: TAB.expenses,
    idPrefix: "w",
    addedBy: "dodal",
    fields: {
      date: date("data"),
      amount: { column: "kwota", read: readAmount, write: writeAmount },
      category: text("kategoria"),
      note: text("opis"),
      paidBy: person("placil"),
      addedBy: { column: "dodal", read: (raw, context) => readPerson(raw, context) ?? "" },
    },
  },
  chores: {
    tab: TAB.chores,
    idPrefix: "c",
    fields: {
      name: text("nazwa"),
      everyDays: { column: "co_ile_dni", read: (raw) => readCount(raw, 7), write: writeCount },
      lastDone: date("ostatnio"),
      lastBy: person("ostatnio_kto"),
      nextTurn: person("nastepna_kolej"),
    },
    derived: {
      from: ["lastDone", "everyDays"],
      cells: ({ lastDone, everyDays }) => ({
        termin: typeof lastDone === "string" ? addDays(lastDone, Number(everyDays)) : "",
      }),
    },
  },
};
