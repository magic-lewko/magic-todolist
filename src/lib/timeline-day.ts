import { today } from "./dates.ts";
import { hasEnded, type TimelineBlock } from "./timeline.ts";
import type { IsoDate } from "./types.ts";

/**
 * The day plan can show any day (Kalendarz): only today has the "now" line, every block of a past
 * day is over and no block of a future day is.
 */

export function showsNow(day: IsoDate, now: Date): boolean {
  return day === today(now);
}

export function blockOver(block: TimelineBlock, day: IsoDate, now: Date): boolean {
  const current = today(now);
  if (day < current) return true;
  return day === current && hasEnded(block, now);
}
