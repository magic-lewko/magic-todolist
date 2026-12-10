import { formatAmount, monthOf, monthSummary } from "./budget.ts";
import { choresForToday, dueDay, everyLabel } from "./chores.ts";
import { dayLabel, daysBetween } from "./dates.ts";
import { isSolo } from "./people.ts";
import { itemsToBuy, taskList } from "./summary.ts";
import type { TabId } from "./tabs.ts";
import { plural } from "./text.ts";
import type { Assignee, Chore, IsoDate, Snapshot, Task } from "./types.ts";

/** What the screen "Dziś" shows under the sentences: one list for today and one quiet line. */

const NBSP = String.fromCharCode(160);
const WEEK = 7;
const SINCE_WEEKDAY = [
  "niedzieli",
  "poniedziałku",
  "wtorku",
  "środy",
  "czwartku",
  "piątku",
  "soboty",
];

/** Open tasks due today or earlier, of both people, by date and time. */
export function tasksForToday(snapshot: Snapshot, day: IsoDate): Task[] {
  return taskList(snapshot).filter((task) => !task.done && task.due !== null && task.due <= day);
}

/** The colour of a row: mine, the other person's, both of us, or nobody's. Alone: all mine. */
export type Whose = "mine" | "other" | "both" | "plain";

interface RowBase {
  id: string;
  title: string;
  note: string;
  late: boolean;
  whose: Whose;
}

export type TodayRow =
  (RowBase & { kind: "task"; task: Task }) | (RowBase & { kind: "chore"; chore: Chore });

function whoseOf(snapshot: Snapshot, who: Assignee | null): Whose {
  const known = who === "both" || snapshot.household.people.some((person) => person.id === who);
  if (who === null || !known) return "plain";
  if (isSolo(snapshot.household) || who === snapshot.me) return "mine";
  return who === "both" ? "both" : "other";
}

/** "wczoraj", "wtorku" within a week, else "3 grudnia": the end of "po terminie od ...". */
function sinceDay(date: IsoDate, day: IsoDate): string {
  const days = daysBetween(date, day);
  if (days === 1) return "wczoraj";
  if (days < WEEK) return SINCE_WEEKDAY[new Date(`${date}T12:00`).getDay()];
  return dayLabel(date, day);
}

function taskRow(snapshot: Snapshot, task: Task, day: IsoDate): TodayRow {
  const late = task.due !== null && task.due < day;
  let note = task.time === null ? "" : `o${NBSP}${task.time}`;
  if (task.due !== null && late) note = `po terminie od ${sinceDay(task.due, day)}`;
  return {
    kind: "task",
    task,
    id: task.id,
    title: task.title,
    note,
    late,
    whose: whoseOf(snapshot, task.who),
  };
}

function choreRow(snapshot: Snapshot, chore: Chore, day: IsoDate): TodayRow {
  const every = everyLabel(chore.everyDays);
  const overdue = daysBetween(dueDay(chore, day), day);
  const late = overdue > 0;
  const note = late ? `${every}, ${plural(overdue, "dzień", "dni", "dni")} po terminie` : every;
  return {
    kind: "chore",
    chore,
    id: chore.id,
    title: chore.name,
    note,
    late,
    whose: whoseOf(snapshot, chore.nextTurn),
  };
}

/** "Do zrobienia dziś": the tasks of today and late ones, then the chores due today or late. */
export function todayRows(snapshot: Snapshot, day: IsoDate): TodayRow[] {
  return [
    ...tasksForToday(snapshot, day).map((task) => taskRow(snapshot, task, day)),
    ...choresForToday(snapshot, day).map((chore) => choreRow(snapshot, chore, day)),
  ];
}

/** A piece of the quiet line; with a tab it is a link to that screen. */
export interface TextPart {
  text: string;
  tab: TabId | null;
}

const plain = (text: string): TextPart => ({ text, tab: null });

function shopParts(snapshot: Snapshot): TextPart[] {
  const left = itemsToBuy(snapshot);
  if (left === 0) return [plain("Lista zakupów jest pusta.")];
  const things = plural(left, "rzecz", "rzeczy", "rzeczy");
  return [plain("Na liście zakupów "), { text: things, tab: "zakupy" }, plain(".")];
}

function budgetParts(spent: number, limit: number): TextPart[] {
  const over = spent > limit;
  const lead = over ? " Budżet przekroczony o " : " W budżecie zostało ";
  const amount = formatAmount(over ? spent - limit : limit - spent);
  return [plain(lead), { text: amount, tab: "budzet" }, plain(".")];
}

/** "Na liście zakupów 7 rzeczy. W budżecie zostało 4 321 zł." Without limits: no budget part. */
export function shopAndBudget(snapshot: Snapshot, day: IsoDate): TextPart[] {
  const month = monthSummary(snapshot.expenses, snapshot.household.budget, monthOf(day));
  const budget = month.limit > 0 ? budgetParts(month.spent, month.limit) : [];
  return [...shopParts(snapshot), ...budget];
}
