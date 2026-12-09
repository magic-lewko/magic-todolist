import { cleanName, findByName } from "./exercises.ts";
import { clampSets } from "./read-parts.ts";
import type { Plan, Program, Saved, SentPlans } from "./types.ts";
import { newId, without } from "./workout.ts";

const planIn = (saved: Saved, id: string) => saved.plans.find((p) => p.id === id);

export function addPlan(saved: Saved, name: string): string {
  const id = newId();
  saved.plans.push({ id, name, items: [] });
  return id;
}

export function removePlan(saved: Saved, id: string): void {
  saved.plans = saved.plans.filter((p) => p.id !== id);
}

export function addPlanItem(saved: Saved, planId: string, exercise: string): void {
  planIn(saved, planId)?.items.push({ exercise, sets: 3 });
}

export function removePlanItem(saved: Saved, planId: string, index: number): void {
  planIn(saved, planId)?.items.splice(index, 1);
}

export function setPlanSets(saved: Saved, planId: string, index: number, sets: number): void {
  const item = planIn(saved, planId)?.items[index];
  if (item) item.sets = clampSets(sets);
}

/** Adds an exercise of one's own, or finds one with the same name. Its id. */
export function addOwn(saved: Saved, name: string): string {
  const same = findByName(name, saved.own);
  if (same) return same.id;
  const id = `own-${newId()}`;
  saved.own.push({ id, name: cleanName(name) });
  return id;
}

/** The person on screen takes up a program from its first week; null goes back to plans in turn. */
export function followProgram(saved: Saved, id: string | null, now: number): void {
  if (id) saved.follow[saved.person] = { program: id, from: now, shift: 0 };
  else saved.follow = without(saved.follow, (person) => person === saved.person);
}

export function shiftWeek(saved: Saved, by: number): void {
  const follow = saved.follow[saved.person];
  if (follow) follow.shift += by;
}

/** Adds programs with their plans; ones with the same id are replaced. */
export function addPrograms(saved: Saved, programs: Program[], plans: Plan[]): void {
  const ids = new Set(programs.map((p) => p.id));
  const planIds = new Set(plans.map((p) => p.id));
  saved.programs = [...saved.programs.filter((p) => !ids.has(p.id)), ...programs];
  saved.plans = [...saved.plans.filter((p) => !planIds.has(p.id)), ...plans];
}

/** Takes its plans too, and stops following it; the history stays. */
export function removeProgram(saved: Saved, id: string): void {
  saved.programs = saved.programs.filter((p) => p.id !== id);
  saved.plans = saved.plans.filter((p) => p.program !== id);
  saved.follow = without(saved.follow, (_, follow) => follow.program === id);
}

/** Plans from a link in place of the ones here. The workouts stay, and so does a program followed. */
export function takePlans(saved: Saved, sent: SentPlans): void {
  const ids = new Set(saved.own.map((e) => e.id));
  saved.own = [...saved.own, ...sent.own.filter((e) => !ids.has(e.id))];
  saved.plans = sent.plans;
  saved.programs = sent.programs;
  saved.rest = sent.rest;
  saved.follow = without(
    saved.follow,
    (_, follow) => !sent.programs.some((p) => p.id === follow.program),
  );
  if (sent.follow && !saved.follow[saved.person]) saved.follow[saved.person] = sent.follow;
}
