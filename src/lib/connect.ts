import type { KeyValueStore } from "./backend.ts";
import { parseLink, type Connection, type LinkParts } from "./connection.ts";
import { DEMO_KEY } from "./demo-backend.ts";
import type { ScriptReply } from "./protocol.ts";
import {
  CONNECTION_KEY,
  QUEUE_KEY,
  SHEET_SNAPSHOT_KEY,
  type SavedQueue,
  type SavedSnapshot,
} from "./sheet-sync.ts";
import type { Caller } from "./transport.ts";
import type { Snapshot } from "./types.ts";

/** Connecting the phone with a link from the sheet, and going back to the demo. */

export const MESSAGES = {
  notALink:
    "To nie wygląda na link do arkusza. Skopiuj go jeszcze raz z menu Dom, Linki do telefonów.",
  badKey: "Ten link nie działa. Weź nowy z arkusza: menu Dom, Linki do telefonów.",
  offline: "Brak sieci. Połącz telefon, gdy będzie w zasięgu.",
  unreachable: "Arkusz nie odpowiada. Spróbuj za chwilę.",
  outdated: "Skrypt w arkuszu ma inną wersję niż aplikacja. Odśwież aplikację albo wdróż skrypt.",
  rejected: "Arkusz odrzucił połączenie.",
  cancelled: "Połączenie anulowane. Czekające zmiany zostały w telefonie.",
} as const;

export type ConnectResult =
  { kind: "ready"; connection: Connection } | { kind: "failed"; message: string };

function failureMessage(reply: ScriptReply<unknown>): string {
  if (reply.kind === "unauthorized") return MESSAGES.badKey;
  if (reply.kind === "outdated") return MESSAGES.outdated;
  if (reply.kind === "rejected") return MESSAGES.rejected;
  if (reply.kind === "retry" && reply.reason === "offline") return MESSAGES.offline;
  return MESSAGES.unreachable;
}

export async function connect(
  link: string,
  store: KeyValueStore,
  callerFor: (parts: LinkParts) => Caller,
  confirm: (question: string) => boolean,
): Promise<ConnectResult> {
  const parts = parseLink(link);
  if (!parts) return { kind: "failed", message: MESSAGES.notALink };
  const reply = await callerFor(parts)<Snapshot>({ action: "load" });
  if (reply.kind !== "ok") return { kind: "failed", message: failureMessage(reply) };
  const connection: Connection = { ...parts, person: reply.data.me };
  const queue = await store.get<SavedQueue>(QUEUE_KEY);
  const foreign =
    queue && (queue.scriptId !== parts.scriptId || queue.person !== connection.person);
  if (foreign && queue.changes.length > 0) {
    const question = `W telefonie czekają niewysłane zmiany z poprzedniego połączenia (${queue.changes.length}). Ten link należy do innej osoby albo innego arkusza, więc te zmiany przepadną. Połączyć?`;
    if (!confirm(question)) return { kind: "failed", message: MESSAGES.cancelled };
  }
  if (foreign) await store.delete(QUEUE_KEY);
  await store.set(SHEET_SNAPSHOT_KEY, {
    scriptId: parts.scriptId,
    snapshot: reply.data,
  } satisfies SavedSnapshot);
  await store.set(CONNECTION_KEY, connection);
  await store.delete(DEMO_KEY);
  return { kind: "ready", connection };
}

/** False when the person kept the connection because changes still wait for the sheet. */
export async function disconnect(
  store: KeyValueStore,
  confirm: (question: string) => boolean,
): Promise<boolean> {
  const queue = await store.get<SavedQueue>(QUEUE_KEY);
  const waiting = queue?.changes.length ?? 0;
  if (waiting > 0) {
    const question = `Zmiany, które nie dotarły jeszcze do arkusza (${waiting}), po rozłączeniu przepadną. Rozłączyć?`;
    if (!confirm(question)) return false;
  }
  await store.delete(QUEUE_KEY);
  await store.delete(SHEET_SNAPSHOT_KEY);
  await store.delete(CONNECTION_KEY);
  return true;
}
