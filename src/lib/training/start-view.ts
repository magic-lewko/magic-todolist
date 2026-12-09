import { standing, type Standing } from "./progression.ts";
import type { Plan, Program, Saved, Session } from "./types.ts";
import type { WeekPick } from "./workout.ts";

/** When each plan was last done by this person. */
export function lastOfPlans(sessions: Session[], person: string): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions)
    if (s.person === person && s.plan) map.set(s.plan, Math.max(map.get(s.plan) ?? 0, s.start));
  return map;
}

export interface StartView {
  program: Program | undefined;
  place: Standing | null;
  /** The plans offered first: the program's in order, else the plans outside programs. */
  shown: Plan[];
  /** The rest, folded under "Inne plany". */
  others: Plan[];
  /** The plan to do next: the program's next, else the one not done for the longest. */
  next: string | null;
  last: Map<string, number>;
}

const plansByIds = (plans: Plan[], ids: string[]) =>
  ids.map((id) => plans.find((p) => p.id === id)).filter((p): p is Plan => !!p);

function nextOf(shown: Plan[], last: Map<string, number>): string | null {
  const ready = shown.filter((p) => p.items.length);
  if (!ready.length) return null;
  const when = (p: Plan) => last.get(p.id) ?? 0;
  return ready.reduce((a, b) => (when(b) < when(a) ? b : a)).id;
}

export function startView(saved: Saved): StartView {
  const follow = saved.follow[saved.person];
  const program = follow && saved.programs.find((p) => p.id === follow.program);
  const place =
    program && follow
      ? standing(program, saved.sessions, saved.person, follow.from, follow.shift)
      : null;
  const shown = program
    ? plansByIds(saved.plans, program.plans)
    : saved.plans.filter((p) => !p.program);
  const last = lastOfPlans(saved.sessions, saved.person);
  return {
    program,
    place,
    shown,
    others: saved.plans.filter((p) => !shown.includes(p)),
    next: place ? place.next : nextOf(shown, last),
    last,
  };
}

/** The week a plan starts in, when it belongs to the program followed. */
export function weekFor(view: StartView, plan: Plan | null): WeekPick | undefined {
  if (!view.place || !plan || plan.program !== view.program?.id) return undefined;
  return { index: view.place.week, light: view.place.light };
}
