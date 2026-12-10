import { afterEach, describe, expect, it, vi } from "vitest";
import { alignTimeZone, googleServices } from "./google.ts";

/** Utilities.formatDate for the two patterns the script uses. */
function formatDate(date: Date, zone: string, pattern: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return pattern === "HH:mm"
    ? `${parts.hour}:${parts.minute}`
    : `${parts.year}-${parts.month}-${parts.day}`;
}

/** The sheet made by clasp says Los Angeles; the script says Warsaw (appsscript.json). */
function google(calendarId: string | null = null) {
  const book = {
    zone: "America/Los_Angeles",
    getSpreadsheetTimeZone: () => book.zone,
    setSpreadsheetTimeZone: (zone: string) => (book.zone = zone),
  };
  vi.stubGlobal("SpreadsheetApp", { getActiveSpreadsheet: () => book });
  vi.stubGlobal("Session", { getScriptTimeZone: () => "Europe/Warsaw" });
  vi.stubGlobal("Utilities", {
    formatDate,
    parseDate: (text: string) => new Date(`${text.replace(" ", "T")}+01:00`),
  });
  vi.stubGlobal("PropertiesService", {
    getScriptProperties: () => ({ getProperty: () => calendarId }),
  });
  return book;
}

afterEach(() => vi.unstubAllGlobals());

describe("the household's time zone", () => {
  it("shows 12:00 in Warsaw as 12:00, not 03:00, when the sheet says Los Angeles", () => {
    google();
    const noon = new Date("2026-12-10T11:00:00Z");
    expect(googleServices().local(noon)).toEqual({ date: "2026-12-10", time: "12:00" });
  });

  it("makes 7:30 in Warsaw today, not yesterday", () => {
    google();
    expect(googleServices().local(new Date("2026-12-10T06:30:00Z")).date).toBe("2026-12-10");
  });

  it("asks the calendar for Warsaw times", () => {
    google("calendar-dom");
    const list = vi.fn(() => ({
      items: [
        {
          id: "e1",
          iCalUID: "e1",
          summary: "Fryzjer",
          start: { dateTime: "2026-12-10T12:00:00+01:00" },
          end: { dateTime: "2026-12-10T13:00:00+01:00" },
        },
      ],
    }));
    vi.stubGlobal("Calendar", { Events: { list } });
    const items = googleServices().calendar?.list("2026-12-10", "2026-12-11");
    expect(list).toHaveBeenCalledWith(
      "calendar-dom",
      expect.objectContaining({ timeZone: "Europe/Warsaw" }),
    );
    expect(items?.[0].start).toEqual({ date: "2026-12-10", time: "12:00" });
  });

  it("gives the sheet the household's zone, and leaves a right one alone", () => {
    const book = google();
    alignTimeZone();
    expect(book.zone).toBe("Europe/Warsaw");
    const set = vi.spyOn(book, "setSpreadsheetTimeZone");
    alignTimeZone();
    expect(set).not.toHaveBeenCalled();
  });
});
