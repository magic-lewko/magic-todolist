import { describe, expect, it } from "vitest";
import { readHousehold } from "./read.ts";
import { renameFromEdit, renamePerson } from "./rename.ts";
import { TAB } from "./schema.ts";
import { emptyHousehold } from "./test-kit.ts";
import { memoryWorkbook } from "./workbook.ts";

function book() {
  const tabs = emptyHousehold(["Mateusz", "Ania"]);
  tabs[TAB.tasks].push(
    ["t-1", "Kran", "Ania", "", "", "do zrobienia", "", "ania", ""],
    ["t-2", "Rachunki", "Mateusz", "", "", "do zrobienia", "", "Ania", ""],
    ["t-3", "Choinka", "razem", "", "", "do zrobienia", "", "", ""],
  );
  tabs[TAB.shopping].push(["s-1", "Mleko", "", "", "nie", "Ania"]);
  return memoryWorkbook(tabs);
}

describe("renaming a person in Ustawienia", () => {
  it("moves the name in every person column, and nothing else", () => {
    const workbook = book();
    expect(renamePerson(workbook, { from: "Ania", to: "Anna" })).toBe(4);
    const tasks = workbook.dump(TAB.tasks).slice(1);
    expect(tasks.map((row) => [row[2], row[7]])).toEqual([
      ["Anna", "Anna"],
      ["Mateusz", "Anna"],
      ["razem", ""],
    ]);
    expect(workbook.dump(TAB.shopping)[1][5]).toBe("Anna");
  });

  it("renames only a real change of a person's name", () => {
    const household = readHousehold(book());
    expect(renameFromEdit("osoba_2", "Ania", "Anna", household)).toEqual({
      from: "Ania",
      to: "Anna",
    });
    expect(renameFromEdit("tryb", "para", "solo", household)).toBeNull();
    expect(renameFromEdit("osoba_2", undefined, "Anna", household)).toBeNull();
    expect(renameFromEdit("osoba_2", "Ania", "ania", household)).toBeNull();
    expect(renameFromEdit("osoba_2", "Ania", "razem", household)).toBeNull();
    expect(renameFromEdit("osoba_2", "Ania", "Mateusz", household)).toBeNull();
  });
});
