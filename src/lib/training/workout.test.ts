import { describe, expect, it } from "vitest";
import { entryView, nudged, readyHints, stepOf } from "./entry-view.ts";
import { fresh } from "./saved.ts";
import { startView, weekFor } from "./start-view.ts";
import type { Entry, Plan } from "./types.ts";
import {
  activeOf,
  addEntry,
  discardSession,
  finishSession,
  setValue,
  startSession,
  tickSet,
} from "./workout.ts";

const T0 = Date.UTC(2026, 11, 9, 17, 0);

const programPlan: Plan = {
  id: "pa",
  name: "Dzień A",
  program: "pr",
  items: [
    {
      exercise: "squat",
      sets: 3,
      reps: [6, 8],
      rest: 150,
      rpe: 7,
      weeks: [
        { sets: 3, rpe: 7 },
        { sets: 2, rpe: 6 },
      ],
    },
  ],
};

function phone() {
  const saved = fresh({ id: "p1", name: "Ola" });
  saved.plans.push(programPlan);
  saved.programs = [{ id: "pr", name: "Próbny", plans: ["pa"], weeks: 2, deload: 2 }];
  return saved;
}

describe("starting a workout", () => {
  it("copies the plan's sets and targets", () => {
    const saved = phone();
    startSession(saved, saved.plans[0], T0);
    const active = activeOf(saved);
    expect(active).toMatchObject({
      person: "p1",
      plan: "a",
      name: "Trening A",
      start: T0,
      end: null,
    });
    expect(active?.entries.map((e) => e.sets.length)).toEqual([3, 3, 3, 3, 2]);
    expect(active?.entries[0].target).toMatchObject({ reps: [6, 8], rest: 180, rpe: 8 });
  });

  it("takes the sets and RPE of the program week, light in the light week", () => {
    const saved = phone();
    saved.follow.p1 = { program: "pr", from: 0, shift: 1 };
    const view = startView(saved);
    expect(view.shown.map((p) => p.id)).toEqual(["pa"]);
    expect(view.others.map((p) => p.id)).toEqual(["a", "b"]);
    expect(view.next).toBe("pa");
    startSession(saved, programPlan, T0, weekFor(view, programPlan));
    const active = activeOf(saved);
    expect(active?.week).toBe(2);
    expect(active?.entries[0].sets).toHaveLength(2);
    expect(active?.entries[0].target).toMatchObject({ rpe: 6, light: true });
    expect(weekFor(view, saved.plans[0])).toBeUndefined();
  });

  it("names an empty workout and offers the plan not done for the longest", () => {
    const saved = phone();
    saved.sessions.push({
      id: "x",
      person: "p1",
      plan: "a",
      name: "",
      start: 1,
      end: 2,
      entries: [],
    });
    expect(startView(saved).next).toBe("b");
    startSession(saved, null, T0);
    expect(activeOf(saved)).toMatchObject({ name: "Bez planu", plan: null, entries: [] });
  });
});

describe("logging sets", () => {
  it("fills empty fields from the hint on tick, and takes the tick off again", () => {
    const saved = phone();
    startSession(saved, null, T0);
    addEntry(saved, "squat", 2);
    const id = activeOf(saved)?.entries[0].id ?? "";
    expect(tickSet(saved, id, 0, { kg: 60, reps: 8 })).toBe(true);
    expect(activeOf(saved)?.entries[0].sets[0]).toEqual({ kg: 60, reps: 8, done: true });
    expect(tickSet(saved, id, 0, null)).toBe(false);
    expect(activeOf(saved)?.entries[0].sets[0].done).toBe(false);
  });

  it("refuses a tick without reps", () => {
    const saved = phone();
    startSession(saved, null, T0);
    addEntry(saved, "squat", 1);
    const id = activeOf(saved)?.entries[0].id ?? "";
    expect(tickSet(saved, id, 0, { kg: 60, reps: null })).toBe(false);
    setValue(saved, id, 0, "reps", 5);
    expect(tickSet(saved, id, 0, null)).toBe(true);
    expect(activeOf(saved)?.entries[0].sets[0]).toEqual({ kg: 0, reps: 5, done: true });
  });

  it("saves only ticked sets on finish, and nothing when none was ticked", () => {
    const saved = phone();
    startSession(saved, saved.plans[0], T0);
    expect(finishSession(saved, T0 + 60_000)).toBeNull();
    const id = activeOf(saved)?.entries[1].id ?? "";
    tickSet(saved, id, 0, { kg: 40, reps: 8 });
    const session = finishSession(saved, T0 + 3_600_000);
    expect(session?.entries).toHaveLength(1);
    expect(session?.entries[0].sets).toEqual([{ kg: 40, reps: 8, done: true }]);
    expect(saved.sessions).toHaveLength(1);
    expect(activeOf(saved)).toBeUndefined();
  });

  it("discards a running workout", () => {
    const saved = phone();
    startSession(saved, saved.plans[0], T0);
    discardSession(saved);
    expect(saved.active).toEqual({});
  });
});

describe("what the empty fields show", () => {
  const entry = (sets: Entry["sets"]): Entry => ({ id: "e", exercise: "squat", sets });
  const empty = { kg: null, reps: null, done: false };

  it("moves the proposal of the sets below by the kilos changed above", () => {
    const hints = [
      { kg: 60, reps: 8 },
      { kg: 60, reps: 8 },
    ];
    const ready = readyHints(entry([{ kg: 65, reps: null, done: false }, empty]), hints);
    expect(ready).toEqual([
      { kg: 60, reps: 8 },
      { kg: 65, reps: 8 },
    ]);
  });

  it("takes the set above when there is no weight to propose", () => {
    const hints = [
      { kg: null, reps: 6 },
      { kg: null, reps: 6 },
    ];
    const ready = readyHints(entry([{ kg: 40, reps: 7, done: true }, empty]), hints);
    expect(ready[1]).toEqual({ kg: 40, reps: 6 });
  });

  it("proposes from last time and says when the weight goes up", () => {
    const saved = fresh({ id: "p1", name: "Ola" });
    const sets = [8, 8, 8].map((reps) => ({ kg: 60, reps, done: true }));
    const exercise = "squat";
    saved.sessions.push({
      id: "s",
      person: "p1",
      plan: "a",
      name: "A",
      start: 1,
      end: 2,
      entries: [{ id: "old", exercise, sets }],
    });
    const now = entry([empty, empty, empty]);
    now.target = { reps: [6, 8] };
    const view = entryView(saved, now);
    expect(view.hints[0]).toEqual({ kg: 62.5, reps: 6 });
    expect(view.up).toBe("2,5 kg");
    expect(view.current).toBe(0);
  });

  it("steps by a plate, a rep or 5 seconds, never below zero", () => {
    expect(stepOf("dumbbell", "kg")).toBe(2);
    expect(stepOf("body", "kg")).toBe(2.5);
    expect(stepOf("timed", "reps")).toBe(5);
    expect(nudged(2, -2.5, "kg")).toBe(0);
    expect(nudged(0.1, 0.2, "kg")).toBe(0.3);
    expect(nudged(999, 1, "reps")).toBe(999);
  });
});
