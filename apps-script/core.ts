import {
  PROTOCOL_VERSION,
  type ApplyResult,
  type Change,
  type ErrorCode,
  type TableName,
} from "../src/lib/protocol.ts";
import type { PersonId, Snapshot } from "../src/lib/types.ts";
import { applyChanges, type ApplyOutcome } from "./apply.ts";
import { readEvents, type CalendarPort } from "./calendar.ts";
import type { Context } from "./codecs.ts";
import { readPast } from "./history.ts";
import { readHousehold, readSnapshot } from "./read.ts";
import { readStatuses } from "./status.ts";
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
  /** The shared calendar "Dom"; null when "Przygotuj arkusz" has not made it yet. */
  calendar: CalendarPort | null;
  log?(error: unknown): void;
}

const MAX_CHANGES = 200;
const MAX_ID = 80;
const TABLE_NAMES: ReadonlySet<string> = new Set<TableName>([
  "tasks",
  "shopping",
  "chores",
  "expenses",
  "events",
  "status",
  "settings",
]);

type Parsed =
  { key: string; action: "load" } | { key: string; action: "apply"; changes: unknown[] };

const logger = (services: Services) => (error: unknown) => services.log?.(error);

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
  if (value.action === "delete") return value.from === undefined || isRecord(value.from);
  if (!isRecord(value.values)) return false;
  return value.action === "create" || (value.action === "update" && isRecord(value.from));
}

function validChange(value: unknown, now: Date): Change | null {
  if (!isRecord(value) || !shortId(value.id) || !shortId(value.rowId)) return null;
  if (typeof value.table !== "string" || !TABLE_NAMES.has(value.table) || !hasShape(value)) {
    return null;
  }
  const at = typeof value.at === "string" && !Number.isNaN(Date.parse(value.at));
  return { ...value, at: at ? value.at : now.toISOString() } as unknown as Change;
}

function run(request: Parsed, me: PersonId, services: Services): Snapshot | ApplyResult {
  const before = readHousehold(services.book);
  const context: Context = { people: before.people, local: services.local };
  let outcome: ApplyOutcome = { applied: [], skipped: [], conflicts: [], later: [] };
  if (request.action === "apply") {
    const now = services.now();
    const valid = request.changes.map((change) => validChange(change, now));
    const person = before.people.find((item) => item.id === me) ?? before.people[0];
    const changes = valid.filter((change): change is Change => change !== null);
    const past = readPast(services.book);
    const extras = {
      calendar: services.calendar,
      today: context.local(now).date,
      log: logger(services),
    };
    outcome = applyChanges(services.book, context, person, changes, past, extras);
    const invalid = request.changes.filter((_, index) => valid[index] === null);
    outcome.skipped.push(...invalid.map((change) => String(isRecord(change) ? change.id : "")));
  }
  const household = readHousehold(services.book);
  const snapshot: Snapshot = {
    ...readSnapshot(services.book, household, context, me, services.newId),
    statuses: readStatuses(services.book, context),
  };
  return request.action === "load" ? snapshot : { ...outcome, snapshot };
}

/** The calendar is read after the lock is free: it needs no lock and takes the longest. */
function withEvents(data: Snapshot | ApplyResult, services: Services): Snapshot | ApplyResult {
  const sheet = "snapshot" in data ? data.snapshot : data;
  const today = services.local(services.now()).date;
  const snapshot = {
    ...sheet,
    ...readEvents(services.calendar, sheet.household, today, logger(services)),
  };
  return "snapshot" in data ? { ...data, snapshot } : snapshot;
}

export function handle(body: string, services: Services): string {
  const request = parse(body);
  if (!request) return failure("bad-request");
  try {
    const me = personFor(request.key, services);
    if (!me) return failure("bad-key");
    const data = services.exclusive(() => run(request, me, services));
    if (data === "busy") return failure("busy");
    return reply({ ok: true, data: withEvents(data, services) });
  } catch (error) {
    services.log?.(error);
    return failure("internal");
  }
}
