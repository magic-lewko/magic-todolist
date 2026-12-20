import type { AddType, Guess } from "./guess.ts";
import { isConnectLink } from "./connection.ts";
import type { Problem } from "./sheet-sync.ts";
import type { TaskFilter } from "./tasks.ts";
import { hashFor, tabFromHash, type TabId } from "./tabs.ts";
import type { Snapshot } from "./types.ts";

export type { AddType };

/**
 * The bottom sheet that is open: adding, editing one row, or the status. Adding starts with the
 * quick field (`type` is the screen's type); `full` opens the form of `type`, filled from `draft`.
 */
export type OpenSheet =
  | { kind: "add"; type: AddType; full?: boolean; draft?: Guess }
  | { kind: "task"; id: string }
  | { kind: "shop"; id: string }
  | { kind: "status" };

/** The bar "Cofnij" after a tick or a delete (T17): its text and what the button does. */
export interface UndoOffer {
  id: number;
  text: string;
  run: () => Promise<void>;
}

class AppState {
  tab = $state<TabId>(tabFromHash(location.hash));
  snapshot = $state<Snapshot | null>(null);
  source = $state<"demo" | "sheet">("demo");
  loadError = $state<string | null>(null);
  updateReady = $state(false);
  online = $state(navigator.onLine);
  pending = $state(0);
  problem = $state<Problem | null>(null);
  notice = $state<string | null>(null);
  settingsOpen = $state(false);
  sheet = $state<OpenSheet | null>(null);
  /** The chip of Zadania; the tile "Asystent" on Dziś opens "Czekam na" (T18). */
  taskFilter = $state<TaskFilter>("all");
  undo = $state<UndoOffer | null>(null);
  connecting = $state(false);
  connectMessage = $state<string | null>(null);
}

export const app = new AppState();

/**
 * An empty, old or unknown address shows the screen it opens: "#/budzet" becomes "#/dzis".
 * A connect link stays for watchForLinks, which takes the key out itself.
 */
function settleHash(): void {
  const hash = location.hash;
  if (isConnectLink(hash) || hash.startsWith(hashFor(app.tab))) return;
  history.replaceState(null, "", hashFor(app.tab));
}

export function startRouting(): void {
  settleHash();
  window.addEventListener("hashchange", () => {
    app.tab = tabFromHash(location.hash);
    app.sheet = null;
    settleHash();
  });
  window.addEventListener("online", () => (app.online = true));
  window.addEventListener("offline", () => (app.online = false));
}
