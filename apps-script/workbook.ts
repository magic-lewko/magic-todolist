/**
 * The sheet as the script logic sees it. The Google version is in google.ts, the memory version below
 * runs the same logic in Vitest and in the fake script of the e2e tests.
 */

export type Raw = string | number | boolean | Date | null;

/** One tab: row 1 is the header, `rows()` starts at row 2. Row numbers below index `rows()`. */
export interface Tab {
  readonly header: string[];
  rows(): Raw[][];
  tail(count: number): Raw[][];
  setCell(row: number, column: number, value: Raw): void;
  append(values: Raw[]): void;
  deleteRow(row: number): void;
}

export interface Workbook {
  tab(name: string): Tab | null;
}

const FORCED_TEXT = /^'(?=[=+\-@])/;

/** Sheets hides the apostrophe that keeps "=..." as text; the memory sheet does the same. */
function asStored(value: Raw): Raw {
  return typeof value === "string" ? value.replace(FORCED_TEXT, "") : value;
}

function memoryTab(grid: Raw[][]): Tab {
  const header = (grid[0] ?? []).map((cell) => String(cell ?? "").trim());
  const rows = grid.slice(1);
  return {
    header,
    rows: () => rows,
    tail: (count) => rows.slice(-count),
    setCell(row, column, value) {
      while (rows[row].length <= column) rows[row].push("");
      rows[row][column] = asStored(value);
    },
    append(values) {
      rows.push(values.map(asStored));
    },
    deleteRow(row) {
      rows.splice(row, 1);
    },
  };
}

export interface MemoryWorkbook extends Workbook {
  dump(name: string): Raw[][];
}

/** A sheet in memory: `{ Zadania: [["id", "tytul"], ["t-1", "Kran"]] }`. */
export function memoryWorkbook(tabs: Record<string, Raw[][]>): MemoryWorkbook {
  const opened = new Map<string, Tab>();
  return {
    tab(name) {
      if (!(name in tabs)) return null;
      if (!opened.has(name)) opened.set(name, memoryTab(tabs[name]));
      return opened.get(name) ?? null;
    },
    dump(name) {
      const tab = this.tab(name);
      return tab ? [tab.header, ...tab.rows()] : [];
    },
  };
}
