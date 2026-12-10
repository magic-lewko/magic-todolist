import { describe, expect, it } from "vitest";
import { demoSnapshot } from "./demo-data.ts";
import { todaySentences, type TodaySentences } from "./today-text.ts";
import type { CalendarEvent, Snapshot } from "./types.ts";

const DAY = "2026-12-10";
const at = (hours: number, minutes: number, day = 10) => new Date(2026, 11, day, hours, minutes);
const NBSP = String.fromCharCode(160);

function say(snapshot: Snapshot, now: Date): TodaySentences {
  const sentences = todaySentences(snapshot, now);
  const plain = (text: string | null) => text?.replaceAll(NBSP, " ") ?? null;
  return {
    me: plain(sentences.me) ?? "",
    other: plain(sentences.other),
    together: plain(sentences.together),
  };
}

function event(extra: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: `e-${extra.title ?? "x"}`,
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

const solo = (snapshot: Snapshot): Snapshot => ({
  ...snapshot,
  household: { ...snapshot.household, mode: "solo" },
});

describe("the sentences of the day", () => {
  it("says what I do until when and what is next, the other person shorter, and the evening", () => {
    expect(say(demoSnapshot(DAY), at(14, 20))).toEqual({
      me: "Praca do 16:30, o 18:00 siłownia.",
      other: "Kuba: praca zdalna do 15:00, o 15:30 dentysta.",
      together: "Wieczorem razem: kolacja u rodziców, 19:30.",
    });
  });

  it("says 'potem' when the next event starts as the current one ends", () => {
    expect(say(demoSnapshot(DAY), at(7, 0))).toMatchObject({
      me: "Wolne do 08:00, potem praca.",
      other: "Kuba: wolne do 09:00, potem praca zdalna.",
    });
  });

  it("leaves the shared event to its own sentence", () => {
    expect(say(demoSnapshot(DAY), at(18, 5))).toEqual({
      me: "Siłownia do 19:15.",
      other: "Kuba: wolne do 19:30.",
      together: "Wieczorem razem: kolacja u rodziców, 19:30.",
    });
  });

  it("says 'też' when we are at the same event, and nothing together after it started", () => {
    expect(say(demoSnapshot(DAY), at(20, 0))).toEqual({
      me: "Kolacja u rodziców do 21:30.",
      other: "Kuba też.",
      together: null,
    });
  });

  it("says when nothing is left today", () => {
    expect(say(demoSnapshot(DAY), at(22, 0))).toEqual({
      me: "Wolne do końca dnia.",
      other: "Kuba: wolne do końca dnia.",
      together: null,
    });
  });

  it("puts a status set by hand first, with its end and the next event", () => {
    const snapshot: Snapshot = {
      ...demoSnapshot(DAY),
      statuses: [{ person: "p1", label: "Na zakupach", until: `${DAY} 15:20` }],
    };
    expect(say(snapshot, at(14, 20)).me).toBe("Na zakupach do 15:20, o 18:00 siłownia.");
    expect(say(snapshot, at(15, 20)).me).toBe("Praca do 16:30, o 18:00 siłownia.");
  });

  it("names all-day events with the day they end", () => {
    const allDay = (endDate: string) =>
      withEvents(event({ title: "Urlop", start: null, end: null, endDate }));
    expect(say(allDay(DAY), at(9, 0)).me).toBe("Urlop cały dzień.");
    expect(say(allDay("2026-12-11"), at(9, 0)).me).toBe("Urlop do jutra.");
    expect(say(allDay("2026-12-14"), at(9, 0)).me).toBe("Urlop do 14 grudnia.");
  });

  it("follows events across midnight", () => {
    const night = event({
      title: "Dyżur",
      date: "2026-12-09",
      endDate: DAY,
      start: "22:00",
      end: "02:00",
    });
    const work = event({ title: "Praca", start: "08:00", end: "16:00" });
    expect(say(withEvents(night, work), at(1, 0)).me).toBe("Dyżur do 02:00, o 08:00 praca.");
    expect(say(withEvents(night, work), at(3, 0)).me).toBe("Wolne do 08:00, potem praca.");
    const late = event({ title: "Dyżur", endDate: "2026-12-11", start: "22:00", end: "06:00" });
    expect(say(withEvents(late), at(23, 0)).me).toBe("Dyżur do jutra, 06:00.");
  });

  it("names the part of the day of the shared event", () => {
    const shared = (start: string) =>
      say(withEvents(event({ who: "both", title: "Spacer", start, end: "23:00" })), at(6, 0));
    expect(shared("09:00").together).toBe("Rano razem: spacer, 09:00.");
    expect(shared("11:00").together).toBe("Przed południem razem: spacer, 11:00.");
    expect(shared("17:30").together).toBe("Po południu razem: spacer, 17:30.");
  });

  it("keeps names and abbreviations as written", () => {
    const snapshot = withEvents(
      event({ title: "USG", start: "18:00", end: "19:00" }),
      event({ who: "both", title: "Kuba urodziny", start: "20:00", end: "22:00" }),
    );
    expect(say(snapshot, at(12, 0))).toMatchObject({
      me: "Wolne do 18:00, potem USG.",
      together: "Wieczorem razem: Kuba urodziny, 20:00.",
    });
  });

  it("alone: only my sentence, with the shared events in it", () => {
    expect(say(solo(demoSnapshot(DAY)), at(18, 5))).toEqual({
      me: "Siłownia do 19:15, o 19:30 kolacja u rodziców.",
      other: null,
      together: null,
    });
  });

  it("speaks from the second person's phone too", () => {
    const snapshot: Snapshot = { ...demoSnapshot(DAY), me: "p2" };
    expect(say(snapshot, at(14, 20))).toMatchObject({
      me: "Praca zdalna do 15:00, o 15:30 dentysta.",
      other: "Ola: praca do 16:30, o 18:00 siłownia.",
    });
  });

  it("does not say 'wolne' when the calendar could not be read", () => {
    const snapshot: Snapshot = { ...demoSnapshot(DAY), events: [], calendarReady: false };
    expect(say(snapshot, at(14, 20))).toEqual({
      me: "Brak danych z kalendarza.",
      other: "Kuba: brak danych z kalendarza.",
      together: null,
    });
  });

  it("keeps a non-breaking space after 'o' before the time", () => {
    expect(todaySentences(demoSnapshot(DAY), at(14, 20)).me).toBe(
      `Praca do 16:30, o${NBSP}18:00 siłownia.`,
    );
  });
});
