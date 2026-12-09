import { describe, expect, it } from "vitest";
import { path, standing, suggest } from "./progression.ts";
import type { Program, Session } from "./types.ts";

const RANGE: [number, number] = [6, 8];
const same = (kg: number, ...reps: number[]) => reps.map((r) => ({ kg, reps: r }));

describe("proposals by double progression", () => {
  it("adds a weight step and goes back to the bottom once every set hit the top", () => {
    expect(suggest({ reps: RANGE }, same(60, 8, 8, 8), 3, "barbell")).toEqual(same(62.5, 6, 6, 6));
    expect(suggest({ reps: [10, 12] }, same(20, 12, 12), 2, "dumbbell")).toEqual(same(22, 10, 10));
  });

  it("keeps the weight and adds a rep, up to the top, while some set fell short", () => {
    expect(suggest({ reps: RANGE }, same(60, 8, 7, 6), 3, "barbell")).toEqual(same(60, 8, 8, 7));
  });

  it("repeats the last set of last time for a set more today", () => {
    expect(suggest({ reps: RANGE }, same(60, 6), 2, "barbell")).toEqual(same(60, 7, 7));
  });

  it("lowers the weight in a light week and keeps the reps", () => {
    expect(suggest({ reps: RANGE, light: true }, same(100, 8), 2, "barbell")).toEqual(
      same(85, 8, 8),
    );
    expect(suggest({ reps: [10, 12], light: true }, same(30, 11), 1, "dumbbell")).toEqual(
      same(26, 11),
    );
  });

  it("aims a timed exercise at least at its time", () => {
    expect(suggest({ reps: [30, 60] }, same(0, 25, 45), 2, "timed")).toEqual(same(0, 30, 45));
  });

  it("only adds reps to body weight", () => {
    expect(suggest({ reps: [8, 12] }, same(0, 12, 12), 2, "body")).toEqual(same(0, 12, 12));
  });

  it("knows only the reps without a past, and repeats last time without a range", () => {
    expect(suggest({ reps: RANGE }, undefined, 2, "barbell")).toEqual([
      { kg: null, reps: 6 },
      { kg: null, reps: 6 },
    ]);
    expect(suggest(undefined, same(50, 10), 1, undefined)).toEqual(same(50, 10));
  });
});

describe("the workouts ahead", () => {
  it("walks the reps up to the top, then the weight", () => {
    expect(path({ reps: RANGE }, same(60, 6, 6), 2, "barbell", 4)).toEqual([
      same(60, 7, 7),
      same(60, 8, 8),
      same(62.5, 6, 6),
      same(62.5, 7, 7),
    ]);
  });

  it("is empty while the weight is unknown and stops when nothing changes", () => {
    expect(path({ reps: RANGE }, undefined, 3, "barbell", 4)).toEqual([]);
    expect(path({}, same(50, 10), 1, "machine", 4)).toEqual([same(50, 10)]);
  });
});

describe("the week of a program", () => {
  const program: Program = { id: "p", name: "Próbny", plans: ["x", "y"], weeks: 4, deload: 4 };
  const FROM = 1_000;

  const done = (n: number, extra: Partial<Session> = {}): Session[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `s${i}`,
      person: "me",
      plan: i % 2 ? "y" : "x",
      name: "",
      start: FROM + i,
      end: FROM + i + 1,
      entries: [],
      ...extra,
    }));

  it("starts in week 1 with the first plan", () => {
    expect(standing(program, [], "me", FROM, 0)).toEqual({ week: 0, next: "x", light: false });
  });

  it("moves a week after every plan of the program was done once", () => {
    expect(standing(program, done(3), "me", FROM, 0)).toEqual({
      week: 1,
      next: "y",
      light: false,
    });
  });

  it("marks the light week and starts over after the last week", () => {
    expect(standing(program, done(6), "me", FROM, 0)).toMatchObject({ week: 3, light: true });
    expect(standing(program, done(8), "me", FROM, 0)).toMatchObject({ week: 0, light: false });
  });

  it("moves by whole weeks by hand, both ways", () => {
    expect(standing(program, [], "me", FROM, -1)).toMatchObject({ week: 3, light: true });
    expect(standing(program, done(2), "me", FROM, 2)).toMatchObject({ week: 3 });
  });

  it("counts only finished workouts of the person, its plans, since taking it up", () => {
    const others = [
      ...done(2, { person: "p2" }),
      ...done(2, { end: null }),
      ...done(2, { start: 0 }),
      ...done(2, { plan: "a" }),
      ...done(2, { plan: null }),
    ];
    expect(standing(program, others, "me", FROM, 0)).toEqual({ week: 0, next: "x", light: false });
  });
});
