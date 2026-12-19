import { createEvent, createRow, type Stamp } from "./actions.ts";
import { eventOf, shopOf, taskDraftOf } from "./guess-items.ts";
import type { AddType, Guess, GuessContext } from "./guess.ts";
import type { CreateChange } from "./protocol.ts";
import { newShopItem } from "./shop.ts";
import { newTaskValues } from "./tasks.ts";

/**
 * Saving a guess: the same changes the full forms send (TaskForm, ShopForm, EventForm), so the
 * sheet and the calendar get the same data.
 */

export interface NewIds {
  /** A new row id with a prefix, as session.ts rowId(). */
  row: (prefix: string) => string;
  stamp: Stamp;
  now: Date;
}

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
};

/** The change that adds the guess; check problemOf() first. */
export function addChange(item: Guess, context: GuessContext, ids: NewIds): CreateChange {
  return BUILDERS[item.type](item, context, ids);
}
