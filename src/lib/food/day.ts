import { blocks, type BlockId } from "./data/dishes.ts";
import { count } from "./format.ts";
import { NO_MACROS, plus, type Macros } from "./macros.ts";

/** A day counted in blocks (breakfast, box, shake, nuts, banana) for a kcal target. */

export type Counts = Record<BlockId, number>;
export type Units = Record<BlockId, Macros>;

export interface DayPlan {
  counts: Counts;
  macros: Macros;
}

export const kcalRange = { min: 1200, max: 4000, step: 100 };

/** Each block costs a little, so a plainer day wins a close call, and a shake beats nuts. */
const cost: Counts = { breakfast: 10, box: 0, shake: 15, nuts: 20, banana: 25 };

const range: Record<BlockId, readonly [number, number]> = {
  breakfast: [1, 2],
  box: [1, 4],
  shake: [0, 2],
  nuts: [0, 2],
  banana: [0, 2],
};

/** Boxes a day a person can eat. */
export const boxRange = range.box;

type Limits = Record<BlockId, readonly [number, number]>;

function limitsFor(skip: ReadonlySet<BlockId>, boxes: number | undefined): Limits {
  const limits = { ...range };
  for (const id of skip) limits[id] = [range[id][0], 0];
  if (boxes) limits.box = [boxes, boxes];
  return limits;
}

function numbers(least: number, most: number): number[] {
  return Array.from({ length: Math.max(0, most - least + 1) }, (_, i) => least + i);
}

const combos = new Map<string, Counts[]>();

/** Every mix of blocks within the limits, in a fixed order, so the first best one wins. */
function allCounts(limits: Limits): Counts[] {
  const key = JSON.stringify(limits);
  const known = combos.get(key);
  if (known) return known;
  let list: Partial<Counts>[] = [{}];
  for (const { id } of blocks) {
    const [least, most] = limits[id];
    list = list.flatMap((counts) => numbers(least, most).map((n) => ({ ...counts, [id]: n })));
  }
  const made = list as Counts[];
  combos.set(key, made);
  return made;
}

function kcalOf(counts: Counts, unit: Units): number {
  return blocks.reduce((sum, { id }) => sum + unit[id].kcal * counts[id], 0);
}

function costOf(counts: Counts): number {
  return blocks.reduce((sum, { id }) => sum + cost[id] * counts[id], 0);
}

export function macrosOf(counts: Counts, unit: Units): Macros {
  return blocks.reduce((sum, { id }) => plus(sum, unit[id], counts[id]), NO_MACROS);
}

/** How far a day is from its kcal target, plus the cost of its blocks. */
export function scoreOf(day: DayPlan, kcal: number): number {
  return costOf(day.counts) + Math.abs(day.macros.kcal - kcal);
}

/** The mix of blocks closest to a daily kcal target, without the snacks in `skip`. */
export function planDay(
  kcal: number,
  unit: Units,
  skip: ReadonlySet<BlockId> = new Set(),
  boxes?: number,
): DayPlan {
  const list = allCounts(limitsFor(skip, boxes));
  let best = list[0];
  let bestScore = Infinity;
  for (const counts of list) {
    const score = costOf(counts) + Math.abs(kcalOf(counts, unit) - kcal);
    if (score < bestScore) {
      bestScore = score;
      best = counts;
    }
  }
  return { counts: { ...best }, macros: macrosOf(best, unit) };
}

/** "1 śniadanie, 3 boxy, 1 szejk" */
export function countsText(counts: Counts): string {
  return blocks
    .filter((block) => counts[block.id] > 0)
    .map((block) => count(counts[block.id], block.forms))
    .join(", ");
}
