import { DEFAULT_BUDGET } from "./budget.ts";
import { DEFAULT_SECTIONS } from "./sections.ts";
import type { Household, Snapshot } from "./types.ts";

/** A snapshot as an older version of the app saved it: without the fields added since T2. */
export type SavedShape = Omit<Snapshot, "household" | "statuses" | "calendarReady" | "expenses"> & {
  household: Omit<Household, "sections" | "budget"> &
    Partial<Pick<Household, "sections" | "budget">>;
  statuses?: Snapshot["statuses"];
  calendarReady?: boolean;
  expenses?: Snapshot["expenses"];
};

/** Fills what an older saved snapshot lacks, so a phone updated offline can still show it. */
export function upgradeSnapshot(saved: SavedShape): Snapshot {
  return {
    ...saved,
    household: {
      ...saved.household,
      sections: saved.household.sections ?? [...DEFAULT_SECTIONS],
      budget: saved.household.budget ?? DEFAULT_BUDGET.map((line) => ({ ...line })),
    },
    statuses: saved.statuses ?? [],
    expenses: saved.expenses ?? [],
    calendarReady: saved.calendarReady ?? false,
  };
}
