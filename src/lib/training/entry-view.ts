import { WEIGHT_STEP } from "./data/exercises.ts";
import { TEXTS as t } from "./data/texts.ts";
import { fill, formatKg, NB, round2 } from "./format.ts";
import { kindOf, nameOf } from "./exercises.ts";
import { path, suggest } from "./progression.ts";
import { history } from "./stats.ts";
import type { Done, Entry, Hint, Kind, LoggedSet, Past, Saved } from "./types.ts";

type Field = "kg" | "reps";

const hasKg = (hint: Hint | null | undefined): hint is Hint & { kg: number } =>
  typeof hint?.kg === "number";

/** One set's proposal moved by the kg changed above, else the set above it with the planned reps. */
function moveHint(own: Hint | undefined, moved: number, above: LoggedSet | undefined): Hint | null {
  if (hasKg(own)) return { kg: round2(Math.max(0, own.kg + moved)), reps: own.reps };
  if (above?.done) return { kg: above.kg ?? 0, reps: own?.reps ?? above.reps ?? null };
  return own ?? null;
}

/**
 * What each empty field becomes on tick: the proposal, moved by the kg changed on the sets above,
 * else the set above it with the planned reps.
 */
export function readyHints(entry: Entry, hints: Hint[]): (Hint | null)[] {
  let moved = 0;
  return entry.sets.map((set, i): Hint | null => {
    const hint = moveHint(hints[i], moved, entry.sets[i - 1]);
    if (set.kg !== null && hasKg(hint)) moved += set.kg - hint.kg;
    return hint;
  });
}

/** How much - and + move a field: a plate in kg, a rep, 5 seconds. */
export function stepOf(kind: Kind | undefined, field: Field): number {
  if (field === "reps") return kind === "timed" ? 5 : 1;
  return WEIGHT_STEP[kind ?? "machine"] || WEIGHT_STEP.barbell;
}

/** - or + on a field, from what it shows: typed, else the proposal. */
export function nudged(shown: number, by: number, field: Field): number {
  return Math.min(field === "kg" ? 1000 : 999, round2(Math.max(0, shown + by)));
}

/** "2,5 kg" when the proposal goes up from last time. */
export function heavierText(hints: Hint[], last: Done[] | undefined): string {
  const up = (hints[0]?.kg ?? 0) - (last?.[0]?.kg ?? 0);
  return last?.length && up > 0 ? `${formatKg(up)}${NB}${t.units.kg}` : "";
}

/** Double progression for this exercise, in words. */
export function ruleText(entry: Entry, kind: Kind | undefined): string {
  const range = entry.target?.reps;
  if (entry.target?.light) return t.log.ruleLight;
  if (!range) return t.log.ruleFree;
  if (kind === "timed") return fill(t.log.ruleTimed, { low: `${range[0]}${NB}${t.units.seconds}` });
  const step = WEIGHT_STEP[kind ?? "machine"];
  if (!step) return fill(t.log.ruleBody, { high: range[1] });
  return fill(t.log.rule, {
    high: range[1],
    low: range[0],
    step: `${formatKg(step)}${NB}${t.units.kg}`,
  });
}

/** Today and the workouts after it, if each goes to plan. */
export function aheadOf(entry: Entry, last: Done[] | undefined, kind: Kind | undefined): Done[][] {
  if (!entry.target?.reps || entry.target.light || kind === "timed") return [];
  return path(entry.target, last, entry.sets.length, kind, 4);
}

export interface EntryView {
  name: string;
  kind: Kind | undefined;
  timed: boolean;
  past: Past[];
  last: Past | undefined;
  /** What each field shows in grey and becomes on tick. */
  hints: (Hint | null)[];
  /** The first set not ticked, or -1. */
  current: number;
  /** The weight step up from last time, in words, or "". */
  up: string;
}

export function entryView(saved: Saved, entry: Entry): EntryView {
  const kind = kindOf(entry.exercise, saved.own);
  const past = history(saved.sessions, saved.person, entry.exercise);
  const last = past.at(-1);
  const proposal = suggest(entry.target, last?.sets, entry.sets.length, kind);
  return {
    name: nameOf(entry.exercise, saved.own),
    kind,
    timed: kind === "timed",
    past,
    last,
    hints: readyHints(entry, proposal),
    current: entry.sets.findIndex((s) => !s.done),
    up: entry.target?.light ? "" : heavierText(proposal, last?.sets),
  };
}
