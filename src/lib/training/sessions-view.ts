import { TEXTS as t } from "./data/texts.ts";
import { isTimed, nameOf } from "./exercises.ts";
import { best, doneSets, history, isRecord, records, volume, weighted } from "./stats.ts";
import { amountChange, change, sessionSets } from "./text.ts";
import type { Change, Done, Metric, Past, Saved, Session } from "./types.ts";

/** The finished workouts of the person on screen, newest first. */
export const sessionsOf = (saved: Saved): Session[] =>
  saved.sessions.filter((s) => s.person === saved.person).sort((a, b) => b.start - a.start);

/** The workout before this one with the same plan and person. */
export function previousSamePlan(sessions: Session[], session: Session): Session | undefined {
  return sessions
    .filter(
      (s) => s.person === session.person && s.start < session.start && s.plan === session.plan,
    )
    .sort((a, b) => b.start - a.start)[0];
}

export interface Against {
  date: number;
  change: Change;
}

/** The volume of a workout against the one before with the same plan. */
export function volumeAgainst(sessions: Session[], session: Session): Against | null {
  const earlier = previousSamePlan(sessions, session);
  if (!earlier) return null;
  const diff = volume(sessionSets(session)) - volume(sessionSets(earlier));
  return { date: earlier.start, change: amountChange(diff, t.units.kg) };
}

export interface BestLine {
  id: string;
  name: string;
  timed: boolean;
  top: Done;
  diff: Change | null;
  record: boolean;
}

/** The best set of every exercise of a finished workout, against the workout before. */
export function bestLines(saved: Saved, session: Session): BestLine[] {
  const lines: BestLine[] = [];
  for (const entry of session.entries) {
    const top = best(doneSets(entry.sets));
    if (!top) continue;
    const earlier = history(saved.sessions, session.person, entry.exercise).filter(
      (p) => p.date < session.start,
    );
    const prev = best(earlier.at(-1)?.sets ?? []);
    lines.push({
      id: entry.id,
      name: nameOf(entry.exercise, saved.own),
      timed: isTimed(entry.exercise, saved.own),
      top,
      diff: prev ? change(top, prev) : null,
      record: isRecord(top, earlier),
    });
  }
  return lines;
}

export interface ProgressRow {
  id: string;
  date: number;
  top: Done;
  diff: Change | null;
}

/** Every workout's best set with the change against the one before, newest first. */
export function progressRows(past: Past[]): ProgressRow[] {
  return past
    .map((p, i) => {
      const top = best(p.sets) ?? { kg: 0, reps: 0 };
      const prev = i ? best(past[i - 1].sets) : null;
      return { id: p.session.id, date: p.date, top, diff: prev ? change(top, prev) : null };
    })
    .reverse();
}

/** The measures a chart offers: with weight strength, weight and volume; without, reps. */
export const metricsFor = (past: Past[]): Metric[] =>
  weighted(past) ? ["strength", "weight", "volume"] : ["reps", "totalReps"];

/** The heaviest set gets its own line only when it is not the best one. */
export function heaviestApart(past: Past[]): boolean {
  const { heaviest, strongest } = records(past);
  if (!weighted(past) || !heaviest) return false;
  return heaviest.set.kg !== strongest?.set.kg || heaviest.set.reps !== strongest.set.reps;
}
