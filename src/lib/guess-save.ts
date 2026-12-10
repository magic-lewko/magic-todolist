import { createEvent, createRow, type Stamp } from "./actions.ts";
import { newExpense } from "./budget.ts";
import { choreOf, eventOf, expenseOf, shopOf, taskDraftOf } from "./guess-items.ts";
import type { AddType, Guess, GuessContext } from "./guess.ts";
import type { CreateChange } from "./protocol.ts";
import { newShopItem } from "./shop.ts";
import type { TabId } from "./tabs.ts";
import { newTaskValues } from "./tasks.ts";

/**
 * Saving a guess: the same changes the full forms send (TaskForm, ShopForm, EventForm,
 * ExpenseForm, ChoreForm), so the sheet and the calendar get the same data.
 */

export interface NewIds {
  /** A new row id with a prefix, as session.ts rowId(). */
  row: (prefix: string) => string;
  stamp: Stamp;
  now: Date;
}

/** The screen that lists what was added. */
export const SCREEN_OF: Record<AddType, TabId> = {
  task: "zadania",
  shop: "zakupy",
  event: "kalendarz",
  expense: "budzet",
  chore: "obowiazki",
};

type Builder = (item: Guess, context: GuessContext, ids: NewIds) => CreateChange;

const BUILDERS: Record<AddType, Builder> = {
  task: (item, context, ids) => {
    const { today, me } = context;
    const values = newTaskValues(taskDraftOf(item, context), today, me, ids.now);
    return createRow("tasks", ids.row("t"), values, ids.stamp);
  },
  shop: (item, { household, me }, ids) => {
    const { name, section } = shopOf(item, household.sections);
    return createRow("shopping", ids.row("s"), newShopItem(name, "", section, me), ids.stamp);
  },
  event: (item, context, ids) => createEvent(ids.row("e"), eventOf(item, context), ids.stamp),
  expense: (item, context, ids) => {
    const values = newExpense(expenseOf(item, context), context.me);
    return createRow("expenses", ids.row("w"), values, ids.stamp);
  },
  chore: (item, { me }, ids) => {
    const values = { ...choreOf(item, me), lastDone: null, lastBy: null };
    return createRow("chores", ids.row("c"), values, ids.stamp);
  },
};

/** The change that adds the guess; check problemOf() first. */
export function addChange(item: Guess, context: GuessContext, ids: NewIds): CreateChange {
  return BUILDERS[item.type](item, context, ids);
}
