import type {
  CellValue,
  CreateChange,
  DeleteChange,
  FieldValues,
  SheetTable,
  UpdateChange,
} from "./protocol.ts";
import { otherPerson } from "./people.ts";
import { formatBudget } from "./budget.ts";
import type {
  BudgetLimit,
  CalendarEvent,
  Chore,
  Expense,
  IsoDate,
  Mode,
  PersonId,
  ShopItem,
  Snapshot,
  Task,
} from "./types.ts";

/**
 * The changes the screens send. Pure builders: the caller gives the change id and the time
 * (`Stamp`), so tests can fix both. session.ts gives them a fresh id and the clock.
 */

export interface Stamp {
  id: string;
  at: string;
}

export type Stamper = () => Stamp;

export function createRow(
  table: SheetTable | "events",
  rowId: string,
  values: FieldValues,
  stamp: Stamp,
): CreateChange {
  return { id: stamp.id, table, rowId, action: "create", values, at: stamp.at };
}

/** Only the fields that really change, each with the value it had on the phone. Null: nothing changes. */
export function updateRow<T extends { id: string }>(
  table: SheetTable,
  row: T,
  values: Partial<Omit<T, "id">>,
  stamp: Stamp,
): UpdateChange | null {
  const changed: FieldValues = {};
  const from: FieldValues = {};
  for (const [key, value] of Object.entries(values)) {
    const before = (row as Record<string, unknown>)[key] as CellValue | undefined;
    if (value === undefined || value === before) continue;
    changed[key] = value as CellValue;
    from[key] = before ?? null;
  }
  if (Object.keys(changed).length === 0) return null;
  return {
    id: stamp.id,
    table,
    rowId: row.id,
    action: "update",
    values: changed,
    from,
    at: stamp.at,
  };
}

export function deleteRow(
  table: SheetTable,
  rowId: string,
  stamp: Stamp,
  from?: FieldValues,
): DeleteChange {
  const change: DeleteChange = { id: stamp.id, table, rowId, action: "delete", at: stamp.at };
  return from ? { ...change, from } : change;
}

/** Deletes a task unless the other person changed what this phone showed in the meantime. */
export function deleteTask(task: Task, stamp: Stamp): DeleteChange {
  const { title, who, due, time, inCalendar } = task;
  return deleteRow("tasks", task.id, stamp, { title, who, due, time, inCalendar });
}

/** Deletes a product unless the other person changed its name, amount or department meanwhile. */
export function deleteShopItem(item: ShopItem, stamp: Stamp): DeleteChange {
  const { name, quantity, section } = item;
  return deleteRow("shopping", item.id, stamp, { name, quantity, section });
}

/** Deletes an expense unless the other person changed its amount, category or date meanwhile. */
export function deleteExpense(expense: Expense, stamp: Stamp): DeleteChange {
  const { amount, category, date } = expense;
  return deleteRow("expenses", expense.id, stamp, { amount, category, date });
}

export function toggleTask(task: Task, id: string, now: Date): UpdateChange {
  return {
    id,
    table: "tasks",
    rowId: task.id,
    action: "update",
    values: { done: !task.done },
    from: { done: task.done },
    at: now.toISOString(),
  };
}

export function toggleBought(item: ShopItem, stamp: Stamp): UpdateChange {
  return updateRow("shopping", item, { bought: !item.bought }, stamp) as UpdateChange;
}

/** Deletes the bought items, but not one the other person has put back on the list meanwhile. */
export function clearBought(items: readonly ShopItem[], stamp: Stamper): DeleteChange[] {
  return items
    .filter((item) => item.bought)
    .map((item) => deleteRow("shopping", item.id, stamp(), { bought: true }));
}

/** "Zrobione": done today by me; the turn goes to the other person (to me again when alone). */
export function choreDone(
  chore: Chore,
  snapshot: Snapshot,
  day: IsoDate,
  stamp: Stamp,
): UpdateChange | null {
  const next = otherPerson(snapshot.household, snapshot.me)?.id ?? snapshot.me;
  return updateRow("chores", chore, { lastDone: day, lastBy: snapshot.me, nextTurn: next }, stamp);
}

export function setStatus(
  person: PersonId,
  label: string,
  until: string,
  stamp: Stamp,
): UpdateChange {
  const values = { label, until };
  return {
    id: stamp.id,
    table: "status",
    rowId: person,
    action: "update",
    values,
    from: {},
    at: stamp.at,
  };
}

export function clearStatus(person: PersonId, stamp: Stamp): UpdateChange {
  return setStatus(person, "", "", stamp);
}

export function setMode(mode: Mode, stamp: Stamp): UpdateChange {
  return {
    id: stamp.id,
    table: "settings",
    rowId: "mode",
    action: "update",
    values: { mode },
    from: {},
    at: stamp.at,
  };
}

export function setBudget(limits: readonly BudgetLimit[], stamp: Stamp): UpdateChange {
  return {
    id: stamp.id,
    table: "settings",
    rowId: "budget",
    action: "update",
    values: { budget: formatBudget(limits) },
    from: {},
    at: stamp.at,
  };
}

export type NewEvent = Omit<CalendarEvent, "id">;

export function createEvent(rowId: string, event: NewEvent, stamp: Stamp): CreateChange {
  return createRow("events", rowId, { ...event }, stamp);
}
