import { describe, expect, it, vi } from "vitest";
import { createRow, deleteRow, toggleTask, updateRow } from "../src/lib/actions.ts";
import type { Task } from "../src/lib/types.ts";
import { TAB } from "./schema.ts";
import { apply, cell, household, load, rows, stamp, type Household } from "./test-calls.ts";

const kran: Omit<Task, "id"> = {
  title: "Naprawić kran",
  who: "p1",
  due: "2026-12-09",
  time: "17:00",
  done: false,
  inCalendar: true,
  changedBy: "p1",
  changedAt: "",
};

const eventId = (services: Household, id = "t-1") =>
  String(cell(services, TAB.tasks, id, "wydarzenie") ?? "");

function withTask(values: Partial<Task> = {}) {
  const services = household();
  apply(services, [createRow("tasks", "t-1", { ...kran, ...values }, stamp())]);
  return services;
}

const taskNow = (services: Household) => load(services).tasks[0];

function change(services: Household, values: Partial<Task>, minutes = 1) {
  const update = updateRow("tasks", taskNow(services), values, stamp(minutes));
  if (!update) throw new Error("nothing changes");
  return apply(services, [update]);
}

describe("the event of a task with a time", () => {
  it("is a one-hour event in the person's colour, its id kept in the row", () => {
    const services = withTask();
    const [event] = services.calendar.all();
    expect(event).toMatchObject({
      title: "Naprawić kran",
      allDay: false,
      start: { date: "2026-12-09", time: "17:00" },
      end: { date: "2026-12-09", time: "18:00" },
      color: "7",
      tags: { mtl_who: "p1", mtl_task: "t-1" },
    });
    expect(eventId(services)).toBe(event.id);
  });

  it("follows the task: new day and time, new title, another person", () => {
    const services = withTask();
    const id = eventId(services);
    change(services, { due: "2026-12-10", time: "23:30" });
    change(services, { title: "Kran w łazience" }, 2);
    change(services, { who: "both" }, 3);
    const events = services.calendar.all();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      id,
      title: "Kran w łazience",
      start: { date: "2026-12-10", time: "23:30" },
      end: { date: "2026-12-10", time: "23:59" },
      color: "5",
      tags: { mtl_who: "both", mtl_task: "t-1" },
    });
    change(services, { who: "p2" }, 4);
    expect(services.calendar.all()[0]).toMatchObject({ color: "3", tags: { mtl_who: "p2" } });
  });

  it("goes when the box is unticked or the time is cleared, and comes back", () => {
    const services = withTask();
    change(services, { inCalendar: false });
    expect(services.calendar.all()).toEqual([]);
    expect(eventId(services)).toBe("");
    change(services, { inCalendar: true }, 2);
    expect(services.calendar.all()).toHaveLength(1);
    change(services, { time: null }, 3);
    expect(services.calendar.all()).toEqual([]);
  });

  it("goes with the deleted task", () => {
    const services = withTask();
    apply(services, [deleteRow("tasks", "t-1", stamp(1))]);
    expect(services.calendar.all()).toEqual([]);
  });

  it("is not touched when the task is ticked done", () => {
    const services = withTask();
    const tick = toggleTask(taskNow(services), "tick", new Date());
    const calls = ["get", "update", "remove", "create"] as const;
    const spies = calls.map((name) => vi.spyOn(services.calendar, name));
    const list = vi.spyOn(services.calendar, "list");
    apply(services, [tick]);
    expect(spies.map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0, 0]);
    expect(list).toHaveBeenCalledOnce();
    expect(services.calendar.all()).toHaveLength(1);
  });

  it("is not made for a task without a time or without the box", () => {
    const services = household();
    apply(services, [
      createRow("tasks", "t-1", { ...kran, time: null }, stamp()),
      createRow("tasks", "t-2", { ...kran, inCalendar: false }, stamp()),
    ]);
    expect(services.calendar.all()).toEqual([]);
  });
});

describe("when the calendar fails", () => {
  it("saves the task anyway and makes the event at a later save", () => {
    const services = household();
    services.calendar.failing = true;
    services.log = vi.fn();
    const result = apply(services, [createRow("tasks", "t-1", kran, stamp())]);
    expect(result.applied).toHaveLength(1);
    expect(rows(services, TAB.tasks)).toHaveLength(1);
    expect(eventId(services)).toBe("");
    expect(services.log).toHaveBeenCalledTimes(2);

    services.calendar.failing = false;
    apply(services, [createRow("shopping", "s-1", { name: "Mleko", bought: false }, stamp(1))]);
    expect(services.calendar.all()).toHaveLength(1);
    expect(eventId(services)).toBe(services.calendar.all()[0].id);
  });

  it("deletes the event of a task deleted while it failed at a later save", () => {
    const services = withTask();
    services.calendar.failing = true;
    services.log = vi.fn();
    expect(apply(services, [deleteRow("tasks", "t-1", stamp(1))]).applied).toHaveLength(1);
    expect(rows(services, TAB.tasks)).toEqual([]);
    expect(services.calendar.all()).toHaveLength(1);
    const kept = rows(services, TAB.settings).find((row) => row[0] === "wydarzenia_do_usuniecia");
    expect(kept?.[1]).toBe(services.calendar.all()[0].id);

    services.calendar.failing = false;
    apply(services, [createRow("shopping", "s-1", { name: "Mleko", bought: false }, stamp(2))]);
    expect(services.calendar.all()).toEqual([]);
    const waiting = () =>
      rows(services, TAB.settings).find((row) => row[0] === "wydarzenia_do_usuniecia");
    expect(waiting()?.[1]).toBe("");
  });

  it("takes the event away at a later save when the box was unticked while it failed", () => {
    const services = withTask();
    services.calendar.failing = true;
    services.log = vi.fn();
    change(services, { inCalendar: false });
    expect(services.calendar.all()).toHaveLength(1);

    services.calendar.failing = false;
    apply(services, [createRow("shopping", "s-1", { name: "Mleko", bought: false }, stamp(2))]);
    expect(services.calendar.all()).toEqual([]);
    expect(eventId(services)).toBe("");
  });

  it("tries at most 5 rows per save, and never a row typed by hand", () => {
    const services = household();
    services.calendar.failing = true;
    const ids = ["t-1", "t-2", "t-3", "t-4", "t-5", "t-6", "t-7"];
    apply(
      services,
      ids.map((id) => createRow("tasks", id, kran, stamp())),
    );
    const typed = ["t-8", "Wpisane", "Mateusz", "2026-12-09", "17:00", "", "tak", "", "", ""];
    services.book.tab(TAB.tasks)?.append(typed);
    services.calendar.failing = false;
    const save = () =>
      apply(services, [createRow("shopping", `s-${Math.random()}`, { name: "Sól" }, stamp())]);
    save();
    expect(services.calendar.all()).toHaveLength(5);
    save();
    expect(services.calendar.all()).toHaveLength(7);
    save();
    expect(services.calendar.all()).toHaveLength(7);
    expect(eventId(services, "t-8")).toBe("");
  });

  it("finds the event made before a lost answer instead of making a second one", () => {
    const services = withTask();
    const tab = services.book.tab(TAB.tasks);
    tab?.setCell(0, tab.header.indexOf("wydarzenie"), "");
    change(services, { title: "Kran pilnie" });
    expect(services.calendar.all()).toHaveLength(1);
    expect(services.calendar.all()[0].title).toBe("Kran pilnie");
    expect(eventId(services)).toBe(services.calendar.all()[0].id);
  });

  it("leaves the events alone in a sheet without the wydarzenie column", () => {
    const services = household();
    const tab = services.book.tab(TAB.tasks);
    tab?.header.splice(tab.header.indexOf("wydarzenie"), 1);
    const result = apply(services, [createRow("tasks", "t-1", kran, stamp())]);
    expect(result.applied).toHaveLength(1);
    expect(services.calendar.all()).toEqual([]);
  });
});
