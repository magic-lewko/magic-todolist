import { describe, expect, it } from "vitest";
import { demoSnapshot } from "./demo-data.ts";
import { manualStatus, personNow, statusCardText, statusUntil } from "./status.ts";
import type { CalendarEvent, Snapshot } from "./types.ts";

const DAY = "2026-12-08";
const at = (hours: number, minutes: number, day = 8) => new Date(2026, 11, day, hours, minutes);
const text = (snapshot: Snapshot, person: string, now: Date) =>
  statusCardText(personNow(snapshot, person, now));

function event(extra: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: "e-x",
    who: "p1",
    title: "Coś",
    place: "",
    date: DAY,
    endDate: DAY,
    start: "10:00",
    end: "11:00",
    ...extra,
  };
}

function withEvents(...events: CalendarEvent[]): Snapshot {
  return { ...demoSnapshot(DAY), events };
}

describe("status from the calendar", () => {
  it("shows the event running now with its place and end", () => {
    expect(text(demoSnapshot(DAY), "p1", at(14, 20))).toEqual({
      title: "Praca",
      place: "Biuro",
      until: "do 16:30",
      source: "z kalendarza",
      idle: false,
    });
    expect(text(demoSnapshot(DAY), "p2", at(14, 20)).title).toBe("Praca zdalna");
  });

  it("starts at the start and ends before the end", () => {
    const snapshot = withEvents(event({ start: "10:00", end: "11:00" }));
    expect(personNow(snapshot, "p1", at(9, 59)).kind).toBe("none");
    expect(personNow(snapshot, "p1", at(10, 0)).kind).toBe("event");
    expect(personNow(snapshot, "p1", at(10, 59)).kind).toBe("event");
    expect(personNow(snapshot, "p1", at(11, 0)).kind).toBe("none");
  });

  it("prefers the person's own event over a shared one", () => {
    const snapshot = withEvents(
      event({ id: "e-both", who: "both", title: "Wspólne", start: "09:00", end: "12:00" }),
      event({ id: "e-own", title: "Moje", start: "08:00", end: "12:00" }),
    );
    expect(text(snapshot, "p1", at(10, 0)).title).toBe("Moje");
    expect(text(snapshot, "p2", at(10, 0))).toMatchObject({
      title: "Wspólne",
      source: "z kalendarza, wspólne",
    });
  });

  it("shows the event that started last when two of mine overlap", () => {
    const snapshot = withEvents(
      event({ id: "e-1", title: "Praca", start: "08:00", end: "16:00" }),
      event({ id: "e-2", title: "Spotkanie", start: "13:00", end: "14:00" }),
    );
    expect(text(snapshot, "p1", at(13, 30)).title).toBe("Spotkanie");
  });

  it("ignores the other person's events", () => {
    const snapshot = withEvents(event({ who: "p2" }));
    expect(personNow(snapshot, "p1", at(10, 30)).kind).toBe("none");
  });

  it("keeps an event running past midnight", () => {
    const night = event({ title: "Dyżur", start: "22:00", end: "02:00", endDate: "2026-12-09" });
    const snapshot = withEvents(night);
    expect(text(snapshot, "p1", at(23, 30)).until).toBe("do 02:00");
    expect(text(snapshot, "p1", at(1, 30, 9)).title).toBe("Dyżur");
    expect(personNow(snapshot, "p1", at(2, 0, 9)).kind).toBe("none");
  });

  it("uses an all-day event only when nothing timed runs", () => {
    const trip = event({
      who: "both",
      title: "Urlop",
      place: "Zakopane",
      start: null,
      end: null,
      date: "2026-12-07",
      endDate: "2026-12-09",
    });
    const snapshot = withEvents(trip, event({ title: "Narty", start: "10:00", end: "14:00" }));
    expect(text(snapshot, "p1", at(12, 0)).title).toBe("Narty");
    expect(text(snapshot, "p1", at(15, 0))).toEqual({
      title: "Urlop",
      place: "Zakopane",
      until: "cały dzień",
      source: "z kalendarza, wspólne",
      idle: false,
    });
    expect(personNow(snapshot, "p1", at(15, 0, 10)).kind).toBe("none");
  });
});

describe("nothing in the calendar", () => {
  it("names the next event of today", () => {
    expect(text(demoSnapshot(DAY), "p2", at(18, 5))).toEqual({
      title: "Nic w kalendarzu",
      place: "",
      until: "do 19:30",
      source: "potem: Kolacja u rodziców",
      idle: true,
    });
  });

  it("says the day is free when nothing comes later today", () => {
    const snapshot = withEvents(event({ date: "2026-12-09", endDate: "2026-12-09" }));
    expect(text(snapshot, "p1", at(12, 0))).toMatchObject({ until: "", source: "do końca dnia" });
  });
});

describe("status set by hand", () => {
  const manual = (until: string): Snapshot => ({
    ...demoSnapshot(DAY),
    statuses: [{ person: "p1", label: "Na zakupach", until }],
  });

  it("wins over the calendar until its end", () => {
    const snapshot = manual("2026-12-08 15:20");
    expect(text(snapshot, "p1", at(14, 20))).toEqual({
      title: "Na zakupach",
      place: "",
      until: "do 15:20",
      source: "ustawione ręcznie",
      idle: false,
    });
    expect(text(snapshot, "p1", at(15, 20)).title).toBe("Praca");
    expect(text(snapshot, "p2", at(14, 20)).title).toBe("Praca zdalna");
  });

  it("lasts past midnight and does not come back the next day", () => {
    const snapshot = manual("2026-12-09 00:30");
    expect(manualStatus(snapshot, "p1", at(23, 50))?.label).toBe("Na zakupach");
    expect(manualStatus(snapshot, "p1", at(0, 20, 9))?.label).toBe("Na zakupach");
    expect(manualStatus(snapshot, "p1", at(0, 30, 9))).toBeNull();
    expect(manualStatus(manual("2026-12-07 23:30"), "p1", at(10, 0))).toBeNull();
  });

  it("ignores an empty status", () => {
    const snapshot = { ...demoSnapshot(DAY), statuses: [{ person: "p1", label: "", until: "" }] };
    expect(manualStatus(snapshot, "p1", at(10, 0))).toBeNull();
  });

  it("ends one hour after now, with the date", () => {
    expect(statusUntil(at(14, 20))).toBe("2026-12-08 15:20");
    expect(statusUntil(at(23, 30))).toBe("2026-12-09 00:30");
  });
});
