import { describe, expect, it } from "vitest";
import { fromApi } from "./calendar-api.ts";

describe("an event from the Calendar API", () => {
  it("keeps the local time of the sheet's zone, the colour, the tags and the creator", () => {
    const item = fromApi({
      id: "abc123",
      iCalUID: "abc123@google.com",
      summary: "Dentysta",
      location: "ul. Polna 3",
      start: { dateTime: "2026-12-09T15:30:00+01:00" },
      end: { dateTime: "2026-12-09T16:30:00+01:00" },
      colorId: "3",
      extendedProperties: { private: { mtl_who: "p2", other: "x" }, shared: { mtl_id: "e-1" } },
      creator: { email: "ania@example.com" },
    });
    expect(item).toEqual({
      id: "abc123@google.com",
      title: "Dentysta",
      place: "ul. Polna 3",
      allDay: false,
      start: { date: "2026-12-09", time: "15:30" },
      end: { date: "2026-12-09", time: "16:30" },
      color: "3",
      tags: { mtl_who: "p2", mtl_id: "e-1" },
      creators: ["ania@example.com"],
    });
  });

  it("reads an all-day event with the day after the last one, and no colour as empty", () => {
    const item = fromApi({
      iCalUID: "trip@google.com",
      summary: "Wyjazd",
      start: { date: "2026-12-11" },
      end: { date: "2026-12-13" },
    });
    expect(item).toMatchObject({
      allDay: true,
      start: { date: "2026-12-11", time: "00:00" },
      end: { date: "2026-12-13", time: "00:00" },
      color: "",
      place: "",
      tags: {},
      creators: [],
    });
  });

  it("gives each day of a recurring event its own id", () => {
    const day = (id: string, date: string) =>
      fromApi({
        id,
        iCalUID: "gym@google.com",
        recurringEventId: "gym",
        summary: "Siłownia",
        start: { dateTime: `${date}T18:00:00+01:00` },
        end: { dateTime: `${date}T19:00:00+01:00` },
      }).id;
    expect(day("gym_20261208T170000Z", "2026-12-08")).not.toBe(
      day("gym_20261215T170000Z", "2026-12-15"),
    );
  });
});
