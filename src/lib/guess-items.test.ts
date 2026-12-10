import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET } from "./budget.ts";
import { calendarWindow } from "./calendar.ts";
import { eventStart, guessedFormDay } from "./guess-forms.ts";
import { describe as line, eventOf, expenseOf, problemOf, taskDraftOf } from "./guess-items.ts";
import { choose, guess, type Guess, type GuessContext } from "./guess.ts";
import { DEFAULT_SECTIONS } from "./sections.ts";

const NBSP = String.fromCharCode(160);

const context = (today: string, more: Partial<GuessContext> = {}): GuessContext => ({
  today,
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
  ...more,
});

const sure = (text: string, where: GuessContext): Guess => {
  const found = guess(text, where);
  if (!found) throw new Error(`no guess for ${text}`);
  return found;
};

describe("the day of an expense", () => {
  const tuesday = context("2026-12-01");

  it("a weekday is the last such day, today when it is today, across a month", () => {
    expect(expenseOf(sure("poniedziałek 30 zł", tuesday), tuesday).date).toBe("2026-11-30");
    expect(expenseOf(sure("wtorek 30 zł", tuesday), tuesday).date).toBe("2026-12-01");
    expect(expenseOf(sure("w niedzielę 30 zł kino", tuesday), tuesday).date).toBe("2026-11-29");
    expect(line(sure("niedziela 30 zł", tuesday), tuesday)).toBe(
      `30${NBSP}zł, Jedzenie, 29 listopada`,
    );
  });

  it("'wczoraj' and 'przedwczoraj' are one and two days back", () => {
    expect(expenseOf(sure("wczoraj 30 zł", tuesday), tuesday).date).toBe("2026-11-30");
    expect(expenseOf(sure("przedwczoraj 30 zł", tuesday), tuesday).date).toBe("2026-11-29");
    expect(line(sure("wczoraj 12,50 piekarnia", tuesday), tuesday)).toBe(
      `12,50${NBSP}zł, Jedzenie, Piekarnia, wczoraj`,
    );
  });

  it("the same weekday as a task or an event is the next one", () => {
    const expense = sure("poniedziałek 30 zł opłata", tuesday);
    const task = choose(expense, { type: "task" }, tuesday.household, "p1");
    expect(taskDraftOf(task, tuesday)).toMatchObject({ when: "other", day: "2026-12-07" });
    expect(sure("poniedziałek pranie", tuesday).day).toBe("2026-12-07");
  });
});

describe("a time that has passed today", () => {
  const morning = context("2026-12-10", { now: "10:34" });

  it("an event at 7 typed at 10:34 is tomorrow at 07:00", () => {
    const event = sure("o 7 siłownia", morning);
    expect(eventOf(event, morning)).toMatchObject({ date: "2026-12-11", start: "07:00" });
    expect(line(event, morning).replaceAll(NBSP, " ")).toBe(
      "Siłownia, jutro o 07:00, w kalendarzu Dom",
    );
  });

  it("a task at 7 is tomorrow too; a time still ahead stays today", () => {
    const task = choose(sure("o 7 siłownia", morning), { type: "task" }, morning.household, "p1");
    expect(taskDraftOf(task, morning)).toMatchObject({ when: "tomorrow", time: "07:00" });
    expect(eventOf(sure("o 12 siłownia", morning), morning).date).toBe("2026-12-10");
    expect(eventOf(sure("10:34 telefon", morning), morning).date).toBe("2026-12-10");
  });

  it("a typed day or a day chosen in Kalendarz is kept", () => {
    expect(eventOf(sure("dziś o 7 siłownia", morning), morning).date).toBe("2026-12-10");
    const friday = { ...morning, eventDay: "2026-12-11" };
    expect(eventOf(sure("o 7 siłownia", friday), friday).date).toBe("2026-12-11");
    const noClock = context("2026-12-10");
    expect(eventOf(sure("o 7 siłownia", noClock), noClock).date).toBe("2026-12-10");
  });
});

describe("Szczegóły keeps the event day", () => {
  const today = context("2026-12-10", { now: "10:34" });
  const window = calendarWindow("2026-12-10");

  it("a past day typed in the field stays, as 'Inny dzień'", () => {
    const past = sure("5.12 18:00 kino", today);
    expect(problemOf(past, today)).toBeNull();
    expect(eventStart(past, today).date).toBe("2026-12-05");
    expect(guessedFormDay("2026-12-05", "2026-12-10", window)).toEqual({
      choice: "other",
      other: "2026-12-05",
    });
  });

  it("a day beyond the calendar stays too; the form then cannot save it", () => {
    expect(guessedFormDay("2026-11-01", "2026-12-10", window)).toEqual({
      choice: "other",
      other: "2026-11-01",
    });
  });

  it("today, tomorrow and later days use the form's own choices", () => {
    expect(guessedFormDay("2026-12-11", "2026-12-10", window).choice).toBe(1);
    expect(guessedFormDay("2026-12-20", "2026-12-10", window)).toEqual({
      choice: "other",
      other: "2026-12-20",
    });
    expect(eventStart(sure("o 7 siłownia", today), today).date).toBe("2026-12-11");
    expect(eventStart(sure("kino 19:00", today), today).date).toBeNull();
  });
});
