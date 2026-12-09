import { describe, expect, it } from "vitest";
import {
  amountText,
  DEFAULT_BUDGET,
  expenseDays,
  formatAmount,
  formatBudget,
  leftText,
  monthSummary,
  monthTitle,
  parseAmount,
  parseBudget,
  share,
  shiftMonth,
} from "./budget.ts";
import { applyChange } from "./changes.ts";
import { demoSnapshot } from "./demo-data.ts";
import type { Expense } from "./types.ts";

const NBSP = String.fromCharCode(160);
const spaced = (text: string) => text.replaceAll(" ", NBSP);

const expense = (id: string, date: string, amount: number, category: string, paidBy = "p1") =>
  ({ id, date, amount, category, note: "", paidBy, addedBy: paidBy }) satisfies Expense;

describe("amounts", () => {
  it("reads what people type, in grosze", () => {
    expect(parseAmount("45")).toBe(4500);
    expect(parseAmount("45,9")).toBe(4590);
    expect(parseAmount("45.90")).toBe(4590);
    expect(parseAmount(" 1 234,50 zł ")).toBe(123_450);
    expect(parseAmount(`2${NBSP}000`)).toBe(200_000);
  });

  it("refuses what is not a positive amount", () => {
    for (const text of ["", "0", "0,00", "-5", "abc", "4,567", "1.234,50", "99999999"]) {
      expect(parseAmount(text)).toBeNull();
    }
  });

  it("writes the sheet form and the screen form", () => {
    expect(amountText(4590)).toBe("45,90");
    expect(amountText(2000)).toBe("20");
    expect(amountText(5)).toBe("0,05");
    expect(formatAmount(459_000)).toBe(spaced("4 590 zł"));
    expect(formatAmount(4590)).toBe(spaced("45,90 zł"));
    expect(formatAmount(123_456_789)).toBe(spaced("1 234 567,89 zł"));
  });
});

describe("months", () => {
  it("moves across the year", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-05", -17)).toBe("2024-12");
    expect(monthTitle("2026-12")).toBe("Grudzień 2026");
  });
});

describe("limits in Ustawienia", () => {
  it("reads names with spaces, missing limits and złote", () => {
    expect(parseBudget("Jedzenie 2000, Jedzenie na mieście 300 zł; Prezenty\nDom 1 500")).toEqual([
      { category: "Jedzenie", limit: 200_000 },
      { category: "Jedzenie na mieście", limit: 30_000 },
      { category: "Prezenty", limit: 0 },
      { category: "Dom", limit: 150_000 },
    ]);
  });

  it("keeps the first of two rows with the same name, and the default list when empty", () => {
    expect(parseBudget("Dom 100, Dom 200")).toEqual([{ category: "Dom", limit: 10_000 }]);
    expect(parseBudget(" , ")).toEqual(DEFAULT_BUDGET);
  });

  it("writes back what it reads", () => {
    const text = "Jedzenie 2000, Prezenty, Dom 1500";
    expect(formatBudget(parseBudget(text))).toBe(text);
  });
});

describe("a month at a glance", () => {
  const limits = [
    { category: "Jedzenie", limit: 100_000 },
    { category: "Dom", limit: 20_000 },
  ];
  const list = [
    expense("w-1", "2026-12-01", 30_000, "Jedzenie"),
    expense("w-2", "2026-12-05", 25_000, "Dom", "p2"),
    expense("w-3", "2026-11-30", 99_000, "Jedzenie"),
    expense("w-4", "2026-12-05", 1_000, "Prezenty", "p2"),
    expense("w-5", "2026-12-01", 2_000, "Jedzenie"),
  ];

  it("sums only the month, limits first and unknown categories after", () => {
    const summary = monthSummary(list, limits, "2026-12");
    expect(summary.spent).toBe(58_000);
    expect(summary.limit).toBe(120_000);
    expect(summary.categories).toEqual([
      { category: "Jedzenie", spent: 32_000, limit: 100_000 },
      { category: "Dom", spent: 25_000, limit: 20_000 },
      { category: "Prezenty", spent: 1_000, limit: 0 },
    ]);
    expect(summary.byPerson).toEqual([
      { person: "p2", spent: 26_000 },
      { person: "p1", spent: 32_000 },
    ]);
  });

  it("lists the newest day first and on one day the last added first", () => {
    const days = expenseDays(monthSummary(list, limits, "2026-12").expenses);
    expect(days.map((day) => [day.date, day.total, day.items.map((item) => item.id)])).toEqual([
      ["2026-12-05", 26_000, ["w-4", "w-2"]],
      ["2026-12-01", 32_000, ["w-5", "w-1"]],
    ]);
  });

  it("says what is left, or how much over", () => {
    expect(leftText(30_000, 100_000)).toBe(`Zostało 700${NBSP}zł`);
    expect(leftText(25_000, 20_000)).toBe(`Ponad limit o 50${NBSP}zł`);
    expect(leftText(1_000, 0)).toBe(`Wydano 10${NBSP}zł`);
    expect([share(5, 10), share(30, 10), share(0, 0), share(5, 0)]).toEqual([0.5, 1, 0, 1]);
  });
});

describe("a budget change on the phone", () => {
  it("shows new limits at once", () => {
    const snapshot = demoSnapshot("2026-12-09");
    const next = applyChange(snapshot, {
      id: "z-1",
      table: "settings",
      rowId: "budget",
      action: "update",
      values: { budget: "Jedzenie 2500, Wakacje" },
      from: {},
      at: "2026-12-09T10:00:00.000Z",
    });
    expect(next.household.budget).toEqual([
      { category: "Jedzenie", limit: 250_000 },
      { category: "Wakacje", limit: 0 },
    ]);
    expect(next.household.mode).toBe(snapshot.household.mode);
  });
});
