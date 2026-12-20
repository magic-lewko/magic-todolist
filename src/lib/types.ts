/**
 * Data shapes shared by the app, the demo and the sheet script (apps-script/).
 * Dates are plain text "YYYY-MM-DD" and times "HH:MM" in local time, never Date objects,
 * so that the sheet and time zones cannot shift them.
 */

export type IsoDate = string;
export type ClockTime = string;
export type PersonId = string;

/** A person, "both", or for a task also "asst": the Asystent (src/lib/assistant.ts). */
export type Assignee = PersonId | "both";

export interface Person {
  id: PersonId;
  name: string;
}

export type Mode = "solo" | "duo";

export interface Household {
  mode: Mode;
  people: Person[];
  /** Shop departments in the order of the shop (Ustawienia, row "dzialy"). */
  sections: string[];
  /** Budget categories with monthly limits (Ustawienia, row "budzet"). */
  budget: BudgetLimit[];
}

/** A category of the budget and its monthly limit in grosze (0: no limit). */
export interface BudgetLimit {
  category: string;
  limit: number;
}

export interface Task {
  id: string;
  title: string;
  who: Assignee;
  due: IsoDate | null;
  time: ClockTime | null;
  done: boolean;
  inCalendar: boolean;
  changedBy: PersonId;
  changedAt: string;
  /** Written by the Asystent only (columns "wynik" and "wiadomosc"); missing in older data. */
  result?: string;
  message?: string;
}

export interface ShopItem {
  id: string;
  name: string;
  quantity: string;
  section: string;
  bought: boolean;
  addedBy: PersonId;
}

/** An expense typed by hand. `amount` is in grosze; `paidBy` is null when the sheet names nobody. */
export interface Expense {
  id: string;
  date: IsoDate;
  amount: number;
  category: string;
  note: string;
  paidBy: PersonId | null;
  addedBy: PersonId;
}

export interface Chore {
  id: string;
  name: string;
  everyDays: number;
  lastDone: IsoDate | null;
  lastBy: PersonId | null;
  nextTurn: PersonId | null;
}

/**
 * An event of the shared Google calendar "Dom". `who` is the person it belongs to, or "both".
 * A timed event runs from `date start` to `endDate end` (past midnight when endDate is later).
 * An all-day event has no times and covers `date` to `endDate`, both days included.
 */
export interface CalendarEvent {
  id: string;
  who: Assignee;
  title: string;
  place: string;
  date: IsoDate;
  endDate: IsoDate;
  start: ClockTime | null;
  end: ClockTime | null;
}

/** A status set by hand ("Na zakupach") until a local time "YYYY-MM-DD HH:MM". */
export interface PersonStatus {
  person: PersonId;
  label: string;
  until: string;
}

export interface Snapshot {
  household: Household;
  me: PersonId;
  tasks: Task[];
  shopping: ShopItem[];
  chores: Chore[];
  expenses: Expense[];
  events: CalendarEvent[];
  statuses: PersonStatus[];
  /** False when the script could not read the "Dom" calendar: events are then missing, not empty. */
  calendarReady: boolean;
}
