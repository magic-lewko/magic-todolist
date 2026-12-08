import { handle } from "../../apps-script/core.ts";
import { TAB } from "../../apps-script/schema.ts";
import { emptyHousehold, KEY_P1, memoryServices } from "../../apps-script/test-kit.ts";
import type { KeyValueStore } from "./backend.ts";
import { toggleTask } from "./changes.ts";
import { connect } from "./connect.ts";
import { webLock } from "./locks.ts";
import { encodeRequest, readReply, type RequestBody, type ScriptReply } from "./protocol.ts";
import { SheetSync, type SyncState } from "./sheet-sync.ts";
import type { Caller } from "./transport.ts";

/** A phone talking to the real script core over an in-memory sheet, for the Vitest suites. */

export const SCRIPT = "AKfycbTestScript_0123456789";
const LOCKS = { queue: webLock("test-queue"), send: webLock("test-send") };
export const LINK = (key: string) =>
  `https://magic-lewko.github.io/magic-todolist/#/polacz?s=${SCRIPT}&k=${key}`;

export function memoryStore(): KeyValueStore & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  return {
    data,
    get: async <T>(key: string) => structuredClone(data.get(key)) as T | undefined,
    set: async (key, value) => void data.set(key, structuredClone(value)),
    delete: async (key) => void data.delete(key),
  };
}

export function sheet() {
  const tabs = emptyHousehold();
  tabs[TAB.tasks].push(["t-1", "Kran", "Mateusz", "", "", "do zrobienia", "", "", ""]);
  return memoryServices(tabs);
}

type Network = "up" | "down" | "html" | "lose-reply";

export function phone(services: ReturnType<typeof sheet>, key = KEY_P1) {
  const net = {
    state: "up" as Network,
    calls: [] as RequestBody[],
    hold: null as Promise<void> | null,
  };
  const call: Caller = async <T>(body: RequestBody): Promise<ScriptReply<T>> => {
    net.calls.push(body);
    await net.hold;
    if (net.state === "down") return { kind: "retry", reason: "offline" };
    const text = handle(encodeRequest(key, body), services);
    return net.state === "up" ? readReply<T>(text) : readReply<T>("<html>Error</html>");
  };
  return { net, call };
}

export async function connected(
  services: ReturnType<typeof sheet>,
  key = KEY_P1,
  store = memoryStore(),
) {
  const { net, call } = phone(services, key);
  const result = await connect(
    LINK(key),
    store,
    () => call,
    () => true,
  );
  if (result.kind !== "ready") throw new Error(result.message);
  const states: SyncState[] = [];
  const sync = new SheetSync(store, result.connection, call, LOCKS, (state) => states.push(state));
  await sync.open();
  const last = () => states[states.length - 1];
  const tick = async (id: string, minute = 0) => {
    const task = last().snapshot?.tasks.find((item) => item.id === "t-1");
    if (!task) throw new Error("no task");
    await sync.change(toggleTask(task, id, new Date(Date.UTC(2026, 11, 8, 9, minute))));
  };
  return { store, net, sync, last, tick };
}

export const status = (services: ReturnType<typeof sheet>) => services.book.dump(TAB.tasks)[1][5];
export const history = (services: ReturnType<typeof sheet>) =>
  services.book.dump(TAB.history).slice(1);
