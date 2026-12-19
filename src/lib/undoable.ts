import {
  clearBought,
  deleteShopItem,
  deleteTask,
  restoreShopItem,
  restoreTask,
  toggleBought,
  toggleTask,
} from "./actions.ts";
import { app } from "./app.svelte.ts";
import { newId } from "./protocol.ts";
import { perform, stamp } from "./session.ts";
import type { ShopItem, Task } from "./types.ts";
import { offerUndo } from "./undo.svelte.ts";

/**
 * Ticks and deletes that act at once, without a question, and offer "Cofnij" for a few seconds
 * (T17). The undo reads the row as the screen shows it then, so it never undoes twice.
 */

const taskNow = (id: string) => app.snapshot?.tasks.find((task) => task.id === id);
const itemNow = (id: string) => app.snapshot?.shopping.find((item) => item.id === id);

async function flipTask(task: Task): Promise<void> {
  await perform(toggleTask(task, newId("z"), new Date()));
}

/** Ticks a task or takes the tick back; a new tick can be undone. */
export async function tickTask(task: Task): Promise<void> {
  await flipTask(task);
  if (task.done) return;
  offerUndo(`Zrobione: ${task.title}`, async () => {
    const current = taskNow(task.id);
    if (current?.done) await flipTask(current);
  });
}

/** Ticks a product as bought or puts it back on the list; a new tick can be undone. */
export async function tickItem(item: ShopItem): Promise<void> {
  await perform(toggleBought(item, stamp()));
  if (item.bought) return;
  offerUndo(`Kupione: ${item.name}`, async () => {
    const current = itemNow(item.id);
    if (current?.bought) await perform(toggleBought(current, stamp()));
  });
}

export async function removeTask(task: Task): Promise<void> {
  await perform(deleteTask(task, stamp()));
  offerUndo(`Usunięto: ${task.title}`, () => perform(restoreTask(task, stamp())));
}

export async function removeItem(item: ShopItem): Promise<void> {
  await perform(deleteShopItem(item, stamp()));
  offerUndo(`Usunięto: ${item.name}`, () => perform(restoreShopItem(item, stamp())));
}

/** "Wyczyść kupione" without a question; "Cofnij" puts them all back. */
export async function clearCart(items: readonly ShopItem[]): Promise<void> {
  const bought = items.filter((item) => item.bought);
  await perform(...clearBought(items, stamp));
  offerUndo(`Usunięto kupione: ${bought.length}`, () =>
    perform(...bought.map((item) => restoreShopItem(item, stamp()))),
  );
}
