import { TEXTS as t } from "./data/texts.ts";
import { clampSets } from "./read-parts.ts";
import type { Entry, Hint, LoggedSet, Plan, PlanItem, Saved, Session } from "./types.ts";

export const newId = (): string => Math.random().toString(36).slice(2, 10);

/** A copy of a record without the entries that match; a fresh object, so the state notices. */
export const without = <T>(
  record: Record<string, T>,
  drop: (key: string, value: T) => boolean,
): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([key, value]) => !drop(key, value)));

const emptySets = (n: number): LoggedSet[] =>
  Array.from({ length: n }, () => ({ kg: null, reps: null, done: false }));

/** The week of a program a plan starts in: its index from 0 and whether it is light. */
export interface WeekPick {
  index: number;
  light: boolean;
}

function entryOf(item: PlanItem, week: WeekPick | undefined): Entry {
  const now = week ? item.weeks?.[week.index] : undefined;
  return {
    id: newId(),
    exercise: item.exercise,
    sets: emptySets(now?.sets ?? item.sets),
    target: {
      reps: item.reps,
      rest: item.rest,
      rpe: now ? now.rpe : item.rpe,
      light: week?.light || undefined,
      note: item.note,
    },
  };
}

/** Starts a plan for the person on screen; in a program, with the sets and RPE of the week. */
export function startSession(saved: Saved, plan: Plan | null, now: number, week?: WeekPick): void {
  saved.active[saved.person] = {
    id: newId(),
    person: saved.person,
    plan: plan?.id ?? null,
    name: plan?.name.trim() || t.log.freeName,
    start: now,
    end: null,
    week: week ? week.index + 1 : undefined,
    entries: (plan?.items ?? []).map((item) => entryOf(item, week)),
  };
}

export const activeOf = (saved: Saved): Session | undefined => saved.active[saved.person];

const entryIn = (saved: Saved, id: string) => activeOf(saved)?.entries.find((e) => e.id === id);

export function addEntry(saved: Saved, exercise: string, sets: number): void {
  activeOf(saved)?.entries.push({ id: newId(), exercise, sets: emptySets(clampSets(sets)) });
}

export function removeEntry(saved: Saved, id: string): void {
  const active = activeOf(saved);
  if (active) active.entries = active.entries.filter((e) => e.id !== id);
}

export function addSet(saved: Saved, id: string): void {
  entryIn(saved, id)?.sets.push(...emptySets(1));
}

export function removeSet(saved: Saved, id: string): void {
  const entry = entryIn(saved, id);
  if (entry && entry.sets.length > 1) entry.sets.pop();
}

export function setValue(
  saved: Saved,
  id: string,
  index: number,
  field: "kg" | "reps",
  value: number | null,
): void {
  const set = entryIn(saved, id)?.sets[index];
  if (set) set[field] = value;
}

/**
 * Ticks a set or takes the tick off. Empty fields take the hint (today's proposal); without reps
 * there is nothing to tick. True when ticked.
 */
export function tickSet(saved: Saved, id: string, index: number, hint: Hint | null): boolean {
  const set = entryIn(saved, id)?.sets[index];
  if (!set) return false;
  if (set.done) {
    set.done = false;
    return false;
  }
  return fillAndTick(set, hint);
}

function fillAndTick(set: LoggedSet, hint: Hint | null): boolean {
  set.reps ??= hint?.reps ?? null;
  if (set.reps === null) return false;
  set.kg ??= hint?.kg ?? 0;
  set.done = true;
  return true;
}

/** Saves the ticked sets and ends the workout; null when no set was ticked. */
export function finishSession(saved: Saved, now: number): Session | null {
  const active = activeOf(saved);
  if (!active) return null;
  const copy = JSON.parse(JSON.stringify(active)) as Session;
  const entries = copy.entries
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
    .filter((e) => e.sets.length);
  if (!entries.length) return null;
  const session = { ...copy, end: now, entries };
  saved.sessions.push(session);
  discardSession(saved);
  return session;
}

export function discardSession(saved: Saved): void {
  saved.active = without(saved.active, (person) => person === saved.person);
}

export function removeSession(saved: Saved, id: string): void {
  saved.sessions = saved.sessions.filter((s) => s.id !== id);
}
