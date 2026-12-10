import { describe, expect, it } from "vitest";
import { shopAndBudget, tasksForToday, todayRows, type TextPart } from "./day-view.ts";
import { demoSnapshot } from "./demo-data.ts";
import type { Chore, Snapshot, Task } from "./types.ts";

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

function chore(extra: Partial<Chore>): Chore {
  return {
    id: "c-x",
    name: "Obowiązek",
    everyDays: 7,
    lastDone: "2026-12-03",
    lastBy: "p2",
    nextTurn: "p1",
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

  it("puts the tasks and then the chores due today or late into one list", () => {
    const rows = todayRows(demoSnapshot(DAY), DAY).map(
      ({ kind, id, title, note, late, whose }) => ({
        kind,
        id,
        title,
        note,
        late,
        whose,
      }),
    );
    expect(rows).toEqual([
      {
        kind: "task",
        id: "t-101",
        title: "Zapłacić rachunek za prąd",
        note: "po terminie od wtorku",
        late: true,
        whose: "mine",
      },
      {
        kind: "task",
        id: "t-103",
        title: "Odebrać paczkę z paczkomatu",
        note: "",
        late: false,
        whose: "other",
      },
      {
        kind: "task",
        id: "t-102",
        title: "Zadzwonić do hydraulika w sprawie kranu",
        note: "",
        late: false,
        whose: "mine",
      },
      {
        kind: "chore",
        id: "c-305",
        title: "Umyć lodówkę",
        note: "co miesiąc, 6 dni po terminie",
        late: true,
        whose: "other",
      },
      {
        kind: "chore",
        id: "c-301",
        title: "Wynieść śmieci",
        note: "co tydzień",
        late: false,
        whose: "mine",
      },
    ]);
  });

  it("says since when a task is late, and the time of a task today", () => {
    const notes = rowsOf({
      chores: [],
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

  it("counts the days a chore is late", () => {
    const row = rowsOf({ tasks: [], chores: [chore({ lastDone: "2026-12-02" })] })[0];
    expect(row).toMatchObject({ note: "co tydzień, 1 dzień po terminie", late: true });
  });

  it("colours a row by its person: both of us, nobody, or all mine when alone", () => {
    const whose = (extra: Partial<Snapshot>) => rowsOf(extra).map((row) => row.whose);
    const tasks = [
      task({ id: "a", who: "both" }),
      task({ id: "b", who: "p2" }),
      task({ id: "c", who: "p9" }),
    ];
    const chores = [chore({ nextTurn: null })];
    expect(whose({ tasks, chores })).toEqual(["both", "other", "plain", "plain"]);
    const alone = demoSnapshot(DAY).household;
    expect(whose({ tasks, chores, household: { ...alone, mode: "solo" } })).toEqual([
      "mine",
      "mine",
      "plain",
      "plain",
    ]);
  });
});

describe("the quiet line about shopping and the budget", () => {
  const text = (parts: TextPart[]) => plain(parts.map((part) => part.text).join(""));
  const links = (parts: TextPart[]) =>
    parts.filter((part) => part.tab !== null).map((part) => part.tab);

  it("links the number of things to buy and what is left in the budget", () => {
    const parts = shopAndBudget(demoSnapshot(DAY), DAY);
    expect(text(parts)).toBe("Na liście zakupów 7 rzeczy. W budżecie zostało 4 321,50 zł.");
    expect(links(parts)).toEqual(["zakupy", "budzet"]);
  });

  it("says when the list is empty and when the budget is over", () => {
    const snapshot = demoSnapshot(DAY);
    const parts = shopAndBudget(
      {
        ...snapshot,
        shopping: snapshot.shopping.map((item) => ({ ...item, bought: true })),
        household: { ...snapshot.household, budget: [{ category: "Jedzenie", limit: 10_000 }] },
      },
      DAY,
    );
    expect(text(parts)).toBe("Lista zakupów jest pusta. Budżet przekroczony o 878,50 zł.");
    expect(links(parts)).toEqual(["budzet"]);
  });

  it("leaves the budget out when there are no limits", () => {
    const snapshot = demoSnapshot(DAY);
    const budget = snapshot.household.budget.map((line) => ({ ...line, limit: 0 }));
    const parts = shopAndBudget({ ...snapshot, household: { ...snapshot.household, budget } }, DAY);
    expect(text(parts)).toBe("Na liście zakupów 7 rzeczy.");
  });
});
