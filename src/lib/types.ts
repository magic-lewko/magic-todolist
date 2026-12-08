/**
 * Data shapes shared by the app, the demo and the sheet script (apps-script/).
 * Dates are plain text "YYYY-MM-DD" and times "HH:MM" in local time, never Date objects,
 * so that the sheet and time zones cannot shift them.
 */

export type IsoDate = string;
export type ClockTime = string;
export type PersonId = string;

export type Assignee = PersonId | "both";

export interface Person {
  id: PersonId;
  name: string;
}

export interface Household {
  mode: "solo" | "duo";
  people: Person[];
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
}

export interface ShopItem {
  id: string;
  name: string;
  quantity: string;
  section: string;
  bought: boolean;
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

export interface CalendarEvent {
  id: string;
  calendar: PersonId | "home";
  title: string;
  place: string;
  date: IsoDate;
  start: ClockTime;
  end: ClockTime;
}

export interface Snapshot {
  household: Household;
  me: PersonId;
  tasks: Task[];
  shopping: ShopItem[];
  chores: Chore[];
  events: CalendarEvent[];
}
