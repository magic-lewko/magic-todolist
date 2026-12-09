import { describe, expect, it } from "vitest";
import { addPrograms, removeProgram } from "./plans-edit.ts";
import { readPrograms } from "./programs.ts";
import { fresh } from "./saved.ts";

/** A small made-up program file, the shape a programs file has. */
const FILE = {
  app: "trening",
  kind: "programs",
  programs: [
    {
      id: "test",
      name: "Program testowy",
      deload: 3,
      plans: [
        {
          id: "test-a",
          name: "Dzień A",
          items: [
            { exercise: "squat", sets: [3, 4, 2], reps: [6, 8], rest: [2, 3], rpe: [7, 8, 6] },
            { exercise: "bench", sets: [] },
          ],
        },
        {
          id: "test-b",
          name: "Dzień B",
          items: [{ exercise: "row", sets: [3, 3], reps: [8, 10], rest: [1.5, 2], note: "Wolno" }],
        },
        { id: "test-empty", name: "Pusty", items: [] },
      ],
    },
    { id: "nothing", name: "Bez planów", plans: [] },
  ],
};

describe("reading a programs file", () => {
  const found = readPrograms(JSON.stringify(FILE));

  it("finds the program with its plans in order and the longest run of weeks", () => {
    expect(found?.programs).toEqual([
      { id: "test", name: "Program testowy", plans: ["test-a", "test-b"], weeks: 3, deload: 3 },
    ]);
    expect(found?.plans.map((p) => [p.id, p.program])).toEqual([
      ["test-a", "test"],
      ["test-b", "test"],
    ]);
  });

  it("keeps the sets and RPE of every week and the middle of the rest range", () => {
    const squat = found?.plans[0].items[0];
    expect(squat).toMatchObject({ exercise: "squat", sets: 3, reps: [6, 8], rest: 150, rpe: 7 });
    expect(squat?.weeks).toEqual([
      { sets: 3, rpe: 7 },
      { sets: 4, rpe: 8 },
      { sets: 2, rpe: 6 },
    ]);
    const row = found?.plans[1].items[0];
    expect(row).toMatchObject({ rest: 120, rpe: null, note: "Wolno" });
  });

  it("drops items without sets and plans without items", () => {
    expect(found?.plans[0].items).toHaveLength(1);
    expect(found?.plans.some((p) => p.id === "test-empty")).toBe(false);
  });

  it("refuses a file of another kind or without programs", () => {
    expect(readPrograms("nope")).toBeNull();
    expect(readPrograms(JSON.stringify({ ...FILE, kind: "plans" }))).toBeNull();
    expect(readPrograms(JSON.stringify({ app: "trening", data: {} }))).toBeNull();
    expect(readPrograms(JSON.stringify({ ...FILE, programs: [FILE.programs[1]] }))).toBeNull();
  });
});

describe("programs on the phone", () => {
  it("adds them next to the plans, replaces one with the same id and removes it with its plans", () => {
    const saved = fresh({ id: "p1", name: "Ola" });
    const found = readPrograms(JSON.stringify(FILE));
    if (!found) throw new Error("no programs");
    addPrograms(saved, found.programs, found.plans);
    addPrograms(saved, found.programs, found.plans);
    expect(saved.programs).toHaveLength(1);
    expect(saved.plans.map((p) => p.id)).toEqual(["a", "b", "test-a", "test-b"]);

    saved.follow.p1 = { program: "test", from: 0, shift: 0 };
    removeProgram(saved, "test");
    expect(saved.programs).toEqual([]);
    expect(saved.plans.map((p) => p.id)).toEqual(["a", "b"]);
    expect(saved.follow).toEqual({});
  });
});
