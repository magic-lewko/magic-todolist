import { describe, expect, it } from "vitest";
import type { TimelineBlock } from "./timeline.ts";
import { blockOver, showsNow } from "./timeline-day.ts";

const NOW = new Date(2026, 11, 10, 15, 0);

const block = (end: number): TimelineBlock => ({
  id: "a",
  who: "p1",
  title: "Praca",
  label: "Praca",
  left: 0,
  width: 10,
  end,
  showTitle: false,
});

describe("the day plan on any day", () => {
  it("has the now line only today", () => {
    expect(showsNow("2026-12-10", NOW)).toBe(true);
    expect(showsNow("2026-12-09", NOW)).toBe(false);
    expect(showsNow("2026-12-11", NOW)).toBe(false);
  });

  it("dims what is over today by the clock", () => {
    expect(blockOver(block(14 * 60), "2026-12-10", NOW)).toBe(true);
    expect(blockOver(block(16 * 60), "2026-12-10", NOW)).toBe(false);
  });

  it("dims every block of a past day and none of a future day", () => {
    expect(blockOver(block(23 * 60), "2026-12-09", NOW)).toBe(true);
    expect(blockOver(block(7 * 60), "2026-12-11", NOW)).toBe(false);
  });
});
