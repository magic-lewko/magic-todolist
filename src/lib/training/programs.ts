import { amount, clampSets, isRaw, isText, list, range, rpeOf } from "./read-parts.ts";
import type { Plan, PlanItem, Program } from "./types.ts";

export interface LoadedPrograms {
  programs: Program[];
  plans: Plan[];
}

/** One item of a programs file: sets and RPE per week, the rest as a range in minutes. */
function readFileItem(i: unknown): PlanItem | null {
  if (!isRaw(i) || !isText(i.exercise) || !Array.isArray(i.sets) || !i.sets.length) return null;
  const rpe: unknown[] = Array.isArray(i.rpe) ? i.rpe : [];
  const weeks = i.sets.map((n: unknown, w) => ({
    sets: clampSets(amount(n) ?? 3),
    rpe: rpeOf(rpe[w]),
  }));
  const rest = range(i.rest);
  return {
    exercise: i.exercise,
    sets: weeks[0].sets,
    reps: range(i.reps),
    rest: rest ? Math.round(rest[0] + rest[1]) * 30 : undefined,
    rpe: weeks[0].rpe,
    weeks,
    note: isText(i.note) ? i.note : undefined,
  };
}

const readFilePlan =
  (program: string) =>
  (x: unknown): Plan | null => {
    if (!isRaw(x) || !isText(x.id) || !isText(x.name)) return null;
    const items = list(x.items, readFileItem);
    return items.length ? { id: x.id, name: x.name, items, program } : null;
  };

function readFileProgram(p: unknown): LoadedPrograms | null {
  if (!isRaw(p) || !isText(p.id) || !isText(p.name)) return null;
  const plans = list(p.plans, readFilePlan(p.id));
  if (!plans.length) return null;
  const weeks = Math.max(...plans.flatMap((x) => x.items.map((i) => i.weeks?.length ?? 1)));
  const program: Program = {
    id: p.id,
    name: p.name,
    plans: plans.map((x) => x.id),
    weeks,
    deload: amount(p.deload) ?? undefined,
  };
  return { programs: [program], plans };
}

/**
 * A file of programs ({app:"trening",kind:"programs"}): each with its plans, every item with a rep
 * range, a rest range in minutes and the sets and RPE of every week. Null when it holds none.
 */
export function readPrograms(text: string): LoadedPrograms | null {
  try {
    const raw: unknown = JSON.parse(text);
    if (!isRaw(raw) || raw.app !== "trening" || raw.kind !== "programs") return null;
    const found = list(raw.programs, readFileProgram);
    if (!found.length) return null;
    return {
      programs: found.flatMap((f) => f.programs),
      plans: found.flatMap((f) => f.plans),
    };
  } catch {
    return null;
  }
}
