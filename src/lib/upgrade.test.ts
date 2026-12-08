import { describe, expect, it } from "vitest";
import { DEFAULT_SECTIONS } from "./sections.ts";
import { upgradeSnapshot, type SavedShape } from "./upgrade.ts";

const t2Saved: SavedShape = {
  household: {
    mode: "duo",
    people: [
      { id: "p1", name: "Mateusz" },
      { id: "p2", name: "Ania" },
    ],
  },
  me: "p1",
  tasks: [],
  shopping: [],
  chores: [],
  events: [],
};

describe("upgradeSnapshot", () => {
  it("gives a snapshot saved by T2 the departments, statuses and calendar flag", () => {
    const snapshot = upgradeSnapshot(t2Saved);
    expect(snapshot.household.sections).toEqual(DEFAULT_SECTIONS);
    expect(snapshot.statuses).toEqual([]);
    expect(snapshot.calendarReady).toBe(false);
    expect(snapshot.household.people).toEqual(t2Saved.household.people);
  });

  it("keeps the fields a new snapshot already has", () => {
    const saved: SavedShape = {
      ...t2Saved,
      household: { ...t2Saved.household, sections: ["Chemia"] },
      statuses: [{ person: "p2", label: "Na zakupach", until: "2026-12-08 15:00" }],
      calendarReady: true,
    };
    const snapshot = upgradeSnapshot(saved);
    expect(snapshot.household.sections).toEqual(["Chemia"]);
    expect(snapshot.statuses).toEqual(saved.statuses);
    expect(snapshot.calendarReady).toBe(true);
  });
});
