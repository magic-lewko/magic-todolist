import { ASSISTANT, ASSISTANT_NAME, forAssistant, isReady } from "./assistant.ts";
import { addDays, localDateTime, shortDate } from "./dates.ts";
import type { FieldValues } from "./protocol.ts";
import { isSolo, otherPerson } from "./people.ts";
import type { Assignee, ClockTime, Household, IsoDate, PersonId, Task } from "./types.ts";

/** The Zadania screen and the task form: filters, groups and the values the form sends. */

export type TaskFilter = "all" | "mine" | "waiting";

export interface Option<T> {
  id: T;
  label: string;
}

/** "Wszystkie", "Moje", "Czekam na" (T18). None in the "Tylko ja" mode. */
export function filterChips(household: Household): Option<TaskFilter>[] {
  if (isSolo(household)) return [];
  return [
    { id: "all", label: "Wszystkie" },
    { id: "mine", label: "Moje" },
    { id: "waiting", label: "Czekam na" },
  ];
}

/** "Moje" are only mine, without the tasks for both; "Czekam na": the Asystent's and the other's. */
export function matchesFilter(
  task: Task,
  filter: TaskFilter,
  household: Household,
  me: PersonId,
): boolean {
  if (isSolo(household) || filter === "all") return true;
  if (filter === "mine") return task.who === me;
  return forAssistant(task) || task.who === otherPerson(household, me)?.id;
}

const LAST = "9999-99-99";

/** By day, then time (no time last), then title. Tasks without a day go last. */
export function byDue(a: Task, b: Task): number {
  return (
    (a.due ?? LAST).localeCompare(b.due ?? LAST) ||
    (a.time ?? "99").localeCompare(b.time ?? "99") ||
    a.title.localeCompare(b.title, "pl")
  );
}

export const GROUPS = ["Zaległe", "Dziś", "Jutro", "Później", "Bez terminu"] as const;

/** By day, or by who does it ("Czekam na"). */

export type GroupName = (typeof GROUPS)[number];

export function groupOf(task: Task, today: IsoDate): GroupName {
  if (task.due === null) return "Bez terminu";
  if (task.due < today) return "Zaległe";
  if (task.due === today) return "Dziś";
  return task.due === addDays(today, 1) ? "Jutro" : "Później";
}

export interface TaskGroup {
  name: string;
  tasks: Task[];
}

function dayGroups(open: Task[], today: IsoDate): TaskGroup[] {
  return GROUPS.map((name) => ({
    name,
    tasks: open.filter((task) => groupOf(task, today) === name),
  }));
}

/** "Czekam na": first the Asystent, then the other person. */
function ownerGroups(open: Task[], household: Household, me: PersonId): TaskGroup[] {
  const other = otherPerson(household, me);
  return [
    { name: ASSISTANT_NAME, tasks: open.filter(forAssistant) },
    { name: other?.name ?? "", tasks: open.filter((task) => task.who === other?.id) },
  ];
}

export interface TaskView {
  /** Open tasks of the filter, for "N do zrobienia". */
  open: number;
  /** Groups in their fixed order, empty ones left out. */
  groups: TaskGroup[];
  /** Done tasks of the filter, the latest first. */
  done: Task[];
}

export function taskView(
  tasks: readonly Task[],
  filter: TaskFilter,
  household: Household,
  me: PersonId,
  today: IsoDate,
): TaskView {
  const shown = tasks.filter((task) => matchesFilter(task, filter, household, me));
  const open = shown.filter((task) => !task.done).sort(byDue);
  const groups = (
    filter === "waiting" && !isSolo(household)
      ? ownerGroups(open, household, me)
      : dayGroups(open, today)
  ).filter((group) => group.tasks.length > 0);
  const done = shown
    .filter((task) => task.done)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  return { open: open.length, groups, done };
}

export type When = "today" | "tomorrow" | "other" | "none";

export const WHEN_OPTIONS: Option<When>[] = [
  { id: "today", label: "Dziś" },
  { id: "tomorrow", label: "Jutro" },
  { id: "other", label: "Inny dzień" },
  { id: "none", label: "Bez terminu" },
];

/** What the task form holds. Empty `day` and `time` mean "not chosen". */
export interface TaskDraft {
  title: string;
  who: Assignee;
  when: When;
  day: IsoDate;
  time: ClockTime;
  inCalendar: boolean;
}

/** "Ty", the other person, "Razem", "Asystent". In the "Tylko ja" mode only "Ty" and "Asystent". */
export function whoOptions(household: Household, me: PersonId): Option<Assignee>[] {
  const other = otherPerson(household, me);
  const people: Option<Assignee>[] = other
    ? [
        { id: other.id, label: other.name },
        { id: "both", label: "Razem" },
      ]
    : [];
  return [{ id: me, label: "Ty" }, ...people, { id: ASSISTANT, label: ASSISTANT_NAME }];
}

const pad = (value: number) => String(value).padStart(2, "0");

/** 06:00 to 23:00 every 30 minutes. */
export const TIMES: readonly ClockTime[] = Array.from(
  { length: 35 },
  (_, index) => `${pad(6 + Math.floor(index / 2))}:${pad((index % 2) * 30)}`,
);

/** The times of the "Godzina" list, with a time from the sheet that is not on it. */
export function timeOptions(current: ClockTime): ClockTime[] {
  if (current === "" || TIMES.includes(current)) return [...TIMES];
  return [...TIMES, current].sort();
}

export function newDraft(me: PersonId): TaskDraft {
  return { title: "", who: me, when: "today", day: "", time: "", inCalendar: true };
}

function whenOf(due: IsoDate | null, today: IsoDate): When {
  if (due === null) return "none";
  if (due === today) return "today";
  return due === addDays(today, 1) ? "tomorrow" : "other";
}

export function draftFromTask(task: Task, today: IsoDate): TaskDraft {
  const when = whenOf(task.due, today);
  return {
    title: task.title,
    who: task.who,
    when,
    day: when === "other" ? (task.due ?? "") : "",
    time: task.time ?? "",
    inCalendar: task.time ? task.inCalendar : true,
  };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function draftDue(draft: TaskDraft, today: IsoDate): IsoDate | null {
  if (draft.when === "today") return today;
  if (draft.when === "tomorrow") return addDays(today, 1);
  if (draft.when === "other" && DATE.test(draft.day)) return draft.day;
  return null;
}

/** A title, and a day when "Inny dzień" is chosen. */
export function canSave(draft: TaskDraft): boolean {
  return draft.title.trim() !== "" && (draft.when !== "other" || DATE.test(draft.day));
}

export type TaskFields = Pick<Task, "title" | "who" | "due" | "time" | "inCalendar">;

/** No day: no time and no calendar. No time: no calendar. The Asystent: no time either. */
export function draftFields(draft: TaskDraft, today: IsoDate): TaskFields {
  const due = draftDue(draft, today);
  const timed = due !== null && draft.time !== "" && draft.who !== ASSISTANT;
  const time = timed ? draft.time : null;
  return {
    title: draft.title.trim(),
    who: draft.who,
    due,
    time,
    inCalendar: time !== null && draft.inCalendar,
  };
}

/** A new row. `changedBy` and `changedAt` are only for the screen: the script fills its own. */
export function newTaskValues(
  draft: TaskDraft,
  today: IsoDate,
  me: PersonId,
  now: Date,
): FieldValues {
  return {
    ...draftFields(draft, today),
    done: false,
    changedBy: me,
    changedAt: localDateTime(now),
  };
}

export interface TaskMeta {
  text: string;
  late: boolean;
  /** The Asystent has written a result. */
  ready: boolean;
}

/**
 * The quiet text right of a task: the date when it is not today or tomorrow (the group says
 * that), and the time. Red when the task is late. For the Asystent: "gotowe" or "czeka".
 */
export function taskMeta(task: Task, today: IsoDate): TaskMeta {
  if (task.done) return { text: "", late: false, ready: false };
  if (forAssistant(task)) {
    const ready = isReady(task);
    return { text: ready ? "gotowe" : "czeka", late: false, ready };
  }
  if (task.due === null) return { text: "", late: false, ready: false };
  const near = task.due === today || task.due === addDays(today, 1);
  const parts = [near ? "" : shortDate(task.due), task.time ?? ""].filter((part) => part !== "");
  return { text: parts.join(", "), late: task.due < today, ready: false };
}
