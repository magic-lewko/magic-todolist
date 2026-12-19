import type { IsoDate, Snapshot, Task } from "./types.ts";

/** Numbers for the screen headers. Pure functions, so they are easy to test. */

export function tasksDueBy(snapshot: Snapshot, day: IsoDate): number {
  return snapshot.tasks.filter((task) => !task.done && task.due !== null && task.due <= day).length;
}

export function openTasks(snapshot: Snapshot): number {
  return snapshot.tasks.filter((task) => !task.done).length;
}

export function itemsToBuy(snapshot: Snapshot): number {
  return snapshot.shopping.filter((item) => !item.bought).length;
}

export function eventsOn(snapshot: Snapshot, day: IsoDate): number {
  return snapshot.events.filter((event) => event.date === day).length;
}

const LAST = "9999-99-99";

/** Open tasks by date, time and title; done tasks after them, the latest first. */
export function taskList(snapshot: Snapshot): Task[] {
  const open = snapshot.tasks
    .filter((task) => !task.done)
    .sort(
      (a, b) =>
        (a.due ?? LAST).localeCompare(b.due ?? LAST) ||
        (a.time ?? "99").localeCompare(b.time ?? "99") ||
        a.title.localeCompare(b.title, "pl"),
    );
  const done = snapshot.tasks
    .filter((task) => task.done)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
  return [...open, ...done];
}
