import { describe, expect, it } from "vitest";
import { clock, greeting, shopCard, tasksForToday } from "./day-view.ts";
import { demoSnapshot } from "./demo-data.ts";
import type { Snapshot } from "./types.ts";

const DAY = "2026-12-08";

describe("greeting and clock", () => {
  it("says good evening from 18:00", () => {
    expect(greeting(new Date(2026, 11, 8, 17, 59))).toBe("Dzień dobry");
    expect(greeting(new Date(2026, 11, 8, 18, 0))).toBe("Dobry wieczór");
    expect(greeting(new Date(2026, 11, 8, 5, 0))).toBe("Dzień dobry");
  });

  it("writes the time with two digits", () => {
    expect(clock(new Date(2026, 11, 8, 9, 5))).toBe("09:05");
  });
});

describe("Na dziś", () => {
  it("lists open tasks of both people due today or late, the oldest first", () => {
    expect(tasksForToday(demoSnapshot(DAY), DAY).map((task) => task.id)).toEqual([
      "t-101",
      "t-103",
      "t-102",
    ]);
  });
});

describe("shopping card", () => {
  const withItems = (names: string[], bought = false): Snapshot => ({
    ...demoSnapshot(DAY),
    shopping: names.map((name, index) => ({
      id: `s-${index}`,
      name,
      quantity: "",
      section: "Inne",
      bought,
      addedBy: "p1",
    })),
  });

  it("counts what is left and names the first four", () => {
    expect(shopCard(demoSnapshot(DAY))).toEqual({
      title: "7 rzeczy do kupienia",
      line: "Pomidory, Banany, Chleb żytni, Mleko i więcej",
    });
    expect(shopCard(withItems(["Ser"]))).toEqual({ title: "1 rzecz do kupienia", line: "Ser" });
    expect(shopCard(withItems(["A", "B", "C", "D"])).line).toBe("A, B, C, D");
  });

  it("says the list is empty when everything is bought", () => {
    expect(shopCard(withItems(["Ser"], true))).toEqual({
      title: "Lista zakupów jest pusta",
      line: "Dodaj produkt w zakładce Zakupy",
    });
  });
});
