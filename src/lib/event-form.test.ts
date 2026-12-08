import { describe, expect, it } from "vitest";
import { calendarWindow } from "./calendar.ts";
import { demoSnapshot } from "./demo-data.ts";
import { chosenDate, endAfter, ownerChoices, startDay, TIME_OPTIONS } from "./event-form.ts";

const TODAY = "2026-12-08";
const WINDOW = calendarWindow(TODAY);

describe("event form", () => {
  it("offers times from 06:00 to 23:00 every 30 minutes", () => {
    expect(TIME_OPTIONS[0]).toBe("06:00");
    expect(TIME_OPTIONS[1]).toBe("06:30");
    expect(TIME_OPTIONS.at(-1)).toBe("23:00");
    expect(TIME_OPTIONS).toHaveLength(35);
  });

  it("moves the end an hour after a start that is not before it", () => {
    expect(endAfter("18:30", "19:00")).toBe("19:00");
    expect(endAfter("19:00", "19:00")).toBe("20:00");
    expect(endAfter("19:30", "19:00")).toBe("20:30");
    expect(endAfter("22:30", "19:00")).toBe("23:00");
    expect(endAfter("23:00", "19:00")).toBe("23:00");
  });

  it("starts with the day selected in Kalendarz when it is today or later", () => {
    expect(startDay(null, TODAY, WINDOW)).toEqual({ choice: 0, other: "2026-12-11" });
    expect(startDay("2026-12-09", TODAY, WINDOW).choice).toBe(1);
    expect(startDay("2026-12-10", TODAY, WINDOW).choice).toBe(2);
    expect(startDay("2026-12-20", TODAY, WINDOW)).toEqual({ choice: "other", other: "2026-12-20" });
    expect(startDay("2026-12-05", TODAY, WINDOW).choice).toBe(0);
    expect(startDay("2027-03-01", TODAY, WINDOW).choice).toBe(0);
  });

  it("turns the choice into a date", () => {
    expect(chosenDate({ choice: 0, other: "2026-12-20" }, TODAY)).toBe(TODAY);
    expect(chosenDate({ choice: 2, other: "2026-12-20" }, TODAY)).toBe("2026-12-10");
    expect(chosenDate({ choice: "other", other: "2026-12-20" }, TODAY)).toBe("2026-12-20");
  });

  it("offers the other person only when both use the app", () => {
    const household = demoSnapshot(TODAY).household;
    expect(ownerChoices(household, "p1")).toEqual([
      { who: "p1", label: "Ty" },
      { who: "p2", label: "Kuba" },
      { who: "both", label: "Razem" },
    ]);
    const solo = { ...household, mode: "solo" as const };
    expect(ownerChoices(solo, "p1").map((option) => option.label)).toEqual(["Ty", "Razem"]);
  });
});
