import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET } from "./budget.ts";
import {
  choose,
  guess,
  looksLikeShopping,
  personChoices,
  shopName,
  type GuessContext,
} from "./guess.ts";
import { describe as line, problemOf } from "./guess-items.ts";
import { DEFAULT_SECTIONS } from "./sections.ts";
import type { Household } from "./types.ts";

const TODAY = "2026-12-10";
const NBSP = String.fromCharCode(160);

const household = (mode: "duo" | "solo" = "duo"): Household => ({
  mode,
  people: [
    { id: "p1", name: "Ola" },
    { id: "p2", name: "Kuba" },
  ],
  sections: [...DEFAULT_SECTIONS],
  budget: DEFAULT_BUDGET.map((limit) => ({ ...limit })),
});

const context = (more: Partial<GuessContext> = {}): GuessContext => ({
  today: TODAY,
  household: household(),
  me: "p1",
  ...more,
});

const sure = (text: string, more: Partial<GuessContext> = {}) => {
  const found = guess(text, context(more));
  if (!found) throw new Error(`no guess for ${text}`);
  return found;
};

const shown = (text: string, more: Partial<GuessContext> = {}) =>
  line(sure(text, more), context(more)).replaceAll(NBSP, " ");

describe("T13 AC1 examples", () => {
  it("'mleko' goes to Zakupy, department Nabiał", () => {
    expect(sure("mleko")).toMatchObject({ type: "shop", text: "Mleko" });
    expect(shown("mleko")).toBe("Mleko na liście zakupów, dział Nabiał");
  });

  it("'45,90 biedronka' is an expense of 45,90 zł in Jedzenie, paid by me", () => {
    expect(sure("45,90 biedronka")).toMatchObject({ type: "expense", amount: 4590, who: "p1" });
    expect(shown("45,90 biedronka")).toBe("45,90 zł, Jedzenie, Biedronka");
  });

  it("'jutro 18:00 dentysta' is an event tomorrow at 18:00 in Dom", () => {
    expect(sure("jutro 18:00 dentysta")).toMatchObject({
      type: "event",
      text: "Dentysta",
      day: "2026-12-11",
      time: "18:00",
    });
    expect(shown("jutro 18:00 dentysta")).toBe("Dentysta, jutro o 18:00, w kalendarzu Dom");
  });

  it("'co tydzień odkurzanie' is a chore every 7 days", () => {
    expect(sure("co tydzień odkurzanie")).toMatchObject({
      type: "chore",
      text: "Odkurzanie",
      everyDays: 7,
    });
    expect(shown("co tydzień odkurzanie")).toBe("Odkurzanie, co tydzień");
  });

  it("'Kuba odebrać paczkę jutro' is Kuba's task for tomorrow, the name from the household", () => {
    expect(sure("Kuba odebrać paczkę jutro")).toMatchObject({
      type: "task",
      text: "Odebrać paczkę",
      who: "p2",
      day: "2026-12-11",
    });
    expect(shown("Kuba odebrać paczkę jutro")).toBe("Odebrać paczkę, jutro");
    const other = { ...household(), people: [household().people[0], { id: "p2", name: "Ania" }] };
    expect(sure("Ania odebrać paczkę", { household: other }).who).toBe("p2");
    expect(sure("Kuba odebrać paczkę", { household: other }).who).toBe("p1");
  });

  it("'zadzwonić do mamy' is my task with no date", () => {
    expect(sure("zadzwonić do mamy")).toMatchObject({
      type: "task",
      text: "Zadzwonić do mamy",
      who: "p1",
      day: null,
    });
    expect(shown("zadzwonić do mamy")).toBe("Zadzwonić do mamy, bez terminu");
  });
});

describe("guess", () => {
  it("guesses nothing for an empty field", () => {
    expect(guess("   ", context())).toBeNull();
  });

  it("a repeat beats a time, a time beats an amount, an amount beats a day", () => {
    expect(sure("codziennie 8:00 leki").type).toBe("chore");
    expect(sure("kino 19:00 30 zł").type).toBe("event");
    expect(sure("jutro 120 zł paliwo").type).toBe("expense");
    expect(sure("jutro pranie").type).toBe("task");
  });

  it("'18.00' is a time and '12.12' a date", () => {
    expect(sure("18.00 trening")).toMatchObject({ type: "event", time: "18:00" });
    expect(sure("12.12 urodziny mamy")).toMatchObject({ type: "task", day: "2026-12-12" });
  });

  it("'co 3 dni', 'co miesiąc' and 'codziennie' are chores", () => {
    expect(sure("podlać kwiaty co 3 dni").everyDays).toBe(3);
    expect(sure("co miesiąc rachunki").everyDays).toBe(30);
    expect(sure("codziennie spacer z psem").everyDays).toBe(1);
  });

  it("'razem', 'oboje' and 'dla Kuby' choose the person", () => {
    expect(sure("kino w sobotę razem").who).toBe("both");
    expect(sure("oboje jutro sprzątanie").who).toBe("both");
    expect(sure("prezent dla Kuby jutro")).toMatchObject({ who: "p2", text: "Prezent" });
  });

  it("alone: no names and no 'razem', everything is mine", () => {
    const solo = { household: household("solo") };
    expect(sure("Kuba odebrać paczkę jutro", solo)).toMatchObject({
      who: "p1",
      text: "Kuba odebrać paczkę",
    });
    expect(sure("kino razem 19:00", solo).who).toBe("p1");
  });

  it("one or two words without a verb are shopping, a verb or more words a task", () => {
    expect(sure("papier toaletowy").type).toBe("shop");
    expect(sure("kupić mleko")).toMatchObject({ type: "shop", text: "Kupić mleko" });
    expect(sure("zadzwonić").type).toBe("task");
    expect(sure("pranie").type).toBe("task");
    expect(sure("umyć okna w kuchni").type).toBe("task");
  });

  it("a product with a quantity stays shopping, the quantity in its name", () => {
    expect(sure("woda 1,5 l")).toMatchObject({ type: "shop", text: "Woda 1,5 l", amount: null });
    expect(sure("ser 0,5 kg")).toMatchObject({ type: "shop", text: "Ser 0,5 kg" });
    expect(sure("mąka 1 kg")).toMatchObject({ type: "shop", text: "Mąka 1 kg" });
    expect(sure("jogurt 2 szt")).toMatchObject({ type: "shop", text: "Jogurt 2 szt" });
    expect(sure("mleko 3,2%")).toMatchObject({ type: "shop", text: "Mleko 3,2%" });
    expect(shown("mleko 3,2%")).toBe("Mleko 3,2% na liście zakupów, dział Nabiał");
  });

  it("'2 500 zł czynsz' is 2 500 zł for Rachunki", () => {
    expect(sure("2 500 zł czynsz")).toMatchObject({ type: "expense", amount: 250000 });
    expect(shown("2 500 zł czynsz")).toBe("2 500 zł, Rachunki, Czynsz");
  });

  it("on Budżet the screen's type needs an amount: 'mleko' there is still shopping", () => {
    expect(sure("mleko", { hint: "expense" })).toMatchObject({ type: "shop", text: "Mleko" });
    expect(sure("zadzwonić do mamy", { hint: "expense" }).type).toBe("task");
    expect(sure("45,90 biedronka", { hint: "expense" }).type).toBe("expense");
  });

  it("on Zakupy an activity is still a task: 'pranie' is not a product", () => {
    expect(sure("pranie", { hint: "shop" }).type).toBe("task");
    expect(sure("jutro mleko", { hint: "shop" }).type).toBe("shop");
    expect(sure("chleb jajka masło", { hint: "shop" }).type).toBe("shop");
  });

  it("on Obowiązki a day makes it a one-off task", () => {
    expect(sure("Ania odebrać paczkę jutro", { hint: "chore" }).type).toBe("task");
    expect(sure("Ania odkurzanie", { hint: "chore" }).type).toBe("chore");
  });

  it("uses the screen's type only when there is no time, amount or repeat", () => {
    expect(sure("odkurzanie", { hint: "chore" }).type).toBe("chore");
    expect(sure("jutro dentysta", { hint: "event" }).type).toBe("event");
    expect(sure("45,90", { hint: "expense" }).type).toBe("expense");
    expect(sure("45,90 biedronka", { hint: "shop" }).type).toBe("expense");
    expect(sure("co tydzień odkurzanie", { hint: "event" }).type).toBe("chore");
    expect(sure("mleko", { hint: "task" }).type).toBe("shop");
  });
});

describe("looksLikeShopping and shopName", () => {
  it("knows verbs with and without Polish letters", () => {
    expect(looksLikeShopping(["chleb"])).toBe(true);
    expect(looksLikeShopping(["zadzwonic"])).toBe(false);
    expect(looksLikeShopping(["kupic", "jajka", "i", "masło"])).toBe(true);
    expect(looksLikeShopping([])).toBe(false);
  });

  it("drops a leading 'kupić'", () => {
    expect(shopName("Kupić mleko")).toBe("Mleko");
    expect(shopName("Kupić")).toBe("Kupić");
  });
});

describe("choose and personChoices", () => {
  const base = sure("kino razem jutro");

  it("changes the type and the person; chores and expenses have no 'Razem'", () => {
    expect(choose(base, { type: "event" }, household(), "p1")).toMatchObject({
      type: "event",
      who: "both",
    });
    expect(choose(base, { type: "chore" }, household(), "p1").who).toBe("p1");
    expect(choose(base, { who: "p2" }, household(), "p1").who).toBe("p2");
    expect(choose(base, { who: "p2" }, household("solo"), "p1").who).toBe("p1");
  });

  it("offers Ty, the other person and Razem; none for shopping or alone", () => {
    const labels = (type: Parameters<typeof personChoices>[0], mode: "duo" | "solo" = "duo") =>
      personChoices(type, household(mode), "p1").map((option) => option.label);
    expect(labels("task")).toEqual(["Ty", "Kuba", "Razem"]);
    expect(labels("event")).toEqual(["Ty", "Kuba", "Razem"]);
    expect(labels("expense")).toEqual(["Ty", "Kuba"]);
    expect(labels("chore")).toEqual(["Ty", "Kuba"]);
    expect(labels("shop")).toEqual([]);
    expect(labels("task", "solo")).toEqual([]);
  });
});

describe("problemOf", () => {
  it("asks for an amount, a name, and a day the calendar has", () => {
    const expense = choose(sure("biedronka"), { type: "expense" }, household(), "p1");
    expect(problemOf(expense, context())).toBe("Dopisz kwotę, na przykład 45,90.");
    expect(problemOf(sure("jutro 18:00"), context())).toBe("Dopisz, co to jest.");
    expect(problemOf(sure("12.03 18:00 kino"), context())).toMatch(/8 tygodni/);
    expect(problemOf(sure("mleko"), context())).toBeNull();
  });
});
