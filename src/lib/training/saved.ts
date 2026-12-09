import { DEFAULT_PLANS, DEFAULT_REST, REST_CHOICES } from "./data/exercises.ts";
import {
  amount,
  isRaw,
  isText,
  list,
  readFollow,
  readOwn,
  readPlan,
  readProgram,
  readSession,
  type Raw,
} from "./read-parts.ts";
import type { Follow, Person, Plan, Program, Saved, Session } from "./types.ts";

/** What a new phone starts with: one person, the two default plans, no workouts. */
export function fresh(person: Person): Saved {
  return {
    people: [{ ...person }],
    person: person.id,
    own: [],
    plans: structuredClone(DEFAULT_PLANS),
    sessions: [],
    active: {},
    rest: DEFAULT_REST,
    programs: [],
    follow: {},
  };
}

/** One of the rest choices, else the default. */
export function restOf(x: unknown): number {
  const rest = amount(x);
  return REST_CHOICES.find((c) => c.seconds === rest)?.seconds ?? DEFAULT_REST;
}

const readPerson = (p: unknown): Person | null =>
  isRaw(p) && isText(p.id) && isText(p.name) ? { id: p.id, name: p.name } : null;

function readActive(raw: unknown, ids: Set<string>): Record<string, Session> {
  const active: Record<string, Session> = {};
  if (!isRaw(raw)) return active;
  for (const [id, value] of Object.entries(raw)) {
    const session = readSession(value);
    if (ids.has(id) && session) active[id] = { ...session, person: id, end: null };
  }
  return active;
}

function readFollows(raw: unknown, ids: Set<string>, programs: Program[]): Record<string, Follow> {
  const follow: Record<string, Follow> = {};
  if (!isRaw(raw)) return follow;
  for (const [id, value] of Object.entries(raw)) {
    const one = readFollow(value, programs, 0);
    if (ids.has(id) && one) follow[id] = one;
  }
  return follow;
}

function readSaved(raw: Raw, people: Person[]): Saved {
  const ids = new Set(people.map((p) => p.id));
  const programs = list(raw.programs, readProgram);
  return {
    people,
    person: isText(raw.person) && ids.has(raw.person) ? raw.person : people[0].id,
    own: list(raw.own, readOwn),
    plans: list(raw.plans, readPlan),
    sessions: list(raw.sessions, readSession).filter((s) => ids.has(s.person) && s.end !== null),
    active: readActive(raw.active, ids),
    rest: restOf(raw.rest),
    programs,
    follow: readFollows(raw.follow, ids, programs),
  };
}

/** Checks saved or imported data and keeps what is sound; null if it is not ours. */
export function read(raw: unknown): Saved | null {
  if (!isRaw(raw)) return null;
  const people = list(raw.people, readPerson);
  return people.length ? readSaved(raw, people) : null;
}

/** The data of a backup file, or null when the file is not a Trening backup. */
export function restore(text: string): Saved | null {
  try {
    const raw: unknown = JSON.parse(text);
    return isRaw(raw) && raw.app === "trening" ? read(raw.data) : null;
  } catch {
    return null;
  }
}

/** The backup file, the same as the portfolio app wrote: the saved state with a label. */
export function backupText(saved: Saved, now: Date): string {
  return JSON.stringify(
    { app: "trening", version: 1, exported: now.toISOString(), data: saved },
    null,
    1,
  );
}

/** "trening-2026-12-09.json" */
export function backupName(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `trening-${now.getFullYear()}-${month}-${day}.json`;
}

/** True while the plans are the defaults and there is no program: a link takes over without asking. */
export function untouchedPlans(plans: Plan[], programs: Program[]): boolean {
  return !programs.length && JSON.stringify(plans) === JSON.stringify(DEFAULT_PLANS);
}
