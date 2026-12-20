import { forAssistant } from "./assistant.ts";
import { dayLabel, daysBetween } from "./dates.ts";
import { isSolo } from "./people.ts";
import { taskList } from "./summary.ts";
import type { Assignee, IsoDate, Snapshot, Task } from "./types.ts";

/** What the screen "Dziś" shows under the statuses: one list for today. */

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

/** Open tasks due today or earlier, of both people, by date and time. The Asystent's have a tile. */
export function tasksForToday(snapshot: Snapshot, day: IsoDate): Task[] {
  return taskList(snapshot).filter(
    (task) => !task.done && task.due !== null && task.due <= day && !forAssistant(task),
  );
}

/** The colour of a row: mine, the other person's, both of us, or nobody's. Alone: all mine. */
export type Whose = "mine" | "other" | "both" | "plain";

export interface TodayRow {
  task: Task;
  id: string;
  title: string;
  note: string;
  late: boolean;
  whose: Whose;
}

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
    task,
    id: task.id,
    title: task.title,
    note,
    late,
    whose: whoseOf(snapshot, task.who),
  };
}

/** "Do zrobienia": the tasks of today and late ones. */
export function todayRows(snapshot: Snapshot, day: IsoDate): TodayRow[] {
  return tasksForToday(snapshot, day).map((task) => taskRow(snapshot, task, day));
}
