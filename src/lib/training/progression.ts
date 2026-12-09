import { DELOAD_SHARE, WEIGHT_STEP } from "./data/exercises.ts";
import { round2 } from "./format.ts";
import { stepText } from "./text.ts";
import type { Done, Hint, Kind, Program, Session, Target } from "./types.ts";

const mod = (n: number, m: number) => ((n % m) + m) % m;
const roundTo = (n: number, step: number) => round2(Math.round(n / step) * step);

interface Rule {
  range?: [number, number];
  light: boolean;
  timed: boolean;
  step: number;
  /** Every set of last time reached the top of the range. */
  top: boolean;
}

function ruleOf(
  target: Target | undefined,
  last: Done[] | undefined,
  kind: Kind | undefined,
): Rule {
  const range = target?.reps;
  return {
    range,
    light: !!target?.light,
    timed: kind === "timed",
    step: WEIGHT_STEP[kind ?? "machine"],
    top: !!range && !!last?.length && last.every((set) => set.reps >= range[1]),
  };
}

const clampReps = (reps: number, [low, high]: [number, number]) =>
  Math.min(high, Math.max(low, reps));

/** The reps of today and the weight before a light week takes its share. */
function nextReps(base: Done, rule: Rule): Done {
  const range = rule.range;
  if (!range) return base;
  if (rule.timed) return { kg: base.kg, reps: Math.max(range[0], base.reps) };
  if (rule.light) return { kg: base.kg, reps: clampReps(base.reps, range) };
  if (rule.top && rule.step && base.kg > 0) return { kg: base.kg + rule.step, reps: range[0] };
  return { kg: base.kg, reps: clampReps(base.reps + 1, range) };
}

/** One set of today from the same set of last time. */
function nextSet(base: Done, rule: Rule): Done {
  const { kg, reps } = nextReps(base, rule);
  const light = rule.light && kg > 0;
  return { kg: light ? roundTo(kg * DELOAD_SHARE, rule.step || 0.5) : kg, reps };
}

/**
 * Today's sets of an exercise, from last time by double progression: when every set reached the
 * top of the rep range, the weight goes up a step and the reps back to the bottom; otherwise the
 * same weight and a rep more, up to the top. In a light week the weights go down and the reps
 * stay. A timed exercise aims at least at its time. Without a past only the reps are known.
 */
export function suggest(
  target: Target | undefined,
  last: Done[] | undefined,
  sets: number,
  kind: Kind | undefined,
): Hint[] {
  const rule = ruleOf(target, last, kind);
  return Array.from({ length: sets }, (_, i) => {
    const base = last?.[i] ?? last?.at(-1);
    return base ? nextSet(base, rule) : { kg: null, reps: rule.range?.[0] ?? null };
  });
}

const known = (hints: Hint[]): Done[] | null =>
  hints.every((h) => h.kg !== null && h.reps !== null)
    ? hints.map((h) => ({ kg: h.kg ?? 0, reps: h.reps ?? 0 }))
    : null;

/**
 * The workouts ahead if each goes to plan: today's proposal, then the next ones by the same double
 * progression, until nothing changes. Empty while the weight is unknown.
 */
export function path(
  target: Target | undefined,
  last: Done[] | undefined,
  sets: number,
  kind: Kind | undefined,
  steps: number,
): Done[][] {
  const out: Done[][] = [];
  let before = last;
  while (out.length < steps) {
    const next = known(suggest(target, before, sets, kind));
    const prev = out.at(-1);
    if (!next || (prev && stepText(prev) === stepText(next))) break;
    out.push(next);
    before = next;
  }
  return out;
}

export interface Standing {
  /** The week, from 0. */
  week: number;
  /** The plan to do next. */
  next: string;
  light: boolean;
}

/**
 * Where a person is in a program: counted from the finished workouts of its plans since the person
 * took it up, moved by whole weeks by hand.
 */
export function standing(
  program: Program,
  sessions: Session[],
  person: string,
  from: number,
  shift: number,
): Standing {
  const done = sessions.filter(
    (s) =>
      s.person === person &&
      s.end !== null &&
      s.start >= from &&
      !!s.plan &&
      program.plans.includes(s.plan),
  ).length;
  const per = Math.max(1, program.plans.length);
  const week = mod(Math.floor(done / per) + shift, Math.max(1, program.weeks));
  return { week, next: program.plans[done % per], light: program.deload === week + 1 };
}
