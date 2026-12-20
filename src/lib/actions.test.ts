import { describe, expect, it } from "vitest";
import { deleteShopItem, deleteTask, restoreShopItem, restoreTask } from "./actions.ts";
import type { ShopItem, Task } from "./types.ts";

const stamp = { id: "z-9", at: "2026-12-19T18:00:00.000Z" };

const task: Task = {
  id: "t-1",
  title: "Zapłacić za prąd",
  who: "p1",
  due: "2026-12-20",
  time: "18:00",
  done: false,
  inCalendar: true,
  changedBy: "p2",
  changedAt: "2026-12-18T10:00:00.000Z",
};

const item: ShopItem = {
  id: "s-1",
  name: "Mleko",
  quantity: "2 l",
  section: "Nabiał",
  bought: true,
  addedBy: "p1",
};

describe("restoreTask", () => {
  it("creates the deleted task again under the same id with every field", () => {
    const change = restoreTask(task, stamp);
    expect(change).toEqual({
      id: "z-9",
      table: "tasks",
      rowId: "t-1",
      action: "create",
      values: {
        title: "Zapłacić za prąd",
        who: "p1",
        due: "2026-12-20",
        time: "18:00",
        done: false,
        inCalendar: true,
        changedBy: "p2",
        changedAt: "2026-12-18T10:00:00.000Z",
      },
      at: stamp.at,
    });
  });

  it("targets the row that the delete removed", () => {
    expect(restoreTask(task, stamp).rowId).toBe(deleteTask(task, stamp).rowId);
  });
});

describe("restoreShopItem", () => {
  it("creates the deleted product again with its amount, department and state", () => {
    const change = restoreShopItem(item, stamp);
    expect(change.table).toBe("shopping");
    expect(change.rowId).toBe("s-1");
    expect(change.values).toEqual({
      name: "Mleko",
      quantity: "2 l",
      section: "Nabiał",
      bought: true,
      addedBy: "p1",
    });
    expect(change.rowId).toBe(deleteShopItem(item, stamp).rowId);
  });
});
