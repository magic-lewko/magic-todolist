import { describe, expect, it } from "vitest";
import {
  best,
  doneExercises,
  history,
  isRecord,
  metricValue,
  records,
  strength,
  volume,
  weighted,
} from "./stats.ts";
import type { Done, Past, Session } from "./types.ts";

const DAY = 86_400_000;

function session(id: string, day: number, exercise: string, sets: Done[], person = "me"): Session {
  return {
    id,
    person,
    plan: "a",
    name: "Trening A",
    start: day * DAY,
    end: day * DAY + 3_600_000,
    entries: [{ id: `${id}-e`, exercise, sets: sets.map((s) => ({ ...s, done: true })) }],
  };
}

const past = (...days: Done[][]): Past[] =>
  days.map((sets, i) => ({ session: session(`s${i}`, i, "squat", sets), date: i * DAY, sets }));

describe("strength (Epley)", () => {
  it("estimates the weight for one rep from a set", () => {
    expect(strength({ kg: 100, reps: 10 })).toBeCloseTo(133.33, 2);
    expect(strength({ kg: 60, reps: 8 })).toBeCloseTo(76, 5);
  });

  it("takes a single rep or none as it is", () => {
    expect(strength({ kg: 140, reps: 1 })).toBe(140);
    expect(strength({ kg: 140, reps: 0 })).toBe(140);
  });
});

describe("best set and volume", () => {
  it("picks the strongest set, then the one with more reps", () => {
    expect(
      best([
        { kg: 90, reps: 8 },
        { kg: 100, reps: 5 },
      ]),
    ).toEqual({ kg: 100, reps: 5 });
    expect(
      best([
        { kg: 0, reps: 10 },
        { kg: 0, reps: 12 },
      ]),
    ).toEqual({ kg: 0, reps: 12 });
    expect(best([])).toBeNull();
  });

  it("adds kilograms times reps", () => {
    expect(
      volume([
        { kg: 60, reps: 8 },
        { kg: 62.5, reps: 6 },
      ]),
    ).toBe(855);
  });
});

describe("history of an exercise", () => {
  const sessions = [
    session("late", 5, "squat", [{ kg: 70, reps: 5 }]),
    session("early", 1, "squat", [{ kg: 60, reps: 8 }]),
    session("bench", 3, "bench", [{ kg: 50, reps: 8 }]),
    session("hers", 2, "squat", [{ kg: 40, reps: 8 }], "p2"),
    { ...session("running", 6, "squat", [{ kg: 80, reps: 5 }]), end: null },
  ];

  it("keeps the finished workouts of one person, oldest first", () => {
    expect(history(sessions, "me", "squat").map((p) => p.session.id)).toEqual(["early", "late"]);
  });

  it("skips sets that were not ticked", () => {
    const one = session("x", 1, "squat", [{ kg: 60, reps: 8 }]);
    one.entries[0].sets.push({ kg: 65, reps: null, done: true }, { kg: 70, reps: 5, done: false });
    expect(history([one], "me", "squat")[0].sets).toEqual([{ kg: 60, reps: 8 }]);
  });

  it("lists the exercises done, the most recent first", () => {
    expect(doneExercises(sessions, "me")).toEqual(["squat", "bench"]);
  });
});

describe("records", () => {
  it("finds the heaviest and the strongest set with their days", () => {
    const found = records(past([{ kg: 100, reps: 3 }], [{ kg: 95, reps: 8 }]));
    expect(found.heaviest).toEqual({ set: { kg: 100, reps: 3 }, date: 0 });
    expect(found.strongest).toEqual({ set: { kg: 95, reps: 8 }, date: DAY });
  });

  it("marks a heavier or stronger set as a record", () => {
    const before = past([{ kg: 100, reps: 3 }], [{ kg: 95, reps: 8 }]);
    expect(isRecord({ kg: 102.5, reps: 1 }, before)).toBe(true);
    expect(isRecord({ kg: 95, reps: 9 }, before)).toBe(true);
    expect(isRecord({ kg: 95, reps: 8 }, before)).toBe(false);
    expect(isRecord({ kg: 90, reps: 5 }, before)).toBe(false);
  });

  it("counts reps for body weight only, and never marks the first time", () => {
    const body = past([
      { kg: 0, reps: 10 },
      { kg: 0, reps: 12 },
    ]);
    expect(isRecord({ kg: 0, reps: 13 }, body)).toBe(true);
    expect(isRecord({ kg: 0, reps: 12 }, body)).toBe(false);
    expect(isRecord({ kg: 50, reps: 5 }, [])).toBe(false);
  });
});

describe("chart values", () => {
  const sets = [
    { kg: 60, reps: 8 },
    { kg: 65, reps: 5 },
  ];

  it("gives strength to half a kilo, the heaviest weight, volume and reps", () => {
    expect(metricValue("strength", sets)).toBe(76);
    expect(metricValue("weight", sets)).toBe(65);
    expect(metricValue("volume", sets)).toBe(805);
    expect(metricValue("reps", sets)).toBe(8);
    expect(metricValue("totalReps", sets)).toBe(13);
  });

  it("tells a past with weight from body weight only", () => {
    expect(weighted(past([{ kg: 0, reps: 10 }]))).toBe(false);
    expect(weighted(past([{ kg: 0, reps: 10 }], [{ kg: 5, reps: 8 }]))).toBe(true);
  });
});
