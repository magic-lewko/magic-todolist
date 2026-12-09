import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET, formatBudget } from "../src/lib/budget.ts";
import { DEFAULT_SECTIONS } from "../src/lib/sections.ts";
import { fillSettings, prepareTabs } from "./prepare.ts";
import { readHousehold } from "./read.ts";
import { HEADERS, TAB } from "./schema.ts";
import { memoryAdmin } from "./test-kit.ts";
import { memoryWorkbook, type Raw } from "./workbook.ts";

/** A sheet made by "Przygotuj arkusz" of T2: no "wydarzenie", no "dzialy", and a column of their own. */
function sheetOfT2(): Record<string, Raw[][]> {
  const tasks = HEADERS[TAB.tasks].filter((column) => column !== "wydarzenie");
  return {
    [TAB.tasks]: [
      [...tasks, "notatki"],
      ["t-1", "Kran", "Ania", "", "", "do zrobienia", "", "", "", "pilne"],
    ],
    [TAB.shopping]: [[...HEADERS[TAB.shopping]]],
    [TAB.chores]: [[...HEADERS[TAB.chores]]],
    [TAB.history]: [
      [...HEADERS[TAB.history]],
      ["2026-12-01 10:00", "Ania", "dodano", "Zadania", "t-1", "z-1", ""],
    ],
    [TAB.settings]: [
      ["klucz", "wartosc", "zmieniono"],
      ["tryb", "solo", ""],
      ["osoba_1", "Mateusz", ""],
      ["osoba_2", "Ania", ""],
    ],
  };
}

function prepare(tabs: Record<string, Raw[][]>) {
  prepareTabs(memoryAdmin(tabs));
  const book = memoryWorkbook(tabs);
  fillSettings(book);
  return book;
}

describe("Przygotuj arkusz on a sheet that is already in use", () => {
  it("adds the missing columns at the end and keeps every row and column", () => {
    const book = prepare(sheetOfT2());
    expect(book.dump(TAB.tasks)).toEqual([
      [...HEADERS[TAB.tasks].filter((column) => column !== "wydarzenie"), "notatki", "wydarzenie"],
      ["t-1", "Kran", "Ania", "", "", "do zrobienia", "", "", "", "pilne"],
    ]);
    expect(book.dump(TAB.history)).toHaveLength(2);
  });

  it("makes a missing tab and adds the missing settings, keeping the values typed in", () => {
    const book = prepare(sheetOfT2());
    expect(book.dump(TAB.status)).toEqual([HEADERS[TAB.status]]);
    expect(book.dump(TAB.settings).slice(1)).toEqual([
      ["tryb", "solo", ""],
      ["osoba_1", "Mateusz", ""],
      ["osoba_2", "Ania", ""],
      ["dzialy", DEFAULT_SECTIONS.join(", "), ""],
      ["budzet", formatBudget(DEFAULT_BUDGET), ""],
    ]);
    expect(book.dump(TAB.expenses)).toEqual([HEADERS[TAB.expenses]]);
    expect(readHousehold(book)).toMatchObject({ mode: "solo", sections: [...DEFAULT_SECTIONS] });
  });

  it("changes nothing the second time", () => {
    const tabs = sheetOfT2();
    const first = prepare(tabs);
    const again = prepare(
      Object.fromEntries(Object.keys(tabs).map((name) => [name, first.dump(name)])),
    );
    for (const name of Object.keys(HEADERS)) expect(again.dump(name)).toEqual(first.dump(name));
  });

  it("writes the whole header into an empty new sheet", () => {
    const tabs: Record<string, Raw[][]> = { Arkusz1: [] };
    const book = prepare(tabs);
    for (const [name, header] of Object.entries(HEADERS))
      expect(book.dump(name)[0]).toEqual(header);
    expect(
      book
        .dump(TAB.settings)
        .slice(1)
        .map((row) => row[0]),
    ).toEqual(["tryb", "osoba_1", "osoba_2", "dzialy", "budzet"]);
  });
});
