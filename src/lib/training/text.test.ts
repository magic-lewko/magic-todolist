import { describe, expect, it } from "vitest";
import { findByName, nameOf } from "./exercises.ts";
import { count, parseAmount } from "./format.ts";
import { addOwn } from "./plans-edit.ts";
import { fresh } from "./saved.ts";
import {
  amountChange,
  change,
  clockText,
  dayText,
  setText,
  setsOverText,
  stepText,
  targetText,
} from "./text.ts";

const NB = " ";

describe("sets in words", () => {
  it("writes a set for a column, a sentence, body weight and time", () => {
    expect(setText({ kg: 82.5, reps: 8 })).toBe(`82,5${NB}×${NB}8`);
    expect(setText({ kg: 82.5, reps: 8 }, true)).toBe(`82,5${NB}kg${NB}×${NB}8`);
    expect(setText({ kg: 0, reps: 12 })).toBe(`12${NB}powt.`);
    expect(setText({ kg: 0, reps: 60 }, false, true)).toBe(`60${NB}s`);
  });

  it("writes one workout in short", () => {
    expect(stepText([60, 60, 60].map((kg, i) => ({ kg, reps: 7 - (i === 2 ? 1 : 0) })))).toBe(
      `60${NB}×${NB}7, 7, 6`,
    );
    expect(
      stepText([
        { kg: 50, reps: 7 },
        { kg: 45, reps: 8 },
      ]),
    ).toBe(`50${NB}×${NB}7, 45${NB}×${NB}8`);
  });

  it("writes the change against last time with its tone", () => {
    expect(change({ kg: 62.5, reps: 8 }, { kg: 60, reps: 8 })).toEqual({
      text: `+2,5${NB}kg`,
      tone: "up",
    });
    expect(change({ kg: 60, reps: 6 }, { kg: 60, reps: 8 })).toEqual({
      text: `-2${NB}powt.`,
      tone: "down",
    });
    expect(change({ kg: 60, reps: 8 }, { kg: 60, reps: 8 }).tone).toBe("same");
    expect(amountChange(-120.4, "kg")).toEqual({ text: `-120${NB}kg`, tone: "down" });
  });

  it("writes a plan's target", () => {
    expect(targetText({ reps: [6, 8], rpe: 8, rest: 150 }, false, 3)).toBe(
      `3${NB}serie · 6-8${NB}powt. · RPE 8, 2 w${NB}zapasie · przerwa 2,5${NB}min`,
    );
    expect(targetText({ reps: [30, 30] }, true)).toBe(`30${NB}s`);
    expect(
      setsOverText({
        exercise: "x",
        sets: 3,
        weeks: [
          { sets: 3, rpe: 7 },
          { sets: 4, rpe: 8 },
        ],
      }),
    ).toBe("3-4");
  });

  it("writes the clock, the year only when it is not this year, and Polish plurals", () => {
    expect(clockText(65)).toBe("1:05");
    expect(dayText(Date.UTC(2025, 0, 5, 12), Date.UTC(2026, 5, 1))).toContain("2025");
    expect(dayText(Date.UTC(2026, 0, 5, 12), Date.UTC(2026, 5, 1))).not.toContain("2026");
    const sets = { one: "seria", few: "serie", many: "serii" };
    expect([1, 2, 5, 12, 22].map((n) => count(n, sets))).toEqual(
      ["1 seria", "2 serie", "5 serii", "12 serii", "22 serie"].map((s) => s.replace(" ", NB)),
    );
  });
});

describe("typed numbers", () => {
  it("reads a comma or a dot, rounds reps and refuses the rest", () => {
    expect(parseAmount("82,5", false)).toBe(82.5);
    expect(parseAmount(" 8.4 ", true)).toBe(8);
    expect(parseAmount("2000", false)).toBe(1000);
    expect(parseAmount("", false)).toBeNull();
    expect(parseAmount("-3", false)).toBeNull();
    expect(parseAmount("dużo", true)).toBeNull();
  });
});

describe("exercises", () => {
  it("names built-in, own and unknown exercises", () => {
    const saved = fresh({ id: "p1", name: "Ola" });
    const id = addOwn(saved, "  Wiosłowanie   T ");
    expect(nameOf(id, saved.own)).toBe("Wiosłowanie T");
    expect(nameOf("squat", saved.own)).toBe("Przysiad ze sztangą");
    expect(nameOf("from-a-file", saved.own)).toBe("from-a-file");
  });

  it("finds a name again, whatever the case and spaces", () => {
    const saved = fresh({ id: "p1", name: "Ola" });
    const id = addOwn(saved, "Wiosłowanie T");
    expect(addOwn(saved, "wiosłowanie t")).toBe(id);
    expect(addOwn(saved, "wykroki z hantlami")).toBe("lunge");
    expect(findByName("Przysiad ze sztangą", [])?.id).toBe("squat");
    expect(saved.own).toHaveLength(1);
  });
});
