import { DEFAULT_SECTIONS } from "./sections.ts";
import type { Household, Snapshot } from "./types.ts";

/** A snapshot as an older version of the app saved it: without the fields added since T2. */
export type SavedShape = Omit<Snapshot, "household" | "statuses" | "calendarReady"> & {
  household: Omit<Household, "sections"> & Partial<Pick<Household, "sections">>;
  statuses?: Snapshot["statuses"];
  calendarReady?: boolean;
};

/** Fills what an older saved snapshot lacks, so a phone updated offline can still show it. */
export function upgradeSnapshot(saved: SavedShape): Snapshot {
  return {
    ...saved,
    household: { ...saved.household, sections: saved.household.sections ?? [...DEFAULT_SECTIONS] },
    statuses: saved.statuses ?? [],
    calendarReady: saved.calendarReady ?? false,
  };
}
