import { app } from "./app.svelte.ts";
import type { KeyValueStore } from "./backend.ts";
import { toggleTask, type Stamp } from "./actions.ts";
import { connect, disconnect } from "./connect.ts";
import { isConnectLink, type Connection, type LinkParts } from "./connection.ts";
import { DemoBackend } from "./demo-backend.ts";
import { webLock } from "./locks.ts";
import { newId, type Change } from "./protocol.ts";
import { CONNECTION_KEY, SheetSync, type SyncLocks, type SyncState } from "./sheet-sync.ts";
import { startSyncLoop, type SyncLoop } from "./sync-loop.ts";
import { hashFor } from "./tabs.ts";
import { scriptCaller } from "./transport.ts";
import type { Task } from "./types.ts";

/** Which household the app shows (the demo or the sheet) and the actions of the screens. */

const LOAD_ERROR = "Nie udało się wczytać danych. Odśwież aplikację.";

const locks: SyncLocks = { queue: webLock("mtl-queue"), send: webLock("mtl-send") };

let store: KeyValueStore;
let demo: DemoBackend | null = null;
let sheet: SheetSync | null = null;
let loop: SyncLoop | null = null;

function showSheetState(from: SheetSync, state: SyncState): void {
  if (from !== sheet) return;
  app.snapshot = state.snapshot;
  app.pending = state.pending;
  app.problem = state.problem;
  app.notice = state.notice;
}

async function useDemo(): Promise<void> {
  sheet = null;
  app.source = "demo";
  app.pending = 0;
  app.problem = null;
  app.notice = null;
  demo = new DemoBackend(store);
  app.snapshot = await demo.load();
}

async function useSheet(connection: Connection): Promise<void> {
  demo = null;
  app.source = "sheet";
  const call = scriptCaller(connection.scriptId, connection.key);
  const instance: SheetSync = new SheetSync(store, connection, call, locks, (state) =>
    showSheetState(instance, state),
  );
  sheet = instance;
  await instance.open();
  loop = startSyncLoop(() => instance.sync());
}

function stopSheet(): void {
  loop?.stop();
  loop = null;
  sheet = null;
}

async function start(): Promise<void> {
  const connection = await store.get<Connection>(CONNECTION_KEY);
  if (connection) await useSheet(connection);
  else await useDemo();
}

export async function startSession(phoneStore: KeyValueStore): Promise<void> {
  store = phoneStore;
  try {
    await start();
    app.loadError = null;
  } catch {
    app.loadError = LOAD_ERROR;
  }
}

/** A fresh change id and the time now, for the builders in actions.ts. */
export function stamp(): Stamp {
  return { id: newId("z"), at: new Date().toISOString() };
}

/** A new row id made on the phone, for example "t-…" for a task. */
export function rowId(prefix: string): string {
  return newId(prefix);
}

/** Shows the changes at once and sends them to the sheet (in the demo: keeps them on the phone). */
export async function perform(...changes: (Change | null)[]): Promise<void> {
  const real = changes.filter((change): change is Change => change !== null);
  for (const change of real) {
    if (sheet) await sheet.change(change);
    else if (demo) app.snapshot = await demo.apply(change);
  }
  if (real.length > 0) loop?.now();
}

export function toggle(task: Task): Promise<void> {
  return perform(toggleTask(task, newId("z"), new Date()));
}

/** Runs after any send in progress, with the old sync stopped, so it cannot write back old data. */
async function switching<T>(
  work: () => Promise<T>,
): Promise<{ result: T; before: Connection | null }> {
  const before = sheet ? ((await store.get<Connection>(CONNECTION_KEY)) ?? null) : null;
  stopSheet();
  return { result: await locks.send(work), before };
}

export async function connectWith(link: string): Promise<boolean> {
  app.connecting = true;
  app.connectMessage = null;
  try {
    const ask = (question: string) => window.confirm(question);
    const callerFor = (parts: LinkParts) => scriptCaller(parts.scriptId, parts.key);
    const { result, before } = await switching(() => connect(link, store, callerFor, ask));
    if (result.kind === "ready") await useSheet(result.connection);
    else {
      app.connectMessage = result.message;
      if (before) await useSheet(before);
    }
    return result.kind === "ready";
  } finally {
    app.connecting = false;
  }
}

export async function leaveSheet(): Promise<void> {
  const ask = (question: string) => window.confirm(question);
  const { result: left, before } = await switching(() => disconnect(store, ask));
  if (left) await useDemo();
  else if (before) await useSheet(before);
}

/** A link opened in the browser (Android, computer): connect and take the key out of the address. */
export function takeLinkFromAddress(): string | null {
  if (!isConnectLink(location.hash)) return null;
  const link = location.href;
  history.replaceState(null, "", `${location.pathname}${location.search}${hashFor("dzis")}`);
  return link;
}

export function watchForLinks(): void {
  window.addEventListener("hashchange", () => {
    const link = takeLinkFromAddress();
    if (!link) return;
    app.tab = "dzis";
    app.settingsOpen = true;
    void connectWith(link);
  });
}
