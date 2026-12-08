import type { Change, SheetTable } from "./protocol.ts";
import type { Mode, PersonStatus, Snapshot } from "./types.ts";

/**
 * Changes made on the phone, shown at once on top of the last data from the sheet. The screen always
 * shows `overlay(sheet data, waiting changes)`, so a refresh from the sheet cannot hide a tick that
 * is still on its way.
 */

type Row = { id: string } & Record<string, unknown>;

function applyToRows(rows: Row[], change: Change): Row[] {
  if (change.action === "delete") return rows.filter((row) => row.id !== change.rowId);
  if (change.action === "create") {
    if (rows.some((row) => row.id === change.rowId)) return rows;
    return [...rows, { ...change.values, id: change.rowId }];
  }
  return rows.map((row) => (row.id === change.rowId ? { ...row, ...change.values } : row));
}

function applyStatus(statuses: PersonStatus[], change: Change): PersonStatus[] {
  const others = statuses.filter((status) => status.person !== change.rowId);
  if (change.action !== "update") return others;
  const label = String(change.values.label ?? "");
  const until = String(change.values.until ?? "");
  return label === "" ? others : [...others, { person: change.rowId, label, until }];
}

export function applyChange(snapshot: Snapshot, change: Change): Snapshot {
  if (change.table === "status") {
    return { ...snapshot, statuses: applyStatus(snapshot.statuses, change) };
  }
  if (change.table === "settings") {
    if (change.action !== "update" || change.rowId !== "mode") return snapshot;
    const mode: Mode = change.values.mode === "solo" ? "solo" : "duo";
    return { ...snapshot, household: { ...snapshot.household, mode } };
  }
  const table: SheetTable | "events" = change.table;
  const rows = snapshot[table] as unknown as Row[];
  const next = applyToRows(rows, change);
  return next === rows ? snapshot : { ...snapshot, [table]: next };
}

export function overlay(snapshot: Snapshot, changes: readonly Change[]): Snapshot {
  return changes.reduce(applyChange, snapshot);
}
