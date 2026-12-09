import type { Done, LoggedSet, Metric, Past, Session } from "./types.ts";

export const doneSets = (sets: LoggedSet[]): Done[] =>
  sets.filter((s) => s.done && s.reps !== null).map((s) => ({ kg: s.kg ?? 0, reps: s.reps ?? 0 }));

/** The weight for one rep, estimated from a set (Epley, as in Strong). */
export const strength = ({ kg, reps }: Done): number => (reps <= 1 ? kg : kg * (1 + reps / 30));

export const volume = (sets: Done[]): number => sets.reduce((sum, s) => sum + s.kg * s.reps, 0);

export const totalReps = (sets: Done[]): number => sets.reduce((sum, s) => sum + s.reps, 0);

/** True when a beats b: stronger, or as strong with more reps. */
function beats(a: Done, b: Done): boolean {
  const diff = strength(a) - strength(b);
  return diff > 0 || (diff === 0 && a.reps > b.reps);
}

/** The best set: the strongest, then the one with more reps. */
export function best(sets: Done[]): Done | null {
  let top: Done | null = null;
  for (const s of sets) if (!top || beats(s, top)) top = s;
  return top;
}

/** The finished sessions of a person. */
const finishedOf = (sessions: Session[], person: string) =>
  sessions.filter((s) => s.person === person && s.end !== null);

/** Every finished session of a person with this exercise, oldest first. */
export function history(sessions: Session[], person: string, exercise: string): Past[] {
  const out: Past[] = [];
  for (const session of finishedOf(sessions, person)) {
    const sets = session.entries
      .filter((e) => e.exercise === exercise)
      .flatMap((e) => doneSets(e.sets));
    if (sets.length) out.push({ session, date: session.start, sets });
  }
  return out.sort((a, b) => a.date - b.date);
}

/** Exercises a person has done, the most recent first. */
export function doneExercises(sessions: Session[], person: string): string[] {
  const seen = new Map<string, number>();
  for (const s of finishedOf(sessions, person)) {
    for (const e of s.entries) {
      if (doneSets(e.sets).length)
        seen.set(e.exercise, Math.max(seen.get(e.exercise) ?? 0, s.start));
    }
  }
  return [...seen].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export interface Dated {
  set: Done;
  date: number;
}

export interface Records {
  heaviest: Dated | null;
  strongest: Dated | null;
}

const heavier = (a: Done, b: Done) => a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);

export function records(past: Past[]): Records {
  const out: Records = { heaviest: null, strongest: null };
  for (const p of past) {
    for (const set of p.sets) {
      if (!out.heaviest || heavier(set, out.heaviest.set)) out.heaviest = { set, date: p.date };
      if (!out.strongest || beats(set, out.strongest.set)) out.strongest = { set, date: p.date };
    }
  }
  return out;
}

/** True when a set beats every earlier set of the exercise. Needs a past. */
export function isRecord(set: Done, past: Past[]): boolean {
  if (!past.length) return false;
  const { heaviest, strongest } = records(past);
  const topKg = heaviest?.set.kg ?? 0;
  if (set.kg > 0) return set.kg > topKg || strength(set) > strength(strongest?.set ?? set);
  const reps = Math.max(...past.flatMap((p) => p.sets.map((s) => s.reps)));
  return topKg === 0 && set.reps > reps;
}

/** Any weight in the past; with body weight only the chart counts reps instead. */
export const weighted = (past: Past[]): boolean => past.some((p) => p.sets.some((s) => s.kg > 0));

export function metricValue(metric: Metric, sets: Done[]): number {
  switch (metric) {
    case "strength":
      return Math.round(strength(best(sets) ?? { kg: 0, reps: 0 }) * 2) / 2;
    case "weight":
      return Math.max(0, ...sets.map((s) => s.kg));
    case "volume":
      return volume(sets);
    case "reps":
      return Math.max(0, ...sets.map((s) => s.reps));
    case "totalReps":
      return totalReps(sets);
  }
}
