import { describe, expect, it } from "vitest";
import { editSaver, taskEditFields } from "./autosave.ts";
import { draftFields, draftFromTask } from "./tasks.ts";
import type { ShopItem, Task } from "./types.ts";

const DAY = "2026-12-08";
const stamp = (id: string) => ({ id, at: "2026-12-08T10:00:00.000Z" });

const opened: Task = {
  id: "t-1",
  title: "Wymienić żarówkę",
  who: "p1",
  due: "2026-12-09",
  time: "18:00",
  done: false,
  inCalendar: true,
  changedBy: "p1",
  changedAt: "2026-12-07T10:00:00.000Z",
};

describe("editSaver", () => {
  it("sends only the fields changed since the sheet opened, with the values seen then", () => {
    const saver = editSaver("tasks", opened);
    const draft = { ...draftFromTask(opened, DAY), title: "Wymienić żarówkę w kuchni" };
    const change = saver.save(draftFields(draft, DAY), stamp("z-1"));
    expect(change?.values).toEqual({ title: "Wymienić żarówkę w kuchni" });
    expect(change?.from).toEqual({ title: "Wymienić żarówkę" });
  });

  it("keeps the other phone's new day when the person only looked or changed something else", () => {
    const saver = editSaver("tasks", opened);
    const untouched = draftFields(draftFromTask(opened, DAY), DAY);
    expect(saver.save(untouched, stamp("z-1"))).toBeNull();
    expect(saver.save({ ...untouched, who: "both" }, stamp("z-2"))?.values).toEqual({
      who: "both",
    });
  });

  it("sends nothing the second time: closing after the app went to the background", () => {
    const saver = editSaver("tasks", opened);
    const values = { ...draftFields(draftFromTask(opened, DAY), DAY), time: "19:00" };
    expect(saver.save(values, stamp("z-1"))?.values).toEqual({ time: "19:00" });
    expect(saver.save(values, stamp("z-2"))).toBeNull();
    expect(saver.save({ ...values, time: "20:00" }, stamp("z-3"))?.from).toEqual({
      time: "19:00",
    });
  });

  it("works the same for a product", () => {
    const item: ShopItem = {
      id: "s-1",
      name: "Mleko",
      quantity: "",
      section: "Nabiał",
      bought: false,
      addedBy: "p2",
    };
    const saver = editSaver("shopping", item);
    const change = saver.save({ name: "Mleko", quantity: "2 l", section: "Nabiał" }, stamp("z-1"));
    expect(change).toMatchObject({ table: "shopping", rowId: "s-1", values: { quantity: "2 l" } });
  });
});

describe("taskEditFields", () => {
  const draft = draftFromTask(opened, DAY);

  it("saves nothing with an empty title", () => {
    expect(taskEditFields({ ...draft, title: "   " }, opened, DAY)).toBeNull();
  });

  it("keeps the old day, time and calendar when Inny dzień has no day", () => {
    const noDay = { ...draft, title: "Nowa nazwa", when: "other" as const, day: "" };
    expect(taskEditFields(noDay, opened, DAY)).toEqual({
      title: "Nowa nazwa",
      who: "p1",
      due: "2026-12-09",
      time: "18:00",
      inCalendar: true,
    });
  });

  it("takes the draft as it is when it can be saved", () => {
    const later = { ...draft, when: "other" as const, day: "2026-12-20" };
    expect(taskEditFields(later, opened, DAY)).toEqual(draftFields(later, DAY));
  });
});
