import type {
  CellValue,
  Change,
  CreateChange,
  DeleteChange,
  FieldValues,
  UpdateChange,
} from "../src/lib/protocol.ts";
import type { Person } from "../src/lib/types.ts";
import { InvalidValue, type Context } from "./codecs.ts";
import { changedLater, remember, writeHistory, type HistoryEntry, type Past } from "./history.ts";
import { columnIndex, findRow, rowItem } from "./read.ts";
import { TABLES, type TableSpec } from "./schema.ts";
import type { Raw, Tab, Workbook } from "./workbook.ts";

/** Applying the phone's changes to the sheet. Runs under the script lock (core.ts). */

export type Outcome = "applied" | "skipped" | "conflict";

export interface ApplyOutcome {
  applied: string[];
  skipped: string[];
  conflicts: string[];
}

interface Run {
  book: Workbook;
  context: Context;
  me: Person;
  stamp: string;
  history: HistoryEntry[];
  past: Past;
}

const same = (a: CellValue | undefined, b: CellValue | undefined) => (a ?? null) === (b ?? null);

const ACTIONS: Record<string, [string, string]> = {
  done: ["zrobione", "przywrócone"],
  bought: ["kupione", "odznaczone"],
};

function describe(spec: TableSpec, values: FieldValues): string {
  const names = Object.keys(values);
  const pair = names.length === 1 ? ACTIONS[names[0]] : undefined;
  if (pair) return values[names[0]] ? pair[0] : pair[1];
  return `zmieniono: ${names.map((name) => spec.fields[name].column).join(", ")}`;
}

function encode(spec: TableSpec, values: FieldValues, context: Context): Map<string, Raw> {
  const cells = new Map<string, Raw>();
  for (const [name, value] of Object.entries(values)) {
    const field = spec.fields[name];
    if (!field?.write) throw new InvalidValue(`read-only field ${name}`);
    cells.set(field.column, field.write(value, context));
  }
  return cells;
}

function stampCells(spec: TableSpec, run: Run, created: boolean): Map<string, Raw> {
  const cells = new Map<string, Raw>();
  if (spec.changedBy) cells.set(spec.changedBy, run.me.name);
  if (spec.changedAt) cells.set(spec.changedAt, run.stamp);
  if (created && spec.addedBy) cells.set(spec.addedBy, run.me.name);
  return cells;
}

function log(run: Run, spec: TableSpec, change: Change, action: string, fields: string[] = []) {
  const entry: HistoryEntry = {
    at: run.stamp,
    who: run.me.name,
    action,
    tab: spec.tab,
    rowId: change.rowId,
    changeId: change.id,
    fields,
  };
  run.history.push(entry);
  remember(run.past, entry);
}

const columnsOf = (spec: TableSpec, values: FieldValues) =>
  Object.keys(values).map((name) => spec.fields[name].column);

function create(run: Run, spec: TableSpec, tab: Tab, change: CreateChange): Outcome {
  if (findRow(tab, change.rowId) === -1) {
    const cells = new Map([
      ...encode(spec, change.values, run.context),
      ...stampCells(spec, run, true),
    ]);
    cells.set("id", change.rowId);
    tab.append(tab.header.map((name) => cells.get(name) ?? ""));
  }
  log(run, spec, change, "dodano", columnsOf(spec, change.values));
  return "applied";
}

function changedFields(
  run: Run,
  spec: TableSpec,
  current: Record<string, CellValue>,
  change: UpdateChange,
) {
  const changed: FieldValues = {};
  let conflict = false;
  for (const [name, value] of Object.entries(change.values)) {
    if (same(current[name], value)) continue;
    const unseen = name in change.from && !same(current[name], change.from[name]);
    const newer = changedLater(
      run.past,
      spec.tab,
      change.rowId,
      spec.fields[name].column,
      run.stamp,
    );
    if (unseen || newer) conflict = true;
    changed[name] = value;
  }
  return { changed, conflict };
}

function update(run: Run, spec: TableSpec, tab: Tab, change: UpdateChange): Outcome {
  const row = findRow(tab, change.rowId);
  if (row === -1) return "skipped";
  const cells = encode(spec, change.values, run.context);
  const columns = columnIndex(tab);
  if ([...cells.keys()].some((column) => !columns.has(column))) return "skipped";
  const current = rowItem(spec, tab, tab.rows()[row], run.context);
  const { changed, conflict } = changedFields(run, spec, current, change);
  if (conflict) {
    log(run, spec, change, `konflikt: ${describe(spec, change.values)}`);
    return "conflict";
  }
  if (Object.keys(changed).length > 0) {
    const writes = new Map([
      ...encode(spec, changed, run.context),
      ...stampCells(spec, run, false),
    ]);
    for (const [column, value] of writes) {
      const index = columns.get(column);
      if (index !== undefined) tab.setCell(row, index, value);
    }
  }
  log(run, spec, change, describe(spec, change.values), columnsOf(spec, changed));
  return "applied";
}

function remove(run: Run, spec: TableSpec, tab: Tab, change: DeleteChange): Outcome {
  const row = findRow(tab, change.rowId);
  if (row !== -1) tab.deleteRow(row);
  log(run, spec, change, "usunięto");
  return "applied";
}

function applyOne(run: Run, change: Change): Outcome {
  const spec = TABLES[change.table];
  const tab = run.book.tab(spec.tab);
  if (!tab || !columnIndex(tab).has("id")) return "skipped";
  try {
    if (change.action === "create") return create(run, spec, tab, change);
    if (change.action === "update") return update(run, spec, tab, change);
    return remove(run, spec, tab, change);
  } catch (error) {
    if (error instanceof InvalidValue) return "skipped";
    throw error;
  }
}

export function applyChanges(
  book: Workbook,
  context: Context,
  me: Person,
  changes: Change[],
  past: Past,
): ApplyOutcome {
  const outcome: ApplyOutcome = { applied: [], skipped: [], conflicts: [] };
  const history: HistoryEntry[] = [];
  for (const change of changes) {
    if (past.seen.has(change.id)) {
      outcome.applied.push(change.id);
      continue;
    }
    const local = context.local(new Date(change.at));
    const run: Run = { book, context, me, stamp: `${local.date} ${local.time}`, history, past };
    const result = applyOne(run, change);
    if (result === "applied") outcome.applied.push(change.id);
    else if (result === "skipped") outcome.skipped.push(change.id);
    else outcome.conflicts.push(change.id);
    past.seen.add(change.id);
  }
  writeHistory(book, history);
  return outcome;
}
