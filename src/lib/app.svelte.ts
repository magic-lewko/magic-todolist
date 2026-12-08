import type { Problem } from "./sheet-sync.ts";
import { hashFor, tabFromHash, type TabId } from "./tabs.ts";
import type { Snapshot } from "./types.ts";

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
  connecting = $state(false);
  connectMessage = $state<string | null>(null);
}

export const app = new AppState();

export function startRouting(): void {
  if (!location.hash) history.replaceState(null, "", hashFor(app.tab));
  window.addEventListener("hashchange", () => {
    app.tab = tabFromHash(location.hash);
  });
  window.addEventListener("online", () => (app.online = true));
  window.addEventListener("offline", () => (app.online = false));
}
