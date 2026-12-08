import type { Backend } from "./backend.ts";
import { hashFor, tabFromHash, type TabId } from "./tabs.ts";
import type { Snapshot } from "./types.ts";

class AppState {
  tab = $state<TabId>(tabFromHash(location.hash));
  snapshot = $state<Snapshot | null>(null);
  source = $state<Backend["kind"]>("demo");
  loadError = $state<string | null>(null);
  updateReady = $state(false);
}

export const app = new AppState();

export function startRouting(): void {
  if (!location.hash) history.replaceState(null, "", hashFor(app.tab));
  window.addEventListener("hashchange", () => {
    app.tab = tabFromHash(location.hash);
  });
}

export async function loadData(backend: Backend): Promise<void> {
  app.source = backend.kind;
  try {
    app.snapshot = await backend.load();
    app.loadError = null;
  } catch {
    app.loadError = "Nie udało się wczytać danych. Odśwież aplikację.";
  }
}
