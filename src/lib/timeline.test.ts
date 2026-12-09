import { describe, expect, it } from "vitest";
import { demoSnapshot } from "./demo-data.ts";
import { allDayChips, hasEnded, lanePeople, nowPercent, TICKS, timelineLanes } from "./timeline.ts";
import type { CalendarEvent, Snapshot } from "./types.ts";

const DAY = "2026-12-08";

function event(extra: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: "e-x",
    who: "p1",
    title: "Coś",
    place: "",
    date: DAY,
    endDate: DAY,
    start: "06:00",
    end: "15:00",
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

describe("lanes", () => {
  it("puts me first, then the other person, each with own and shared events", () => {
    const lanes = timelineLanes(demoSnapshot(DAY), DAY);
    expect(lanes.map((lane) => lane.person.name)).toEqual(["Ola", "Kuba"]);
    expect(lanes[0].blocks.map((block) => block.title)).toEqual([
      "Praca",
      "Siłownia",
      "Kolacja u rodziców",
    ]);
    expect(lanes[1].blocks.map((block) => block.title)).toEqual([
      "Praca zdalna",
      "Dentysta",
      "Kolacja u rodziców",
    ]);
  });

  it("has one lane when alone", () => {
    const lanes = timelineLanes(solo(demoSnapshot(DAY)), DAY);
    expect(lanes.map((lane) => lane.person.name)).toEqual(["Ola"]);
    expect(lanePeople(solo(demoSnapshot(DAY)))).toHaveLength(1);
  });

  it("places a block by its start and end, the title only when wide enough", () => {
    const [lane] = timelineLanes(
      withEvents(
        event({ id: "a", start: "06:00", end: "15:00" }),
        event({ id: "b", start: "18:00", end: "19:00" }),
      ),
      DAY,
    );
    expect(lane.blocks[0]).toMatchObject({ left: 0, width: 50, showTitle: true });
    expect(lane.blocks[0].label).toBe("Coś 06:00-15:00");
    expect(lane.blocks[1].left).toBeCloseTo(66.67, 1);
    expect(lane.blocks[1].showTitle).toBe(false);
  });

  it("shows the title from about a seventh of the width", () => {
    const [lane] = timelineLanes(
      withEvents(
        event({ id: "a", start: "06:00", end: "09:00" }),
        event({ id: "b", start: "19:30", end: "21:30" }),
      ),
      DAY,
    );
    expect(lane.blocks.map((block) => block.showTitle)).toEqual([true, false]);
  });

  it("clips to 06:00-24:00 of today", () => {
    const [lane] = timelineLanes(
      withEvents(
        event({ id: "early", start: "04:00", end: "07:48" }),
        event({ id: "night", start: "23:00", end: "02:00", endDate: "2026-12-09" }),
        event({ id: "before", start: "01:00", end: "05:00" }),
        event({ id: "tomorrow", date: "2026-12-09", endDate: "2026-12-09" }),
      ),
      DAY,
    );
    expect(lane.blocks.map((block) => block.id)).toEqual(["early", "night"]);
    expect(lane.blocks[0]).toMatchObject({ left: 0, width: 10 });
    expect(lane.blocks[1].left + lane.blocks[1].width).toBeCloseTo(100, 5);
  });

  it("shows an event from yesterday from 06:00 while it still runs", () => {
    const [lane] = timelineLanes(
      withEvents(
        event({ id: "long", date: "2026-12-07", start: "22:00", end: "09:36" }),
        event({ id: "short", date: "2026-12-07", start: "23:00", end: "05:00" }),
      ),
      DAY,
    );
    expect(lane.blocks.map((block) => block.id)).toEqual(["long"]);
    expect(lane.blocks[0]).toMatchObject({ left: 0, width: 20 });
  });
});

describe("all-day chips", () => {
  const trip = (who: CalendarEvent["who"], date: string, endDate: string) =>
    event({ id: `${who}-${date}`, who, date, endDate, start: null, end: null, title: "Wyjazd" });

  it("lists all-day events covering today, not timed ones", () => {
    const snapshot = withEvents(
      trip("p2", "2026-12-07", "2026-12-09"),
      trip("both", DAY, DAY),
      trip("p1", "2026-12-09", "2026-12-10"),
      event({}),
    );
    expect(allDayChips(snapshot, DAY).map((chip) => chip.who)).toEqual(["p2", "both"]);
    expect(timelineLanes(snapshot, DAY)[1].blocks).toEqual([]);
  });

  it("hides the other person's chips when alone", () => {
    const snapshot = solo(withEvents(trip("p2", DAY, DAY), trip("both", DAY, DAY)));
    expect(allDayChips(snapshot, DAY).map((chip) => chip.who)).toEqual(["both"]);
  });
});

describe("now line and ticks", () => {
  it("moves with the time inside the plan", () => {
    expect(nowPercent(new Date(2026, 11, 8, 5, 0))).toBe(0);
    expect(nowPercent(new Date(2026, 11, 8, 15, 0))).toBe(50);
    expect(nowPercent(new Date(2026, 11, 8, 23, 59))).toBeCloseTo(99.9, 1);
  });

  it("tells a block that is over from one still running", () => {
    const [work, gym] = timelineLanes(
      withEvents(
        event({ id: "a", start: "08:00", end: "16:30" }),
        event({ id: "b", start: "18:00", end: "19:15" }),
      ),
      DAY,
    )[0].blocks;
    expect(hasEnded(work, new Date(2026, 11, 8, 16, 29))).toBe(false);
    expect(hasEnded(work, new Date(2026, 11, 8, 16, 30))).toBe(true);
    expect(hasEnded(gym, new Date(2026, 11, 8, 16, 30))).toBe(false);
  });

  it("does not end a block that runs past midnight", () => {
    const [night] = timelineLanes(
      withEvents(event({ start: "23:00", end: "02:00", endDate: "2026-12-09" })),
      DAY,
    )[0].blocks;
    expect(hasEnded(night, new Date(2026, 11, 8, 23, 59))).toBe(false);
  });

  it("has ticks every 3 hours", () => {
    expect(TICKS.map((tick) => tick.hour)).toEqual([6, 9, 12, 15, 18, 21, 24]);
    expect(TICKS[3].left).toBe(50);
    expect(TICKS[6].left).toBe(100);
  });
});
