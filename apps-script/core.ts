import {
  PROTOCOL_VERSION,
  type ApplyResult,
  type Change,
  type ErrorCode,
} from "../src/lib/protocol.ts";
import type { PersonId, Snapshot } from "../src/lib/types.ts";
import { applyChanges } from "./apply.ts";
import type { Context } from "./codecs.ts";
import { readPast } from "./history.ts";
import { readHousehold, readSnapshot } from "./read.ts";
import { TABLES } from "./schema.ts";
import type { Workbook } from "./workbook.ts";

/** The whole request handling without Google services, so Vitest and the e2e fake can run it. */

export interface Services {
  book: Workbook;
  keys(): Partial<Record<PersonId, string>>;
  local: Context["local"];
  newId(prefix: string): string;
  now(): Date;
  /** Runs `work` alone (the script lock) or returns "busy" when another call holds it too long. */
  exclusive<T>(work: () => T): T | "busy";
  log?(error: unknown): void;
}

const MAX_CHANGES = 200;
const MAX_ID = 80;

type Parsed =
  { key: string; action: "load" } | { key: string; action: "apply"; changes: unknown[] };

const reply = (body: object) => JSON.stringify({ v: PROTOCOL_VERSION, ...body });
const failure = (error: ErrorCode) => reply({ ok: false, error });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parse(body: string): Parsed | null {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }
  if (!isRecord(value) || value.v !== PROTOCOL_VERSION || typeof value.key !== "string")
    return null;
  if (value.action === "load") return { key: value.key, action: "load" };
  if (value.action !== "apply" || !Array.isArray(value.changes)) return null;
  if (value.changes.length > MAX_CHANGES) return null;
  return { key: value.key, action: "apply", changes: value.changes };
}

/** Compares the whole key every time, so the answer time says nothing about how much matched. */
function sameKey(given: string, stored: string): boolean {
  let difference = given.length ^ stored.length;
  for (let index = 0; index < stored.length; index += 1) {
    difference |= stored.charCodeAt(index) ^ given.charCodeAt(index % (given.length || 1));
  }
  return difference === 0;
}

function personFor(key: string, services: Services): PersonId | null {
  if (key.length < 32) return null;
  const keys = services.keys();
  const match = Object.entries(keys).find(([, stored]) => stored && sameKey(key, stored));
  return match ? match[0] : null;
}

const shortId = (value: unknown) =>
  typeof value === "string" && value.length > 0 && value.length <= MAX_ID;

function hasShape(value: Record<string, unknown>): boolean {
  if (value.action === "delete") return true;
  if (!isRecord(value.values)) return false;
  return value.action === "create" || (value.action === "update" && isRecord(value.from));
}

function validChange(value: unknown, now: Date): Change | null {
  if (!isRecord(value) || !shortId(value.id) || !shortId(value.rowId)) return null;
  if (typeof value.table !== "string" || !(value.table in TABLES) || !hasShape(value)) return null;
  const at = typeof value.at === "string" && !Number.isNaN(Date.parse(value.at));
  return { ...value, at: at ? value.at : now.toISOString() } as unknown as Change;
}

function run(request: Parsed, me: PersonId, services: Services): Snapshot | ApplyResult {
  const household = readHousehold(services.book);
  const context: Context = { people: household.people, local: services.local };
  let outcome = { applied: [] as string[], skipped: [] as string[], conflicts: [] as string[] };
  if (request.action === "apply") {
    const now = services.now();
    const valid = request.changes.map((change) => validChange(change, now));
    const person = household.people.find((item) => item.id === me) ?? household.people[0];
    const changes = valid.filter((change): change is Change => change !== null);
    outcome = applyChanges(services.book, context, person, changes, readPast(services.book));
    const invalid = request.changes.filter((_, index) => valid[index] === null);
    outcome.skipped.push(...invalid.map((change) => String(isRecord(change) ? change.id : "")));
  }
  const snapshot = readSnapshot(services.book, household, context, me, services.newId);
  return request.action === "load" ? snapshot : { ...outcome, snapshot };
}

export function handle(body: string, services: Services): string {
  const request = parse(body);
  if (!request) return failure("bad-request");
  try {
    const me = personFor(request.key, services);
    if (!me) return failure("bad-key");
    const data = services.exclusive(() => run(request, me, services));
    if (data === "busy") return failure("busy");
    return reply({ ok: true, data });
  } catch (error) {
    services.log?.(error);
    return failure("internal");
  }
}
