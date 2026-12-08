import type { KeyValueStore } from "./backend.ts";

/**
 * IndexedDB on the phone, built like magic-mini-fiszki/src/database.js, which already survived iOS:
 * - WebKit can hang indexedDB.open without any event (for example after the app sleeps), so the
 *   opening has a time limit and ends with an error instead of an endless start.
 * - iOS can drop the connection while the app sleeps, so every operation opens the database again
 *   and gets one retry.
 * - A write counts only when its transaction completes; "out of space" comes as an abort at commit.
 * The origin magic-lewko.github.io is shared with other apps, so every name starts with "mtl".
 */
const DB_NAME = "mtl";
const STORE = "kv";
export const OPEN_TIMEOUT_MS = 5_000;

class DatabaseNotResponding extends Error {
  override name = "DatabaseNotResponding";
}

function open(): Promise<IDBDatabase> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abandoned = false;
  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("This browser has no IndexedDB"));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      if (abandoned) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error("Could not open the database"));
    request.onblocked = () => {
      abandoned = true;
      reject(new DatabaseNotResponding("The database is blocked"));
    };
  });
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      abandoned = true;
      reject(new DatabaseNotResponding("The database does not respond"));
    }, OPEN_TIMEOUT_MS);
  });
  return Promise.race([opening, timeout]).finally(() => clearTimeout(timer));
}

async function inTransaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = database.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error ?? new Error("Transaction error"));
      tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
    });
  } finally {
    database.close();
  }
}

async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof DatabaseNotResponding) throw error;
    return operation();
  }
}

export function indexedDbStore(): KeyValueStore {
  return {
    get: <T>(key: string) =>
      withRetry(() => inTransaction("readonly", (store) => store.get(key))) as Promise<
        T | undefined
      >,
    set: async (key, value) => {
      await withRetry(() => inTransaction("readwrite", (store) => store.put(value, key)));
    },
    delete: async (key) => {
      await withRetry(() => inTransaction("readwrite", (store) => store.delete(key)));
    },
  };
}

/** Asks the browser not to evict our data when the phone runs low on space. */
export async function askForPersistentStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* Not supported: the data still works, it is only less protected. */
  }
}
