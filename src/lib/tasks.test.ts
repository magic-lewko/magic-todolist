import { describe, expect, it } from "vitest";
import { updateRow } from "./actions.ts";
import { demoSnapshot } from "./demo-data.ts";
import {
  canSave,
  draftFields,
  draftFromTask,
  filterChips,
  newDraft,
  newTaskValues,
  taskMeta,
  taskView,
  TIMES,
  timeOptions,
  whoOptions,
  type TaskDraft,
  type TaskFilter,
} from "./tasks.ts";
import type { Household, Task } from "./types.ts";

const DAY = "2026-12-08";
const demo = demoSnapshot(DAY);
const duo = demo.household;
const solo: Household = { ...duo, mode: "solo" };

function view(filter: TaskFilter, household: Household = duo) {
  return taskView(demo.tasks, filter, household, "p1", DAY);
}

const groupsOf = (filter: TaskFilter) =>
  view(filter).groups.map((group) => [group.name, group.tasks.map((task) => task.id)]);

const task = (extra: Partial<Task>): Task => ({
  id: "t-1",
  title: "Naprawić kran",
  who: "p1",
  due: null,
  time: null,
  done: false,
  inCalendar: false,
  changedBy: "p1",
  changedAt: `${DAY} 08:00`,
  ...extra,
});

describe("task list", () => {
  it("has the chips Wszystkie, Moje and Czekam na, none when alone", () => {
    expect(filterChips(duo).map((chip) => chip.label)).toEqual(["Wszystkie", "Moje", "Czekam na"]);
    expect(filterChips(solo)).toEqual([]);
  });

  it("groups open tasks by day in a fixed order and sorts them by day and time", () => {
    expect(groupsOf("all")).toEqual([
      ["Zaległe", ["t-101"]],
      ["Dziś", ["t-103", "t-102"]],
      ["Jutro", ["t-104"]],
      ["Później", ["t-105", "t-106", "t-107", "t-108"]],
      ["Bez terminu", ["t-112", "t-113", "t-110", "t-111"]],
    ]);
    expect(view("all").open).toBe(12);
    expect(view("all").done.map((item) => item.id)).toEqual(["t-109"]);
  });

  it("puts a task with a time before one without on the same day", () => {
    const tasks = [task({ id: "a", due: DAY }), task({ id: "b", due: DAY, time: "18:00" })];
    const result = taskView(tasks, "all", duo, "p1", DAY);
    expect(result.groups[0].tasks.map((item) => item.id)).toEqual(["b", "a"]);
  });

  it("filters: Moje without Razem and the Asystent; empty groups are left out", () => {
    expect(groupsOf("mine")).toEqual([
      ["Zaległe", ["t-101"]],
      ["Dziś", ["t-102"]],
      ["Jutro", ["t-104"]],
      ["Później", ["t-105"]],
    ]);
    expect(view("mine").done).toEqual([]);
  });

  it("Czekam na: the Asystent first, then the other person, each by day", () => {
    expect(groupsOf("waiting")).toEqual([
      ["Asystent", ["t-112", "t-113", "t-111"]],
      ["Kuba", ["t-103", "t-108"]],
    ]);
    expect(view("waiting").done.map((item) => item.id)).toEqual(["t-109"]);
    const mine = [task({ id: "a" }), task({ id: "b", who: "both" })];
    expect(taskView(mine, "waiting", duo, "p1", DAY).groups).toEqual([]);
  });

  it("shows every task when alone, whatever the filter", () => {
    expect(view("mine", solo).open).toBe(12);
    expect(view("waiting", solo).open).toBe(12);
    expect(view("waiting", solo).groups.map((group) => group.name)).toEqual([
      "Zaległe",
      "Dziś",
      "Jutro",
      "Później",
      "Bez terminu",
    ]);
  });

  it("lists the latest done task first", () => {
    const tasks = [
      task({ id: "old", done: true, changedAt: `${DAY} 07:00` }),
      task({ id: "new", done: true, changedAt: `${DAY} 09:30` }),
    ];
    expect(taskView(tasks, "all", duo, "p1", DAY).done.map((item) => item.id)).toEqual([
      "new",
      "old",
    ]);
  });
});

describe("task form", () => {
  const draft = (extra: Partial<TaskDraft>): TaskDraft => ({ ...newDraft("p1"), ...extra });

  it("starts with me, today, no time and the calendar box on", () => {
    expect(newDraft("p1")).toEqual({
      title: "",
      who: "p1",
      when: "today",
      day: "",
      time: "",
      inCalendar: true,
    });
  });

  it("offers Ty, the other person, Razem and Asystent; alone only Ty and Asystent", () => {
    expect(whoOptions(duo, "p1")).toEqual([
      { id: "p1", label: "Ty" },
      { id: "p2", label: "Kuba" },
      { id: "both", label: "Razem" },
      { id: "asst", label: "Asystent" },
    ]);
    expect(whoOptions(solo, "p1")).toEqual([
      { id: "p1", label: "Ty" },
      { id: "asst", label: "Asystent" },
    ]);
  });

  it("gives a task of the Asystent no time and no calendar event", () => {
    const fields = draftFields(draft({ title: "Hydraulik", who: "asst", time: "09:00" }), DAY);
    expect(fields).toMatchObject({ who: "asst", due: DAY, time: null, inCalendar: false });
  });

  it("has times from 06:00 to 23:00 every 30 minutes and keeps an odd time from the sheet", () => {
    expect(TIMES).toHaveLength(35);
    expect(TIMES[0]).toBe("06:00");
    expect(TIMES[1]).toBe("06:30");
    expect(TIMES.at(-1)).toBe("23:00");
    expect(timeOptions("18:00")).toEqual(TIMES);
    const odd = timeOptions("05:15");
    expect(odd[0]).toBe("05:15");
    expect(odd).toHaveLength(36);
  });

  it("needs a title, and a day when Inny dzień is chosen", () => {
    expect(canSave(draft({ title: "   " }))).toBe(false);
    expect(canSave(draft({ title: "Kran" }))).toBe(true);
    expect(canSave(draft({ title: "Kran", when: "other" }))).toBe(false);
    expect(canSave(draft({ title: "Kran", when: "other", day: "2026-12-20" }))).toBe(true);
  });

  it("makes the values of a new row", () => {
    const values = newTaskValues(
      draft({ title: "  Odebrać garnitur ", who: "both", when: "tomorrow", time: "18:00" }),
      DAY,
      "p1",
      new Date(2026, 11, 8, 9, 5),
    );
    expect(values).toEqual({
      title: "Odebrać garnitur",
      who: "both",
      due: "2026-12-09",
      time: "18:00",
      inCalendar: true,
      done: false,
      changedBy: "p1",
      changedAt: "2026-12-08 09:05",
    });
  });

  it("drops the time and the calendar without a day, and the calendar without a time", () => {
    const noDay = draftFields(draft({ title: "A", when: "none", time: "18:00" }), DAY);
    expect(noDay).toMatchObject({ due: null, time: null, inCalendar: false });
    const noTime = draftFields(draft({ title: "A", when: "today" }), DAY);
    expect(noTime).toMatchObject({ due: DAY, time: null, inCalendar: false });
    const other = draftFields(draft({ title: "A", when: "other", day: "2026-12-24" }), DAY);
    expect(other.due).toBe("2026-12-24");
  });

  it("fills the form from a task", () => {
    expect(draftFromTask(task({ due: DAY }), DAY).when).toBe("today");
    expect(draftFromTask(task({ due: "2026-12-09" }), DAY).when).toBe("tomorrow");
    expect(draftFromTask(task({ due: null }), DAY).when).toBe("none");
    const late = draftFromTask(task({ due: "2026-12-06", time: "09:00" }), DAY);
    expect(late).toMatchObject({ when: "other", day: "2026-12-06", time: "09:00" });
    expect(draftFromTask(task({ due: DAY, time: "09:00" }), DAY).inCalendar).toBe(false);
    expect(draftFromTask(task({ due: DAY }), DAY).inCalendar).toBe(true);
  });

  it("sends only what changed; removing the day clears the time and the calendar", () => {
    const row = task({ due: "2026-12-10", time: "09:00", inCalendar: true });
    const stamp = { id: "z-1", at: "2026-12-08T10:00:00.000Z" };
    const same = draftFields(draftFromTask(row, DAY), DAY);
    expect(updateRow("tasks", row, same, stamp)).toBeNull();

    const renamed = { ...draftFromTask(row, DAY), title: "Naprawić kran w kuchni" };
    expect(updateRow("tasks", row, draftFields(renamed, DAY), stamp)?.values).toEqual({
      title: "Naprawić kran w kuchni",
    });

    const noDay = { ...draftFromTask(row, DAY), when: "none" as const };
    const change = updateRow("tasks", row, draftFields(noDay, DAY), stamp);
    expect(change?.values).toEqual({ due: null, time: null, inCalendar: false });
    expect(change?.from).toEqual({ due: "2026-12-10", time: "09:00", inCalendar: true });
  });

  it("shows the date only beyond tomorrow, the time, and red when late", () => {
    const meta = (extra: Partial<Task>) => taskMeta(task(extra), DAY);
    const quiet = { late: false, ready: false };
    expect(meta({ due: DAY, time: null })).toEqual({ text: "", ...quiet });
    expect(meta({ due: DAY, time: "09:00" })).toEqual({ text: "09:00", ...quiet });
    expect(meta({ due: "2026-12-09", time: null })).toEqual({ text: "", ...quiet });
    expect(meta({ due: "2026-12-21", time: "09:00" })).toEqual({ text: "21 gru, 09:00", ...quiet });
    expect(meta({ due: "2026-12-07", time: null })).toEqual({
      ...quiet,
      text: "7 gru",
      late: true,
    });
    expect(meta({ due: null, time: null })).toEqual({ text: "", ...quiet });
    expect(meta({ due: "2026-12-07", done: true })).toEqual({ text: "", ...quiet });
  });

  it("says czeka or gotowe for the Asystent, never late", () => {
    const meta = (extra: Partial<Task>) => taskMeta(task({ who: "asst", ...extra }), DAY);
    expect(meta({ due: "2026-12-01" })).toEqual({ text: "czeka", late: false, ready: false });
    expect(meta({ result: "Hydro-Serwis" })).toEqual({ text: "gotowe", late: false, ready: true });
    expect(meta({ message: "Dzień dobry" }).ready).toBe(true);
    expect(meta({ result: "x", done: true }).text).toBe("");
  });
});
