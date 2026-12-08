import { taskList } from "./summary.ts";
import { plural } from "./text.ts";
import type { IsoDate, Snapshot, Task } from "./types.ts";

/** What the screen "Dziś" shows besides the status and the day plan. */

const EVENING_HOUR = 18;
const SHOP_NAMES = 4;

export function greeting(now: Date): string {
  return now.getHours() < EVENING_HOUR ? "Dzień dobry" : "Dobry wieczór";
}

/** "14:20" */
export function clock(now: Date): string {
  const hours = String(now.getHours()).padStart(2, "0");
  return `${hours}:${String(now.getMinutes()).padStart(2, "0")}`;
}

/** Open tasks due today or earlier, of both people, by date and time. */
export function tasksForToday(snapshot: Snapshot, day: IsoDate): Task[] {
  return taskList(snapshot).filter((task) => !task.done && task.due !== null && task.due <= day);
}

export interface ShopCard {
  title: string;
  line: string;
}

export function shopCard(snapshot: Snapshot): ShopCard {
  const left = snapshot.shopping.filter((item) => !item.bought);
  if (left.length === 0) {
    return { title: "Lista zakupów jest pusta", line: "Dodaj produkt w zakładce Zakupy" };
  }
  const names = left.slice(0, SHOP_NAMES).map((item) => item.name);
  const more = left.length > SHOP_NAMES ? " i więcej" : "";
  return {
    title: `${plural(left.length, "rzecz", "rzeczy", "rzeczy")} do kupienia`,
    line: `${names.join(", ")}${more}`,
  };
}
