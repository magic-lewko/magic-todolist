import { describe, expect, it } from "vitest";
import { createRow, deleteRow, restoreTask, updateRow } from "../src/lib/actions.ts";
import type { Task } from "../src/lib/types.ts";
import { prepareTabs } from "./prepare.ts";
import { HEADERS, TAB } from "./schema.ts";
import { apply, cell, household, load, stamp } from "./test-calls.ts";
import { memoryAdmin } from "./test-kit.ts";

const plumber: Omit<Task, "id"> = {
  title: "Znaleźć hydraulika do kranu",
  who: "asst",
  due: "2026-12-09",
  time: null,
  done: false,
  inCalendar: false,
  changedBy: "p1",
  changedAt: "",
};

const header = HEADERS[TAB.tasks];

/** A row as Claude leaves it after doing the task. */
function doneByClaude(values: Record<string, string>) {
  return header.map((column) => values[column] ?? "");
}

describe("T18 tasks for the Asystent in the sheet", () => {
  it("writes and reads Asystent in the column kto", () => {
    const services = household();
    apply(services, [createRow("tasks", "t-1", plumber, stamp())]);
    expect(cell(services, TAB.tasks, "t-1", "kto")).toBe("Asystent");
    expect(load(services).tasks[0]).toMatchObject({ who: "asst", result: "", message: "" });
  });

  it("reads a name typed by hand in any case", () => {
    const services = household({
      [TAB.tasks]: [doneByClaude({ id: "t-9", tytul: "Ferie", kto: "asystent" })],
    });
    expect(load(services).tasks[0].who).toBe("asst");
  });

  it("gives the phone what Claude wrote in wynik and wiadomosc", () => {
    const services = household({
      [TAB.tasks]: [
        doneByClaude({
          id: "t-9",
          tytul: "Hydraulik",
          kto: "Asystent",
          status: "do zrobienia",
          wynik: "Hydro-Serwis · 4,9 · od 150 zł\nInstal-Max · 4,7",
          wiadomosc: "Dzień dobry, czy da się jutro?",
        }),
      ],
    });
    expect(load(services).tasks[0]).toMatchObject({
      result: "Hydro-Serwis · 4,9 · od 150 zł\nInstal-Max · 4,7",
      message: "Dzień dobry, czy da się jutro?",
    });
  });

  it("keeps wynik and wiadomosc when Cofnij brings a deleted task back", () => {
    const services = household({
      [TAB.tasks]: [
        doneByClaude({
          id: "t-9",
          tytul: "Hydraulik",
          kto: "Asystent",
          status: "do zrobienia",
          wynik: "-Hydro-Serwis · 4,9\n" + "Instal-Max · 4,7 ".repeat(200),
          wiadomosc: "Dzień dobry",
        }),
      ],
    });
    const task = load(services).tasks[0];
    apply(services, [deleteRow("tasks", "t-9", stamp())]);
    expect(load(services).tasks).toEqual([]);
    apply(services, [restoreTask(task, stamp(1))]);
    expect(cell(services, TAB.tasks, "t-9", "wynik")).toBe(task.result);
    expect(load(services).tasks[0]).toMatchObject({ result: task.result, message: "Dzień dobry" });
  });

  it("makes no calendar event, and removes it when a task goes to the Asystent", () => {
    const services = household();
    const timed = { ...plumber, who: "p1", time: "17:00", inCalendar: true };
    apply(services, [createRow("tasks", "t-1", timed, stamp())]);
    expect(services.calendar.all()).toHaveLength(1);
    const update = updateRow("tasks", load(services).tasks[0], { who: "asst" }, stamp(1));
    if (!update) throw new Error("nothing changes");
    apply(services, [update]);
    expect(services.calendar.all()).toHaveLength(0);
    expect(cell(services, TAB.tasks, "t-1", "wydarzenie")).toBe("");
  });

  it("adds the new columns to an older Zadania tab", () => {
    const older = header.filter((column) => column !== "wynik" && column !== "wiadomosc");
    const tabs = { [TAB.tasks]: [older] };
    prepareTabs(memoryAdmin(tabs));
    expect(tabs[TAB.tasks][0].slice(-2)).toEqual(["wynik", "wiadomosc"]);
  });
});
