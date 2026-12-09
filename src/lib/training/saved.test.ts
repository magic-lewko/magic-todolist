import { describe, expect, it } from "vitest";
import { DEFAULT_PLANS, DEFAULT_REST } from "./data/exercises.ts";
import { addPlan } from "./plans-edit.ts";
import { backupName, backupText, fresh, read, restore, untouchedPlans } from "./saved.ts";

const START = Date.UTC(2026, 10, 3, 17, 0);

/** A backup as the portfolio Trening wrote it: random person id, times in ms. */
function portfolioBackup(): Record<string, unknown> {
  const squat = {
    id: "e1",
    exercise: "squat",
    sets: [{ kg: 60, reps: 8, done: true }],
    target: { reps: [6, 8], rest: 180, rpe: 8 },
  };
  const finished = (id: string, person: string) => ({
    id,
    person,
    plan: "a",
    name: "Trening A",
    start: START,
    end: START + 3_600_000,
    entries: [squat],
  });
  return {
    app: "trening",
    version: 1,
    exported: "2026-11-03T18:00:00.000Z",
    data: {
      people: [{ id: "k3j9x", name: "" }],
      person: "k3j9x",
      own: [{ id: "own-ab12", name: "Wiosłowanie T" }, { id: 7 }],
      plans: [...DEFAULT_PLANS, { id: "broken" }],
      sessions: [
        finished("s1", "k3j9x"),
        finished("ghost", "nobody"),
        { ...finished("open", "k3j9x"), end: null },
        { id: "no-start", person: "k3j9x" },
      ],
      active: {
        k3j9x: { ...finished("run", "k3j9x"), end: START + 5 },
        nobody: finished("other", "nobody"),
      },
      rest: 75,
      programs: [{ id: "pr", name: "Próbny", plans: ["a"], weeks: 4, deload: 4 }],
      follow: { k3j9x: { program: "pr", from: START, shift: 1.6 }, nobody: { program: "pr" } },
    },
  };
}

describe("reading a portfolio backup", () => {
  const saved = restore(JSON.stringify(portfolioBackup()));

  it("keeps the person, the finished workouts and the running one", () => {
    expect(saved?.people).toEqual([{ id: "k3j9x", name: "" }]);
    expect(saved?.person).toBe("k3j9x");
    expect(saved?.sessions.map((s) => s.id)).toEqual(["s1"]);
    expect(saved?.sessions[0].entries[0].target).toEqual({
      reps: [6, 8],
      rest: 180,
      rpe: 8,
      light: undefined,
      note: undefined,
    });
    expect(Object.keys(saved?.active ?? {})).toEqual(["k3j9x"]);
    expect(saved?.active.k3j9x.end).toBeNull();
  });

  it("drops what is broken and falls back to a sound rest", () => {
    expect(saved?.own).toEqual([{ id: "own-ab12", name: "Wiosłowanie T" }]);
    expect(saved?.plans.map((p) => p.id)).toEqual(["a", "b"]);
    expect(saved?.rest).toBe(DEFAULT_REST);
  });

  it("keeps the program followed, with whole weeks of shift", () => {
    expect(saved?.follow).toEqual({ k3j9x: { program: "pr", from: START, shift: 2 } });
  });

  it("forgets a followed program that is not there", () => {
    const raw = portfolioBackup();
    (raw.data as Record<string, unknown>).programs = [];
    expect(restore(JSON.stringify(raw))?.follow).toEqual({});
  });
});

describe("refusing files that are not a Trening backup", () => {
  it("says no to broken JSON, another app and data without people", () => {
    expect(restore("{not json")).toBeNull();
    expect(restore(JSON.stringify({ ...portfolioBackup(), app: "fiszki" }))).toBeNull();
    expect(restore(JSON.stringify({ app: "trening", data: { people: [] } }))).toBeNull();
    expect(restore(JSON.stringify({ app: "trening", kind: "programs", programs: [] }))).toBeNull();
    expect(read([])).toBeNull();
  });
});

describe("writing a backup", () => {
  it("writes the same envelope and reads back the same data", () => {
    const saved = restore(JSON.stringify(portfolioBackup()));
    if (!saved) throw new Error("no backup");
    const now = new Date(2026, 11, 9, 8, 30);
    const text = backupText(saved, now);
    expect(JSON.parse(text)).toMatchObject({ app: "trening", version: 1 });
    expect(restore(text)).toEqual(saved);
    expect(backupName(now)).toBe("trening-2026-12-09.json");
  });
});

describe("a new phone", () => {
  it("trains as its household person with the two default plans", () => {
    const saved = fresh({ id: "p1", name: "Ola" });
    expect(saved.people).toEqual([{ id: "p1", name: "Ola" }]);
    expect(saved.person).toBe("p1");
    expect(saved.plans.map((p) => p.name)).toEqual(["Trening A", "Trening B"]);
    expect(saved.plans).not.toBe(DEFAULT_PLANS);
  });

  it("tells untouched plans from changed ones, also after a save", () => {
    const saved = fresh({ id: "p1", name: "Ola" });
    const reloaded = read(JSON.parse(JSON.stringify(saved)));
    expect(untouchedPlans(saved.plans, saved.programs)).toBe(true);
    expect(reloaded && untouchedPlans(reloaded.plans, reloaded.programs)).toBe(true);
    addPlan(saved, "Plan 3");
    expect(untouchedPlans(saved.plans, saved.programs)).toBe(false);
    const programs = [{ id: "x", name: "X", plans: [], weeks: 1 }];
    expect(untouchedPlans(DEFAULT_PLANS, programs)).toBe(false);
  });
});
