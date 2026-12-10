import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET } from "./budget.ts";
import { choreStart, eventStart, expenseStart, shopStart } from "./guess-forms.ts";
import { describe as line, hourLater, shopOf, taskDraftOf } from "./guess-items.ts";
import { addChange, type NewIds } from "./guess-save.ts";
import { choose, guess, type Guess, type GuessContext } from "./guess.ts";
import { DEFAULT_SECTIONS } from "./sections.ts";

const TODAY = "2026-12-10";
const NBSP = String.fromCharCode(160);

const context: GuessContext = {
  today: TODAY,
  household: {
    mode: "duo",
    people: [
      { id: "p1", name: "Ola" },
      { id: "p2", name: "Kuba" },
    ],
    sections: [...DEFAULT_SECTIONS],
    budget: DEFAULT_BUDGET.map((limit) => ({ ...limit })),
  },
  me: "p1",
};

const ids: NewIds = {
  row: (prefix) => `${prefix}-1`,
  stamp: { id: "z-1", at: "2026-12-10T08:00:00.000Z" },
  now: new Date(2026, 11, 10, 9, 5),
};

const sure = (text: string, more: Partial<GuessContext> = {}): Guess => {
  const found = guess(text, { ...context, ...more });
  if (!found) throw new Error(`no guess for ${text}`);
  return found;
};

const change = (item: Guess, more: Partial<GuessContext> = {}) =>
  addChange(item, { ...context, ...more }, ids);

describe("addChange: the same rows the forms create", () => {
  it("a task for Kuba tomorrow", () => {
    expect(change(sure("Kuba odebrać paczkę jutro"))).toEqual({
      id: "z-1",
      table: "tasks",
      rowId: "t-1",
      action: "create",
      at: ids.stamp.at,
      values: {
        title: "Odebrać paczkę",
        who: "p2",
        due: "2026-12-11",
        time: null,
        inCalendar: false,
        done: false,
        changedBy: "p1",
        changedAt: "2026-12-10 09:05",
      },
    });
  });

  it("a task with a time keeps it and goes to the calendar", () => {
    const task = choose(sure("jutro 18:00 dentysta"), { type: "task" }, context.household, "p1");
    expect(change(task).values).toMatchObject({
      due: "2026-12-11",
      time: "18:00",
      inCalendar: true,
    });
  });

  it("a product with its department, added by me", () => {
    expect(change(sure("kupić mleko"))).toMatchObject({
      table: "shopping",
      rowId: "s-1",
      values: { name: "Mleko", quantity: "", section: "Nabiał", bought: false, addedBy: "p1" },
    });
  });

  it("an event of one hour in the calendar Dom", () => {
    expect(change(sure("jutro 18:00 dentysta"))).toMatchObject({
      table: "events",
      rowId: "e-1",
      values: {
        who: "p1",
        title: "Dentysta",
        place: "",
        date: "2026-12-11",
        endDate: "2026-12-11",
        start: "18:00",
        end: "19:00",
      },
    });
  });

  it("an event without a day is on the Kalendarz day, without a time at 18:00", () => {
    const event = sure("kino", { hint: "event", eventDay: "2026-12-15" });
    expect(change(event, { eventDay: "2026-12-15" }).values).toMatchObject({
      date: "2026-12-15",
      start: "18:00",
      end: "19:00",
    });
  });

  it("an expense paid by the chosen person", () => {
    const paid = choose(sure("45,90 biedronka"), { who: "p2" }, context.household, "p1");
    expect(change(paid)).toMatchObject({
      table: "expenses",
      rowId: "w-1",
      values: {
        date: TODAY,
        amount: 4590,
        category: "Jedzenie",
        note: "Biedronka",
        paidBy: "p2",
        addedBy: "p1",
      },
    });
  });

  it("a chore every 7 days, my turn first", () => {
    expect(change(sure("co tydzień odkurzanie"))).toMatchObject({
      table: "chores",
      rowId: "c-1",
      values: { name: "Odkurzanie", everyDays: 7, nextTurn: "p1", lastDone: null, lastBy: null },
    });
  });
});

describe("guessed values", () => {
  it("an hour later, but by midnight", () => {
    expect(hourLater("18:00")).toBe("19:00");
    expect(hourLater("09:30")).toBe("10:30");
    expect(hourLater("23:30")).toBe("23:59");
  });

  it("a department only the household has, else Inne", () => {
    expect(shopOf(sure("mleko"), ["Nabiał", "Inne"]).section).toBe("Nabiał");
    expect(shopOf(sure("mleko"), ["Pieczywo", "Inne"]).section).toBe("Inne");
    expect(shopOf(sure("pieczarki"), DEFAULT_SECTIONS).section).toBe("Warzywa i owoce");
    expect(shopOf(sure("śrubki"), DEFAULT_SECTIONS).section).toBe("Inne");
  });

  it("a category only the household has, else its first one, shown before saving", () => {
    const budget = [
      { category: "Dom", limit: 0 },
      { category: "Paliwo", limit: 0 },
    ];
    const own = { household: { ...context.household, budget } };
    expect(line(sure("45,90 biedronka", own), { ...context, ...own })).toBe(
      `45,90${NBSP}zł, Dom, Biedronka`,
    );
    expect(line(sure("120 zł kino", context), context)).toBe(`120${NBSP}zł, Rozrywka, Kino`);
    expect(line(sure("80 zł orlen", context), context)).toBe(`80${NBSP}zł, Transport, Orlen`);
  });

  it("the task form starts on the guessed day", () => {
    expect(taskDraftOf(sure("pranie"), context)).toMatchObject({ when: "none", day: "", time: "" });
    expect(taskDraftOf(sure("dziś pranie"), context).when).toBe("today");
    expect(taskDraftOf(sure("jutro pranie"), context).when).toBe("tomorrow");
    expect(taskDraftOf(sure("12.12 pranie"), context)).toMatchObject({
      when: "other",
      day: "2026-12-12",
    });
  });
});

describe("Szczegóły: form start values", () => {
  it("a department the form would guess itself stays open to the name", () => {
    expect(shopStart(sure("mleko"), DEFAULT_SECTIONS)).toEqual({ name: "Mleko", section: null });
    expect(shopStart(sure("pieczarki"), DEFAULT_SECTIONS)).toEqual({
      name: "Pieczarki",
      section: "Warzywa i owoce",
    });
  });

  it("event, expense and chore", () => {
    expect(eventStart(sure("jutro 18:00 dentysta"), context)).toEqual({
      title: "Dentysta",
      who: "p1",
      date: "2026-12-11",
      start: "18:00",
      end: "19:00",
    });
    expect(eventStart(sure("kino 19:00"), context).date).toBeNull();
    expect(expenseStart(sure("45,90 biedronka"), context)).toEqual({
      amount: "45,90",
      category: "Jedzenie",
      note: "Biedronka",
      date: TODAY,
      paidBy: "p1",
    });
    const noAmount = choose(sure("biedronka"), { type: "expense" }, context.household, "p1");
    expect(expenseStart(noAmount, context).amount).toBe("");
    expect(choreStart(sure("co 3 dni Kuba podlać kwiaty"), "p1")).toEqual({
      name: "Podlać kwiaty",
      everyDays: 3,
      turn: "p2",
    });
  });
});
