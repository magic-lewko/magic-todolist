import type { IsoDate } from "../types.ts";
import { bases } from "./data/dishes.ts";
import { isFood, type FoodId, type Per } from "./data/foods.ts";
import { boxRange, kcalRange } from "./day.ts";
import type { CustomShake, Member, ShakeSwap } from "./model.ts";
import { swapId } from "./shakes.ts";

/** Careful readers of saved data: a value of the wrong kind falls back, nothing throws. */

export function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function isText(x: unknown): x is string {
  return typeof x === "string" && x.trim() !== "";
}

export function isDay(x: unknown): x is IsoDate {
  return typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
}

export function strings(x: unknown): string[] {
  return Array.isArray(x) ? x.filter((item): item is string => typeof item === "string") : [];
}

export function records(x: unknown): Record<string, unknown>[] {
  return Array.isArray(x) ? x.filter(isRecord) : [];
}

export function amount(x: unknown): number | null {
  return typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : null;
}

export function clampKcal(kcal: number): number {
  return Math.min(kcalRange.max, Math.max(kcalRange.min, Math.round(kcal / 50) * 50));
}

export function isBoxes(n: unknown): n is number {
  return Number.isInteger(n) && (n as number) >= boxRange[0] && (n as number) <= boxRange[1];
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** A person of the plan; foods were once left out for the whole family, now for each one. */
export function readMember(raw: Record<string, unknown>, family: string[]): Member {
  const member: Member = {
    id: isText(raw.id) ? raw.id : newId(),
    name: typeof raw.name === "string" ? raw.name : "",
    kcal: clampKcal(amount(raw.kcal) ?? 2000),
    skip: (Array.isArray(raw.skip) ? strings(raw.skip) : family).filter(isFood),
    hidden: strings(raw.hidden),
  };
  if (isBoxes(raw.boxes)) member.boxes = raw.boxes;
  return member;
}

export function readBases(x: unknown): Record<string, FoodId> {
  if (!isRecord(x)) return {};
  const entries = Object.entries(x).filter(
    (entry): entry is [string, FoodId] =>
      typeof entry[1] === "string" && isFood(entry[1]) && bases[entry[1]] !== undefined,
  );
  return Object.fromEntries(entries);
}

export function readPer(x: unknown): Per {
  if (!isRecord(x)) return {};
  const entries = Object.entries(x).filter(
    (entry): entry is [FoodId, number] =>
      isFood(entry[0]) && (amount(entry[1]) ?? 0) > 0 && (entry[1] as number) <= 2000,
  );
  return Object.fromEntries(entries);
}

export function readShakes(x: unknown): CustomShake[] {
  return records(x)
    .map((raw) => ({
      id: isText(raw.id) ? raw.id : newId(),
      name: isText(raw.name) ? raw.name.trim() : "",
      per: readPer(raw.per),
    }))
    .filter((shake) => shake.name && Object.keys(shake.per).length > 0);
}

function isSwap(raw: Record<string, unknown>): boolean {
  return (
    isDay(raw.day) &&
    isText(raw.member) &&
    (raw.meal === "breakfast" || raw.meal === "box") &&
    isText(raw.shake)
  );
}

/** Swaps from today on, one per person, day and meal. */
export function readShakeSwaps(x: unknown, today: IsoDate): ShakeSwap[] {
  const swaps = records(x)
    .filter(isSwap)
    .map((raw) => raw as unknown as ShakeSwap)
    .filter((swap) => swap.day >= today)
    .map(({ day, member, meal, shake }) => ({ day, member, meal, shake }));
  return [...new Map(swaps.map((swap) => [swapId(swap), swap])).values()];
}
