import { updateRow, type Stamp } from "./actions.ts";
import type { UpdateChange } from "./protocol.ts";
import { canSave, draftFields, type TaskDraft, type TaskFields } from "./tasks.ts";
import type { IsoDate, ShopItem, Task } from "./types.ts";

/**
 * Edits save themselves (T17), maybe more than once: when the app goes to the background and
 * when the sheet closes. Each save compares with the row as the sheet opened it, so only the
 * fields the person changed go out, each with the value they saw. A change the other phone made
 * meanwhile stays; a clash on the same field meets the sheet's conflict rule (T2). After a save
 * the base moves on, so saving the same draft again sends nothing.
 */
export interface EditSaver<T> {
  save(values: Partial<Omit<T, "id">>, stamp: Stamp): UpdateChange | null;
}

export function editSaver(table: "tasks", opened: Task): EditSaver<Task>;
export function editSaver(table: "shopping", opened: ShopItem): EditSaver<ShopItem>;
export function editSaver<T extends Task | ShopItem>(
  table: "tasks" | "shopping",
  opened: T,
): EditSaver<T> {
  let base = opened;
  return {
    save(values, stamp) {
      const change = updateRow(table, base, values, stamp);
      if (change) base = { ...base, ...change.values } as T;
      return change;
    },
  };
}

/**
 * The fields an edited task saves. An empty title saves nothing. "Inny dzień" without a day keeps
 * the old day, time and calendar, so the other changes are not lost.
 */
export function taskEditFields(draft: TaskDraft, opened: Task, today: IsoDate): TaskFields | null {
  if (draft.title.trim() === "") return null;
  const fields = draftFields(draft, today);
  if (canSave(draft)) return fields;
  const { due, time, inCalendar } = opened;
  return { ...fields, due, time, inCalendar };
}
