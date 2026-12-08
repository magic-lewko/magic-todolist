import { describe, expect, it } from "vitest";
import {
  calendarWindow,
  canShiftWeek,
  chips,
  clampToWindow,
  covers,
  dayDots,
  dayEntries,
  dayNumber,
  eventMeta,
  monthTitle,
  shiftWeek,
  shortDay,
  timeText,
  visibleEvents,
  weekDays,
  weekStart,
  whoseLabel,
  ALL_SHOWN,
} from "./calendar.ts";
import { demoSnapshot } from "./demo-data.ts";
import type { CalendarEvent, Snapshot } from "./types.ts";

const TODAY = "2026-12-08";
const WINDOW = calendarWindow(TODAY);

function event(extra: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: "e-x",
    who: "p1",
    title: "Wydarzenie",
    place: "",
    date: TODAY,
    endDate: TODAY,
    start: "10:00",
    end: "11:00",
    ...extra,
  };
}

function solo(snapshot: Snapshot): Snapshot {
  return { ...snapshot, household: { ...snapshot.household, mode: "solo" } };
}

describe("weeks", () => {
  it("starts the week on Monday, also across months and years", () => {
    expect(weekStart("2026-12-08")).toBe("2026-12-07");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
    expect(weekDays("2026-12-08")).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ]);
    expect(weekDays("2026-12-08").map(shortDay)).toEqual([
      "Pn",
      "Wt",
      "Śr",
      "Cz",
      "Pt",
      "So",
      "Nd",
    ]);
  });

  it("names the month and the day", () => {
    expect(monthTitle("2026-12-08")).toBe("Grudzień 2026");
    expect(monthTitle("2027-01-31")).toBe("Styczeń 2027");
    expect(dayNumber("2026-12-08")).toBe(8);
  });

  it("goes one week back and eight weeks ahead, not further", () => {
    expect(WINDOW).toEqual({ first: "2026-12-01", last: "2027-02-02" });
    expect(canShiftWeek(TODAY, -1, WINDOW)).toBe(true);
    const back = shiftWeek(TODAY, -1, WINDOW);
    expect(back).toBe("2026-12-01");
    expect(canShiftWeek(back, -1, WINDOW)).toBe(false);

    let day = TODAY;
    let steps = 0;
    while (canShiftWeek(day, 1, WINDOW)) {
      day = shiftWeek(day, 1, WINDOW);
      steps += 1;
    }
    expect(steps).toBe(8);
    expect(day).toBe("2027-02-02");
  });

  it("keeps the selected day inside the window", () => {
    expect(shiftWeek("2026-12-07", -1, WINDOW)).toBe("2026-12-01");
    expect(shiftWeek("2027-01-31", 1, WINDOW)).toBe("2027-02-02");
    expect(clampToWindow("2026-11-01", WINDOW)).toBe("2026-12-01");
    expect(clampToWindow(TODAY, WINDOW)).toBe(TODAY);
  });
});

describe("events of a day", () => {
  it("puts all-day and multi-day events first, then timed ones by start", () => {
    const events = [
      event({ id: "late", start: "18:00", end: "19:00", title: "Siłownia" }),
      event({ id: "early", start: "08:00", end: "16:30", title: "Praca" }),
      event({ id: "trip", start: null, end: null, endDate: "2026-12-10", title: "Wyjazd" }),
    ];
    const entries = dayEntries(events, TODAY, "p1");
    expect(entries.map((entry) => entry.event.id)).toEqual(["trip", "early", "late"]);
    expect(entries.map(timeText)).toEqual(["cały dzień", "08:00-16:30", "18:00-19:00"]);
  });

  it("shows an all-day event on each of its days, both ends included", () => {
    const trip = event({ start: null, end: null, date: "2026-12-11", endDate: "2026-12-12" });
    expect(covers(trip, "2026-12-10")).toBe(false);
    expect(covers(trip, "2026-12-11")).toBe(true);
    expect(covers(trip, "2026-12-12")).toBe(true);
    expect(covers(trip, "2026-12-13")).toBe(false);
  });

  it("shows an event past midnight on its start day and on the next day", () => {
    const night = event({ start: "22:00", end: "06:00", endDate: "2026-12-09", title: "Dyżur" });
    expect(dayEntries([night], TODAY, "p1").map(timeText)).toEqual(["22:00-06:00"]);
    const next = dayEntries(
      [night, event({ date: "2026-12-09", endDate: "2026-12-09" })],
      "2026-12-09",
      "p1",
    );
    expect(next.map(timeText)).toEqual(["do 06:00", "10:00-11:00"]);
    expect(next[0].kind).toBe("ends");
  });

  it("shows the middle days of a long timed event as all-day", () => {
    const long = event({ start: "18:00", end: "12:00", endDate: "2026-12-10" });
    expect(dayEntries([long], "2026-12-09", "p1").map((entry) => entry.kind)).toEqual(["allDay"]);
    expect(dayEntries([long], "2026-12-10", "p1").map(timeText)).toEqual(["do 12:00"]);
  });

  it("does not show an event ending at midnight on the next day", () => {
    const evening = event({ start: "21:00", end: "00:00", endDate: "2026-12-09" });
    expect(covers(evening, TODAY)).toBe(true);
    expect(covers(evening, "2026-12-09")).toBe(false);
  });

  it("ignores an end before the start day", () => {
    const broken = event({ endDate: "2026-12-07" });
    expect(covers(broken, TODAY)).toBe(true);
    expect(covers(broken, "2026-12-07")).toBe(false);
  });
});

describe("whose events", () => {
  const demo = demoSnapshot(TODAY);

  it("labels the owner and makes the chips", () => {
    const household = demo.household;
    expect(whoseLabel(event({ who: "p1" }), household, "p1")).toBe("Twoje");
    expect(whoseLabel(event({ who: "p2" }), household, "p1")).toBe("Kuba");
    expect(whoseLabel(event({ who: "both" }), household, "p1")).toBe("Wspólne");
    expect(eventMeta(event({ place: "Biuro" }), household, "p1")).toBe("Biuro, Twoje");
    expect(eventMeta(event({ who: "both" }), household, "p1")).toBe("Wspólne");
    expect(chips(household, "p1").map((chip) => chip.label)).toEqual(["Ty", "Kuba", "Razem"]);
    expect(chips(solo(demo).household, "p1").map((chip) => chip.label)).toEqual(["Ty", "Razem"]);
  });

  it("hides the events of a chip that is off", () => {
    const shown = visibleEvents(demo, { ...ALL_SHOWN, other: false });
    expect(shown.map((item) => item.title)).not.toContain("Dentysta");
    expect(shown.map((item) => item.title)).toContain("Kolacja u rodziców");
    expect(visibleEvents(demo, ALL_SHOWN)).toHaveLength(demo.events.length);
  });

  it("never shows the other person's events in the mode Tylko ja", () => {
    const titles = visibleEvents(solo(demo), ALL_SHOWN).map((item) => item.title);
    expect(titles).not.toContain("Praca zdalna");
    expect(titles).not.toContain("Wyjazd służbowy");
    expect(titles).toContain("Praca");
    expect(titles).toContain("Kurier z meblami");
  });

  it("gives one dot per owner in the order of the chips", () => {
    expect(dayDots(demo.events, TODAY, "p1")).toEqual(["mine", "other", "both"]);
    expect(dayDots(demo.events, "2026-12-09", "p1")).toEqual(["mine", "both"]);
    expect(dayDots(demo.events, "2026-12-12", "p1")).toEqual(["other"]);
    expect(dayDots(demo.events, "2026-12-13", "p1")).toEqual([]);
  });
});
