import { addDays } from "./dates.ts";
import type { Chore, IsoDate, Snapshot } from "./types.ts";

/** Numbers for the screen headers. Pure functions, so they are easy to test. */

export function choreDue(chore: Chore): IsoDate {
  return addDays(chore.lastDone, chore.everyDays);
}

export function tasksDueBy(snapshot: Snapshot, day: IsoDate): number {
  return snapshot.tasks.filter((task) => !task.done && task.due !== null && task.due <= day).length;
}

export function openTasks(snapshot: Snapshot): number {
  return snapshot.tasks.filter((task) => !task.done).length;
}

export function itemsToBuy(snapshot: Snapshot): number {
  return snapshot.shopping.filter((item) => !item.bought).length;
}

export function choresDueBy(snapshot: Snapshot, day: IsoDate): number {
  return snapshot.chores.filter((chore) => choreDue(chore) <= day).length;
}

export function eventsOn(snapshot: Snapshot, day: IsoDate): number {
  return snapshot.events.filter((event) => event.date === day).length;
}
