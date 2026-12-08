/**
 * Contract between the app and the Apps Script web app next to the sheet (the script comes in T2).
 *
 * - One POST with Content-Type text/plain: a web app has no OPTIONS handler, so anything that needs a
 *   CORS preflight (JSON content type, custom headers) fails.
 * - The household key travels in the body, never in a header or in the URL.
 * - Apps Script answers HTTP 200 even when the script crashes or hits a quota, and then the body is HTML.
 *   So only our own JSON counts as an answer; anything else means "try again later", never "saved".
 * - Every change carries an id made on the phone, so sending the same change twice is harmless.
 */

export const PROTOCOL_VERSION = 1;

export type TableName = "tasks" | "shopping" | "chores" | "status" | "settings";

export type CellValue = string | number | boolean | null;

export interface Change {
  id: string;
  table: TableName;
  rowId: string;
  action: "put" | "delete";
  values?: Record<string, CellValue>;
  at: string;
}

export interface ScriptRequest {
  v: number;
  key: string;
  action: "load" | "apply";
  changes?: Change[];
}

export type ScriptReply<T> =
  | { kind: "ok"; data: T }
  | { kind: "rejected"; error: string }
  | { kind: "retry"; reason: string }
  | { kind: "outdated"; scriptVersion: number };

export const REQUEST_HEADERS = { "Content-Type": "text/plain;charset=utf-8" } as const;

export function encodeRequest(request: Omit<ScriptRequest, "v">): string {
  return JSON.stringify({ v: PROTOCOL_VERSION, ...request });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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
  if (!parsed.ok) {
    return { kind: "rejected", error: typeof parsed.error === "string" ? parsed.error : "unknown" };
  }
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
