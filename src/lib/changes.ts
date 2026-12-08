import type { Change, TableName, UpdateChange } from "./protocol.ts";
import type { Snapshot, Task } from "./types.ts";

/**
 * Changes made on the phone, shown at once on top of the last data from the sheet. The screen always
 * shows `overlay(sheet data, waiting changes)`, so a refresh from the sheet cannot hide a tick that
 * is still on its way.
 */

type Row = { id: string } & Record<string, unknown>;

function rowsOf(snapshot: Snapshot, table: TableName): Row[] {
  return snapshot[table] as unknown as Row[];
}

export function applyChange(snapshot: Snapshot, change: Change): Snapshot {
  const rows = rowsOf(snapshot, change.table);
  let next: Row[];
  if (change.action === "delete") next = rows.filter((row) => row.id !== change.rowId);
  else if (change.action === "create") {
    if (rows.some((row) => row.id === change.rowId)) return snapshot;
    next = [...rows, { ...change.values, id: change.rowId }];
  } else {
    next = rows.map((row) => (row.id === change.rowId ? { ...row, ...change.values } : row));
  }
  return { ...snapshot, [change.table]: next };
}

export function overlay(snapshot: Snapshot, changes: readonly Change[]): Snapshot {
  return changes.reduce(applyChange, snapshot);
}

export function toggleTask(task: Task, id: string, now: Date): UpdateChange {
  return {
    id,
    table: "tasks",
    rowId: task.id,
    action: "update",
    values: { done: !task.done },
    from: { done: task.done },
    at: now.toISOString(),
  };
}
