import type { KeyValueStore } from "./backend.ts";
import { overlay } from "./changes.ts";
import type { Connection } from "./connection.ts";
import type { Locker } from "./locks.ts";
import type { ApplyResult, Change, ScriptReply } from "./protocol.ts";
import type { Caller } from "./transport.ts";
import { upgradeSnapshot, type SavedShape } from "./upgrade.ts";
import type { PersonId, Snapshot } from "./types.ts";

/**
 * The phone side of the sheet: the last data from the sheet, the queue of changes that have not
 * reached it yet, and sending them. Everything runs under one lock, so a refresh never overtakes
 * a change that is still waiting, and two windows never send the same queue at once.
 */

export const CONNECTION_KEY = "connection";
export const SHEET_SNAPSHOT_KEY = "sheet-snapshot";
export const QUEUE_KEY = "sheet-queue";

export type Problem = "offline" | "unreachable" | "unauthorized" | "outdated";

export interface SyncState {
  snapshot: Snapshot | null;
  pending: number;
  problem: Problem | null;
  notice: string | null;
}

export interface SavedSnapshot {
  scriptId: string;
  /** Saved by this or an older version of the app; read it through upgradeSnapshot. */
  snapshot: Snapshot | SavedShape;
}

export interface SavedQueue {
  scriptId: string;
  person: PersonId;
  changes: Change[];
}

export const CONFLICT_NOTICE =
  "Ktoś zmienił to w arkuszu w międzyczasie. Zostawiam wersję z arkusza.";
export const REJECTED_NOTICE = "Arkusz nie przyjął części zmian.";

const BATCH = 50;

export function problemOf(reply: ScriptReply<unknown>): Problem | null {
  if (reply.kind === "unauthorized") return "unauthorized";
  if (reply.kind === "outdated") return "outdated";
  if (reply.kind === "retry") return reply.reason === "offline" ? "offline" : "unreachable";
  return null;
}

export interface SyncLocks {
  /** Short: reading and writing the queue on the phone. */
  queue: Locker;
  /** Long: one round trip to the sheet at a time. Never held by a tap on the screen. */
  send: Locker;
}

export class SheetSync {
  readonly #store: KeyValueStore;
  readonly #connection: Connection;
  readonly #call: Caller;
  readonly #locks: SyncLocks;
  readonly #onState: (state: SyncState) => void;
  #problem: Problem | null = null;
  #notice: string | null = null;

  constructor(
    store: KeyValueStore,
    connection: Connection,
    call: Caller,
    locks: SyncLocks,
    onState: (state: SyncState) => void,
  ) {
    this.#store = store;
    this.#connection = connection;
    this.#call = call;
    this.#locks = locks;
    this.#onState = onState;
  }

  open(): Promise<void> {
    return this.#locks.queue(() => this.#emit());
  }

  change(change: Change): Promise<void> {
    return this.#locks.queue(async () => {
      await this.#saveQueue([...(await this.#queue()), change]);
      this.#notice = null;
      await this.#emit();
    });
  }

  /**
   * Sends the waiting changes, then reads the sheet, unless the answer to the send already brought
   * fresh data. True when it is worth trying again soon.
   */
  sync(): Promise<boolean> {
    return this.#locks.send(async () => {
      const sent = { fresh: false };
      this.#problem = (await this.#flush(sent)) ?? (sent.fresh ? null : await this.#load());
      await this.#locks.queue(() => this.#emit());
      return this.#problem === "offline" || this.#problem === "unreachable";
    });
  }

  /** Takes the settled changes out of the queue as it is now: new taps may have joined it. */
  #settle(ids: Set<string>, snapshot: Snapshot | null): Promise<void> {
    return this.#locks.queue(async () => {
      await this.#saveQueue((await this.#queue()).filter((change) => !ids.has(change.id)));
      if (snapshot) await this.#saveSnapshot(snapshot);
      await this.#emit();
    });
  }

  /** Changes the script keeps for later (the calendar is down) stay queued but do not stop the rest. */
  async #flush(sent: { fresh: boolean }): Promise<Problem | null> {
    const later = new Set<string>();
    for (;;) {
      const queue = await this.#locks.queue(() => this.#queue());
      const batch = queue.filter((change) => !later.has(change.id)).slice(0, BATCH);
      if (batch.length === 0) return null;
      const reply = await this.#call<ApplyResult>({ action: "apply", changes: batch });
      if (reply.kind === "rejected") {
        this.#notice = REJECTED_NOTICE;
        await this.#settle(new Set(batch.map((change) => change.id)), null);
        continue;
      }
      if (reply.kind !== "ok") return problemOf(reply);
      const { applied, skipped, conflicts, snapshot } = reply.data;
      const settled = new Set([...applied, ...skipped, ...conflicts]);
      for (const id of reply.data.later ?? []) later.add(id);
      if (conflicts.length > 0) this.#notice = CONFLICT_NOTICE;
      await this.#settle(settled, snapshot);
      sent.fresh = true;
      if (!batch.some((change) => settled.has(change.id) || later.has(change.id))) {
        return "unreachable";
      }
    }
  }

  async #load(): Promise<Problem | null> {
    const reply = await this.#call<Snapshot>({ action: "load" });
    if (reply.kind !== "ok") return problemOf(reply) ?? "unreachable";
    await this.#settle(new Set(), reply.data);
    return null;
  }

  async #queue(): Promise<Change[]> {
    const saved = await this.#store.get<SavedQueue>(QUEUE_KEY);
    const ours = saved?.scriptId === this.#connection.scriptId;
    return ours && saved.person === this.#connection.person ? saved.changes : [];
  }

  #saveQueue(changes: Change[]): Promise<void> {
    const { scriptId, person } = this.#connection;
    return this.#store.set(QUEUE_KEY, { scriptId, person, changes } satisfies SavedQueue);
  }

  #saveSnapshot(snapshot: Snapshot): Promise<void> {
    const saved: SavedSnapshot = { scriptId: this.#connection.scriptId, snapshot };
    return this.#store.set(SHEET_SNAPSHOT_KEY, saved);
  }

  async #emit(): Promise<void> {
    const saved = await this.#store.get<SavedSnapshot>(SHEET_SNAPSHOT_KEY);
    const queue = await this.#queue();
    const base =
      saved?.scriptId === this.#connection.scriptId ? upgradeSnapshot(saved.snapshot) : null;
    this.#onState({
      snapshot: base ? overlay(base, queue) : null,
      pending: queue.length,
      problem: this.#problem,
      notice: this.#notice,
    });
  }
}
