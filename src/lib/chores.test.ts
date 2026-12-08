import { describe, expect, it } from "vitest";
import { choreDone } from "./actions.ts";
import { applyChange } from "./changes.ts";
import {
  choreList,
  choresForToday,
  choresSubtitle,
  dueLabel,
  everyLabel,
  validEveryDays,
  progress,
  turnLabel,
} from "./chores.ts";
import { demoSnapshot } from "./demo-data.ts";
import type { Chore, Snapshot } from "./types.ts";

const DAY = "2026-12-08";
const STAMP = { id: "z-1", at: "2026-12-08T13:20:00.000Z" };

function chore(extra: Partial<Chore>): Chore {
  return {
    id: "c-x",
    name: "Coś",
    everyDays: 7,
    lastDone: "2026-12-01",
    lastBy: "p2",
    nextTurn: "p1",
    ...extra,
  };
}

const solo = (snapshot: Snapshot): Snapshot => ({
  ...snapshot,
  household: { ...snapshot.household, mode: "solo" },
});

describe("order and due", () => {
  it("sorts the most urgent first and keeps the sheet order when equal", () => {
    expect(choreList(demoSnapshot(DAY), DAY).map((item) => item.id)).toEqual([
      "c-305",
      "c-301",
      "c-302",
      "c-304",
      "c-303",
      "c-306",
    ]);
  });

  it("lists for today only what is due today or late, never done included", () => {
    const snapshot = demoSnapshot(DAY);
    snapshot.chores.push(chore({ id: "c-new", lastDone: null, lastBy: null }));
    expect(choresForToday(snapshot, DAY).map((item) => item.id)).toEqual([
      "c-305",
      "c-301",
      "c-new",
    ]);
  });

  it("names the due day", () => {
    const label = (lastDone: string | null) => dueLabel(chore({ lastDone }), DAY);
    expect(label("2026-11-29")).toEqual({ text: "Zaległe 2 dni", late: true });
    expect(label("2026-11-30")).toEqual({ text: "Zaległe 1 dzień", late: true });
    expect(label("2026-12-01")).toEqual({ text: "Dziś", late: false });
    expect(label(null)).toEqual({ text: "Dziś", late: false });
    expect(label("2026-12-02")).toEqual({ text: "Jutro", late: false });
    expect(label("2026-12-04")).toEqual({ text: "Za 3 dni", late: false });
  });

  it("names the interval", () => {
    expect([1, 7, 14, 30, 3].map(everyLabel)).toEqual([
      "codziennie",
      "co tydzień",
      "co 2 tygodnie",
      "co miesiąc",
      "co 3 dni",
    ]);
  });
});

describe("turn and bar", () => {
  it("says whose turn it is, nothing when alone", () => {
    const snapshot = demoSnapshot(DAY);
    expect(turnLabel(chore({ nextTurn: "p1" }), snapshot)).toBe("kolej: Twoja");
    expect(turnLabel(chore({ nextTurn: "p2" }), snapshot)).toBe("kolej: Kuba");
    expect(turnLabel(chore({ nextTurn: null }), snapshot)).toBeNull();
    expect(turnLabel(chore({ nextTurn: "p2" }), solo(snapshot))).toBeNull();
  });

  it("fills the bar with the days passed, 4 to 100 percent, coloured by the due day", () => {
    expect(progress(chore({ lastDone: "2026-12-08" }), DAY)).toEqual({ width: 4, tone: "ok" });
    expect(progress(chore({ lastDone: "2026-12-04" }), DAY).tone).toBe("ok");
    expect(progress(chore({ lastDone: "2026-12-02" }), DAY).tone).toBe("soon");
    expect(progress(chore({ lastDone: "2026-12-01" }), DAY)).toEqual({ width: 100, tone: "soon" });
    expect(progress(chore({ lastDone: "2026-11-01" }), DAY)).toEqual({ width: 100, tone: "late" });
    expect(progress(chore({ lastDone: null }), DAY)).toEqual({ width: 100, tone: "soon" });
    expect(progress(chore({ lastDone: "2026-12-05", everyDays: 6 }), DAY).width).toBe(50);
  });
});

describe("header", () => {
  it("counts my turns within 2 days", () => {
    expect(choresSubtitle(demoSnapshot(DAY), DAY)).toBe("Twoja kolej: 3 w ciągu 2 dni");
    const calm = { ...demoSnapshot(DAY), chores: [chore({ nextTurn: "p2" })] };
    expect(choresSubtitle(calm, DAY)).toBe("Nic pilnego po Twojej stronie");
  });

  it("counts every chore within 2 days when alone", () => {
    expect(choresSubtitle(solo(demoSnapshot(DAY)), DAY)).toBe("W ciągu 2 dni: 5");
    const calm = solo({ ...demoSnapshot(DAY), chores: [chore({ lastDone: DAY })] });
    expect(choresSubtitle(calm, DAY)).toBe("Nic pilnego");
  });

  it("drops by one after 'Zrobione' on my chore", () => {
    const snapshot = demoSnapshot(DAY);
    const trash = snapshot.chores.find((item) => item.id === "c-301") as Chore;
    const change = choreDone(trash, snapshot, DAY, STAMP);
    if (!change) throw new Error("no change");
    const after = applyChange(snapshot, change);
    expect(choresSubtitle(after, DAY)).toBe("Twoja kolej: 2 w ciągu 2 dni");
    expect(
      choreList(after, DAY)
        .map((item) => item.id)
        .indexOf("c-301"),
    ).toBe(4);
  });
});

describe("form", () => {
  it("accepts whole days from 1 to 365", () => {
    expect(validEveryDays(10)).toBe(10);
    expect(validEveryDays(1)).toBe(1);
    expect(validEveryDays(365)).toBe(365);
    expect(validEveryDays(0)).toBeNull();
    expect(validEveryDays(366)).toBeNull();
    expect(validEveryDays(2.5)).toBeNull();
    expect(validEveryDays(Number.NaN)).toBeNull();
    expect(validEveryDays(null)).toBeNull();
    expect(validEveryDays(undefined)).toBeNull();
    expect(validEveryDays(-3)).toBeNull();
  });
});
