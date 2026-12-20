import { describe, expect, it } from "vitest";
import { tasksForToday, todayRows } from "./day-view.ts";
import { demoSnapshot } from "./demo-data.ts";
import type { Snapshot, Task } from "./types.ts";

const DAY = "2026-12-10";
const NBSP = String.fromCharCode(160);
const plain = (text: string) => text.replaceAll(NBSP, " ");

function task(extra: Partial<Task>): Task {
  return {
    id: "t-x",
    title: "Zadanie",
    who: "p1",
    due: DAY,
    time: null,
    done: false,
    inCalendar: false,
    changedBy: "p1",
    changedAt: `${DAY} 08:00`,
    ...extra,
  };
}

const rowsOf = (extra: Partial<Snapshot>) => todayRows({ ...demoSnapshot(DAY), ...extra }, DAY);

describe("Do zrobienia dziś", () => {
  it("lists open tasks of both people due today or late, the oldest first", () => {
    expect(tasksForToday(demoSnapshot(DAY), DAY).map((item) => item.id)).toEqual([
      "t-101",
      "t-103",
      "t-102",
    ]);
  });

  it("leaves out the tasks of the Asystent: they have their own tile (T18)", () => {
    const tasks = [task({ id: "a", who: "asst" }), task({ id: "b" })];
    expect(rowsOf({ tasks }).map((row) => row.id)).toEqual(["b"]);
  });

  it("makes one row per task with its note and colour", () => {
    const rows = todayRows(demoSnapshot(DAY), DAY).map(({ id, title, note, late, whose }) => ({
      id,
      title,
      note,
      late,
      whose,
    }));
    expect(rows).toEqual([
      {
        id: "t-101",
        title: "Zapłacić rachunek za prąd",
        note: "po terminie od wtorku",
        late: true,
        whose: "mine",
      },
      {
        id: "t-103",
        title: "Odebrać paczkę z paczkomatu",
        note: "",
        late: false,
        whose: "other",
      },
      {
        id: "t-102",
        title: "Zadzwonić do hydraulika w sprawie kranu",
        note: "",
        late: false,
        whose: "mine",
      },
    ]);
  });

  it("says since when a task is late, and the time of a task today", () => {
    const notes = rowsOf({
      tasks: [
        task({ id: "a", due: "2026-12-09" }),
        task({ id: "b", due: "2026-11-30" }),
        task({ id: "c", due: "2026-12-04" }),
        task({ id: "d", time: "18:00" }),
      ],
    }).map((row) => plain(row.note));
    expect(notes).toEqual([
      "po terminie od 30 listopada",
      "po terminie od piątku",
      "po terminie od wczoraj",
      "o 18:00",
    ]);
  });

  it("colours a row by its person: both of us, nobody, or all mine when alone", () => {
    const whose = (extra: Partial<Snapshot>) => rowsOf(extra).map((row) => row.whose);
    const tasks = [
      task({ id: "a", who: "both" }),
      task({ id: "b", who: "p2" }),
      task({ id: "c", who: "p9" }),
    ];
    expect(whose({ tasks })).toEqual(["both", "other", "plain"]);
    const alone = demoSnapshot(DAY).household;
    expect(whose({ tasks, household: { ...alone, mode: "solo" } })).toEqual([
      "mine",
      "mine",
      "plain",
    ]);
  });
});
