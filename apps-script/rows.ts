import type {
  CellValue,
  Change,
  CreateChange,
  DeleteChange,
  FieldValues,
  SheetTable,
  UpdateChange,
} from "../src/lib/protocol.ts";
import type { Context } from "./codecs.ts";
import { changedLater } from "./history.ts";
import { columnIndex, findRow, rowItem } from "./read.ts";
import { logChange, type Outcome, type Run } from "./run.ts";
import { TABLES, type TableSpec } from "./schema.ts";
import type { Raw, Tab } from "./workbook.ts";

/** Rows of Zadania, Zakupy and Obowiązki: create, update and delete with the conflict rule of T2. */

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

/** Only fields the phone may write. The app also sends what it shows (changedBy, addedBy, ...). */
function writable(spec: TableSpec, values: FieldValues): FieldValues {
  const own = (name: string) => Object.prototype.hasOwnProperty.call(spec.fields, name);
  return Object.fromEntries(
    Object.entries(values).filter(([name]) => own(name) && spec.fields[name].write),
  );
}

function encode(spec: TableSpec, values: FieldValues, context: Context): Map<string, Raw> {
  const cells = new Map<string, Raw>();
  for (const [name, value] of Object.entries(values)) {
    const write = spec.fields[name].write;
    if (write) cells.set(spec.fields[name].column, write(value, context));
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

const columnsOf = (spec: TableSpec, values: FieldValues) =>
  Object.keys(values).map((name) => spec.fields[name].column);

function derivedCells(spec: TableSpec, tab: Tab, row: Raw[], context: Context) {
  if (!spec.derived) return [];
  const cells = spec.derived.cells(rowItem(spec, tab, row, context));
  const columns = columnIndex(tab);
  return Object.entries(cells).flatMap(([column, value]) => {
    const index = columns.get(column);
    return index === undefined ? [] : [{ index, value }];
  });
}

function create(run: Run, spec: TableSpec, tab: Tab, change: CreateChange): Outcome {
  const values = writable(spec, change.values);
  if (findRow(tab, change.rowId) === -1) {
    const cells = new Map([...encode(spec, values, run.context), ...stampCells(spec, run, true)]);
    cells.set("id", change.rowId);
    const row: Raw[] = tab.header.map((name) => cells.get(name) ?? "");
    for (const { index, value } of derivedCells(spec, tab, row, run.context)) row[index] = value;
    tab.append(row);
  }
  logChange(run, spec.tab, change, "dodano", columnsOf(spec, values));
  return "applied";
}

/** A field conflicts when the sheet no longer has the value the phone saw, or changed after. */
function conflicts(
  run: Run,
  spec: TableSpec,
  rowId: string,
  name: string,
  now: CellValue,
  seen: CellValue,
) {
  const column = spec.fields[name].column;
  return !same(now, seen) || changedLater(run.past, spec.tab, rowId, column, run.stamp);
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
    const seen = name in change.from ? change.from[name] : current[name];
    if (conflicts(run, spec, change.rowId, name, current[name], seen)) conflict = true;
    changed[name] = value;
  }
  return { changed, conflict };
}

function writeCells(tab: Tab, row: number, writes: Map<string, Raw>): void {
  const columns = columnIndex(tab);
  for (const [column, value] of writes) {
    const index = columns.get(column);
    if (index !== undefined) tab.setCell(row, index, value);
  }
}

function writeDerived(spec: TableSpec, tab: Tab, row: number, run: Run, changed: FieldValues) {
  if (!spec.derived?.from.some((name) => name in changed)) return;
  for (const { index, value } of derivedCells(spec, tab, tab.rows()[row], run.context)) {
    if (tab.rows()[row][index] !== value) tab.setCell(row, index, value);
  }
}

function update(run: Run, spec: TableSpec, tab: Tab, change: UpdateChange): Outcome {
  const row = findRow(tab, change.rowId);
  const values = writable(spec, change.values);
  if (row === -1 || Object.keys(values).length === 0) return "skipped";
  const cells = encode(spec, values, run.context);
  const columns = columnIndex(tab);
  if ([...cells.keys()].some((column) => !columns.has(column))) return "skipped";
  const current = rowItem(spec, tab, tab.rows()[row], run.context);
  const { changed, conflict } = changedFields(run, spec, current, { ...change, values });
  if (conflict) {
    logChange(run, spec.tab, change, `konflikt: ${describe(spec, values)}`);
    return "conflict";
  }
  if (Object.keys(changed).length > 0) {
    writeCells(
      tab,
      row,
      new Map([...encode(spec, changed, run.context), ...stampCells(spec, run, false)]),
    );
    writeDerived(spec, tab, row, run, changed);
  }
  logChange(run, spec.tab, change, describe(spec, values), columnsOf(spec, changed));
  return "applied";
}

/** With `from`, a row the other person changed meanwhile stays ("Wyczyść kupione"). */
function remove(run: Run, spec: TableSpec, tab: Tab, change: DeleteChange): Outcome {
  const row = findRow(tab, change.rowId);
  if (row !== -1 && change.from) {
    const current = rowItem(spec, tab, tab.rows()[row], run.context);
    const from = writable(spec, change.from);
    const names = Object.keys(from);
    if (names.some((name) => conflicts(run, spec, change.rowId, name, current[name], from[name]))) {
      logChange(run, spec.tab, change, "konflikt: usunięto");
      return "conflict";
    }
  }
  if (row !== -1) tab.deleteRow(row);
  logChange(run, spec.tab, change, "usunięto");
  return "applied";
}

export function applyRow(run: Run, change: Change): Outcome {
  const spec = TABLES[change.table as SheetTable];
  const tab = run.book.tab(spec.tab);
  if (!tab || !columnIndex(tab).has("id")) return "skipped";
  if (change.action === "create") return create(run, spec, tab, change);
  if (change.action === "update") return update(run, spec, tab, change);
  return remove(run, spec, tab, change);
}
