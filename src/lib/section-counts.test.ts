import { describe, expect, it } from "vitest";
import { formatAmount, monthOf, monthSummary } from "./budget.ts";
import { demoSnapshot } from "./demo-data.ts";
import { sectionCounts } from "./section-counts.ts";
import type { Snapshot } from "./types.ts";

const day = "2026-12-08";

describe("section counts", () => {
  it("gives the demo numbers of the mockup", () => {
    const snapshot = demoSnapshot(day);
    const left = monthSummary(snapshot.expenses, snapshot.household.budget, monthOf(day));
    expect(sectionCounts(snapshot, day)).toEqual({
      dzis: "",
      zadania: "9 otwartych",
      zakupy: "7 rzeczy",
      kalendarz: "5 dziś",
      obowiazki: "2 czekają",
      budzet: formatAmount(left.limit - left.spent),
      trening: "",
      jedzonko: "",
    });
  });

  it("shows nothing for zero and uses the singular for one", () => {
    const base = demoSnapshot(day);
    const snapshot: Snapshot = {
      ...base,
      tasks: base.tasks.slice(0, 1).map((task) => ({ ...task, done: false })),
      shopping: [],
      events: [],
      chores: [],
    };
    const counts = sectionCounts(snapshot, day);
    expect(counts.zadania).toBe("1 otwarte");
    expect([counts.zakupy, counts.kalendarz, counts.obowiazki]).toEqual(["", "", ""]);
  });

  it("says how far over the limit, or how much was spent without limits", () => {
    const base = demoSnapshot(day);
    const over: Snapshot = {
      ...base,
      household: { ...base.household, budget: [{ category: "Jedzenie", limit: 1000 }] },
      expenses: [{ ...base.expenses[0], date: day, amount: 1500, category: "Jedzenie" }],
    };
    expect(sectionCounts(over, day).budzet).toBe(`ponad o ${formatAmount(500)}`);
    const none: Snapshot = { ...over, household: { ...over.household, budget: [] } };
    expect(sectionCounts(none, day).budzet).toBe(`wydano ${formatAmount(1500)}`);
    expect(sectionCounts({ ...none, expenses: [] }, day).budzet).toBe("");
  });
});
