import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET } from "./budget.ts";
import { actionOf, choose, dotOf, guess, type GuessContext } from "./guess.ts";
import { addedLine, describe as line } from "./guess-items.ts";
import { addChange } from "./guess-save.ts";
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

const context = (mode: "duo" | "solo" = "duo", hint?: GuessContext["hint"]): GuessContext => ({
  today: TODAY,
  household: household(mode),
  me: "p1",
  hint,
});

const sure = (text: string, more?: GuessContext) => {
  const found = guess(text, more ?? context());
  if (!found) throw new Error(`no guess for ${text}`);
  return found;
};

describe("quick add for the Asystent (T18)", () => {
  it("gives the Asystent a job that starts with znajdź, porównaj, wymyśl", () => {
    expect(sure("znajdź hydraulika")).toMatchObject({
      type: "task",
      who: "asst",
      text: "Znajdź hydraulika",
    });
    expect(sure("porównaj ceny ferii").who).toBe("asst");
    expect(sure("wymyśl prezent dla mamy jutro")).toMatchObject({ who: "asst", day: "2026-12-11" });
    expect(sure("znajdź hydraulika", context("duo", "shop")).type).toBe("task");
  });

  it("takes the name Asystent out of the title", () => {
    expect(sure("asystent: ferie w lutym")).toMatchObject({ who: "asst", text: "Ferie w lutym" });
    expect(sure("dla asystenta prezent dla mamy")).toMatchObject({
      who: "asst",
      text: "Prezent dla mamy",
    });
  });

  it("keeps a person named in the text, and a time makes an event for me", () => {
    expect(sure("znajdź prezent dla Kuby").who).toBe("p2");
    const timed = sure("znajdź hydraulika jutro 9:00");
    expect(timed.type).toBe("event");
    expect(choose(timed, {}, household(), "p1").who).toBe("p1");
  });

  it("stays the Asystent's alone, but not as shopping or an event", () => {
    const solo = sure("znajdź hydraulika", context("solo"));
    expect(choose(solo, {}, household("solo"), "p1").who).toBe("asst");
    expect(choose(solo, { type: "shop" }, household("solo"), "p1").who).toBe("p1");
    expect(choose(sure("Naprawić kran"), { who: "asst" }, household(), "p1").who).toBe("asst");
  });

  it("says who does it, the button says Zleć Asystentowi, the dot is grey", () => {
    const item = sure("znajdź hydraulika");
    expect(line(item, context())).toBe("Znajdź hydraulika, zrobi Asystent");
    expect(line(sure("znajdź hydraulika jutro"), context()).replaceAll(NBSP, " ")).toBe(
      "Znajdź hydraulika, jutro, zrobi Asystent",
    );
    expect(actionOf(item)).toBe("Zleć Asystentowi");
    expect(actionOf(sure("mleko"))).toBe("Dodaj do zakupów");
    expect(addedLine(item)).toBe("Zlecono Asystentowi: Znajdź hydraulika");
    expect(dotOf(item)).toBe("asst");
  });

  it("saves a task with Asystent, no time and no calendar", () => {
    const ids = { row: () => "t-1", stamp: { id: "ch-1", at: "" }, now: new Date(2026, 11, 10) };
    const change = addChange(sure("znajdź hydraulika"), context(), ids);
    expect(change.values).toMatchObject({
      title: "Znajdź hydraulika",
      who: "asst",
      due: null,
      time: null,
      inCalendar: false,
    });
  });
});
