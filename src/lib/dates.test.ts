import { afterAll, describe, expect, it } from "vitest";
import { addDays, daysBetween, longDate, shortDate, today } from "./dates.ts";

const originalZone = process.env.TZ;
afterAll(() => {
  process.env.TZ = originalZone;
});

describe.each(["Europe/Warsaw", "UTC", "America/Los_Angeles", "Pacific/Kiritimati"])(
  "dates in %s",
  (zone) => {
    it("keeps calendar days whatever the time zone", () => {
      process.env.TZ = zone;
      expect(addDays("2026-12-08", 1)).toBe("2026-12-09");
      expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
      expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
      expect(addDays("2026-03-29", 1)).toBe("2026-03-30");
      expect(addDays("2026-10-25", 1)).toBe("2026-10-26");
      expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
      expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
      expect(daysBetween("2026-12-08", "2026-12-01")).toBe(-7);
    });

    it("reads today from the local clock", () => {
      process.env.TZ = zone;
      expect(today(new Date(2026, 11, 8, 23, 59))).toBe("2026-12-08");
      expect(today(new Date(2026, 11, 9, 0, 1))).toBe("2026-12-09");
    });
  },
);

describe("longDate", () => {
  it("writes the weekday and the month in Polish", () => {
    expect(longDate("2026-12-08")).toBe("Wtorek, 8 grudnia");
    expect(longDate("2027-01-03")).toBe("Niedziela, 3 stycznia");
  });
});

describe("shortDate", () => {
  it("writes the day and a short month", () => {
    expect(shortDate("2026-12-08")).toBe("8 gru");
    expect(shortDate("2027-10-21")).toBe("21 paź");
  });
});
