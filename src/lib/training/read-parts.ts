import { MAX_SETS } from "./data/exercises.ts";
import { TEXTS as t } from "./data/texts.ts";
import type {
  Entry,
  ExerciseDef,
  Follow,
  LoggedSet,
  Plan,
  PlanItem,
  Program,
  Session,
  Target,
  WeekSets,
} from "./types.ts";

export type Raw = Record<string, unknown>;

export const isRaw = (x: unknown): x is Raw =>
  typeof x === "object" && x !== null && !Array.isArray(x);

export const isText = (x: unknown): x is string => typeof x === "string";

/** A finite number from 0 up, else null. */
export const amount = (x: unknown): number | null =>
  typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : null;

/** The sound items of a list; anything else gives an empty list. */
export const list = <T>(x: unknown, parse: (item: unknown) => T | null): T[] =>
  Array.isArray(x) ? x.map(parse).filter((item): item is T => item !== null) : [];

export const clampSets = (n: number): number => Math.min(MAX_SETS, Math.max(1, Math.round(n)));

export const range = (x: unknown): [number, number] | undefined => {
  if (!Array.isArray(x) || x.length !== 2) return undefined;
  const [low, high] = x.map(amount);
  return low !== null && high !== null && low <= high ? [low, high] : undefined;
};

export const rpeOf = (x: unknown): number | null => {
  const n = amount(x);
  return n !== null && n <= 10 ? n : null;
};

const optionalText = (x: unknown) => (isText(x) ? x : undefined);
const optionalAmount = (x: unknown) => amount(x) ?? undefined;

const readSet = (x: unknown): LoggedSet | null =>
  isRaw(x) ? { kg: amount(x.kg), reps: amount(x.reps), done: x.done === true } : null;

function readTarget(x: unknown): Target | undefined {
  if (!isRaw(x)) return undefined;
  return {
    reps: range(x.reps),
    rest: optionalAmount(x.rest),
    rpe: rpeOf(x.rpe),
    light: x.light === true || undefined,
    note: optionalText(x.note),
  };
}

const readEntry = (x: unknown): Entry | null =>
  isRaw(x) && isText(x.id) && isText(x.exercise)
    ? { id: x.id, exercise: x.exercise, sets: list(x.sets, readSet), target: readTarget(x.target) }
    : null;

export function readSession(x: unknown): Session | null {
  if (!isRaw(x) || !isText(x.id) || !isText(x.person)) return null;
  const start = amount(x.start);
  if (start === null) return null;
  return {
    id: x.id,
    person: x.person,
    plan: isText(x.plan) ? x.plan : null,
    name: isText(x.name) ? x.name : t.log.freeName,
    start,
    end: amount(x.end),
    entries: list(x.entries, readEntry),
    week: optionalAmount(x.week),
  };
}

const readWeek = (w: unknown): WeekSets | null =>
  isRaw(w) ? { sets: clampSets(amount(w.sets) ?? 3), rpe: rpeOf(w.rpe) } : null;

function readItem(i: unknown): PlanItem | null {
  if (!isRaw(i) || !isText(i.exercise)) return null;
  const weeks = list(i.weeks, readWeek);
  return {
    exercise: i.exercise,
    sets: clampSets(amount(i.sets) ?? 3),
    reps: range(i.reps),
    rest: optionalAmount(i.rest),
    rpe: rpeOf(i.rpe),
    weeks: weeks.length ? weeks : undefined,
    note: optionalText(i.note),
  };
}

export const readPlan = (x: unknown): Plan | null =>
  isRaw(x) && isText(x.id) && isText(x.name)
    ? { id: x.id, name: x.name, items: list(x.items, readItem), program: optionalText(x.program) }
    : null;

export const readProgram = (x: unknown): Program | null =>
  isRaw(x) && isText(x.id) && isText(x.name) && Array.isArray(x.plans)
    ? {
        id: x.id,
        name: x.name,
        plans: x.plans.filter(isText),
        weeks: Math.max(1, amount(x.weeks) ?? 1),
        deload: optionalAmount(x.deload),
      }
    : null;

export const readOwn = (e: unknown): ExerciseDef | null =>
  isRaw(e) && isText(e.id) && isText(e.name) ? { id: e.id, name: e.name } : null;

/** A followed program, kept only when the program is there. */
export function readFollow(x: unknown, programs: Program[], now: number): Follow | null {
  if (!isRaw(x) || !isText(x.program)) return null;
  const id = x.program;
  if (!programs.some((p) => p.id === id)) return null;
  const shift = typeof x.shift === "number" && Number.isFinite(x.shift) ? Math.round(x.shift) : 0;
  return { program: id, from: amount(x.from) ?? now, shift };
}
