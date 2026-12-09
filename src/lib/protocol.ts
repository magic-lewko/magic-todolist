import type { Snapshot } from "./types.ts";

/**
 * Contract between the app and the Apps Script web app next to the sheet (apps-script/).
 *
 * - One POST with Content-Type text/plain: a web app has no OPTIONS handler, so anything that needs a
 *   CORS preflight (JSON content type, custom headers) fails.
 * - The person's key travels in the body, never in a header or in the URL.
 * - Apps Script answers HTTP 200 even when the script crashes or hits a quota, and then the body is HTML.
 *   So only our own JSON counts as an answer; anything else means "try again later", never "saved".
 * - Every change carries an id made on the phone. The script remembers applied ids in the history tab,
 *   so sending the same change twice is harmless.
 * - An update carries the values the fields had on the phone (`from`). The script writes it only when the
 *   sheet still has them, so a change sent late cannot undo a newer change of the other person.
 */

export const PROTOCOL_VERSION = 1;

/** Rows of the sheet. */
export type SheetTable = "tasks" | "shopping" | "chores" | "expenses";

/**
 * Besides the sheet rows: "events" are events of the "Dom" calendar (create only), "status" has one
 * row per person (rowId = person id, values label and until; empty label = back to the calendar),
 * and "settings" has the rows "mode" (value `mode`) and "budget" (value `budget`, the text of
 * Ustawienia "budzet").
 */
export type TableName = SheetTable | "events" | "status" | "settings";

export type CellValue = string | number | boolean | null;

export type FieldValues = Record<string, CellValue>;

interface ChangeBase {
  id: string;
  table: TableName;
  rowId: string;
  at: string;
}

export interface CreateChange extends ChangeBase {
  action: "create";
  values: FieldValues;
}

export interface UpdateChange extends ChangeBase {
  action: "update";
  values: FieldValues;
  from: FieldValues;
}

export interface DeleteChange extends ChangeBase {
  action: "delete";
  /** When given, the row is deleted only if it still has these values. */
  from?: FieldValues;
}

export type Change = CreateChange | UpdateChange | DeleteChange;

export type RequestBody = { action: "load" } | { action: "apply"; changes: Change[] };

export type ScriptRequest = RequestBody & { v: number; key: string };

export interface ApplyResult {
  applied: string[];
  skipped: string[];
  conflicts: string[];
  /** Waiting for the calendar "Dom" (missing or failing): the phone keeps them and sends them later. */
  later?: string[];
  snapshot: Snapshot;
}

export type ErrorCode = "bad-key" | "busy" | "bad-request" | "internal";

export type ScriptReply<T> =
  | { kind: "ok"; data: T }
  | { kind: "unauthorized" }
  | { kind: "rejected"; error: string }
  | { kind: "retry"; reason: string }
  | { kind: "outdated"; scriptVersion: number };

const RETRY_ERRORS: ReadonlySet<string> = new Set<ErrorCode>(["busy", "internal"]);

export const REQUEST_HEADERS = { "Content-Type": "text/plain;charset=utf-8" } as const;

export function encodeRequest(key: string, body: RequestBody): string {
  return JSON.stringify({ v: PROTOCOL_VERSION, key, ...body });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function refusal<T>(error: unknown): ScriptReply<T> {
  const code = typeof error === "string" ? error : "unknown";
  if (code === "bad-key") return { kind: "unauthorized" };
  if (RETRY_ERRORS.has(code)) return { kind: "retry", reason: code };
  return { kind: "rejected", error: code };
}

export function readReply<T>(body: string): ScriptReply<T> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return { kind: "retry", reason: "not-json" };
  }
  if (!isRecord(parsed) || typeof parsed.ok !== "boolean" || typeof parsed.v !== "number") {
    return { kind: "retry", reason: "unknown-shape" };
  }
  if (parsed.v !== PROTOCOL_VERSION) return { kind: "outdated", scriptVersion: parsed.v };
  if (!parsed.ok) return refusal(parsed.error);
  return { kind: "ok", data: parsed.data as T };
}

type RandomFill = (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;

export function newId(
  prefix: string,
  fill: RandomFill = (bytes) => crypto.getRandomValues(bytes),
): string {
  const bytes = fill(new Uint8Array(8));
  return `${prefix}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
