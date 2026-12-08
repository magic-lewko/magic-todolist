import { MESSAGES } from "./connect.ts";
import type { Problem } from "./sheet-sync.ts";
import { waitingChanges } from "./text.ts";

/** The line above the screen about saving to the sheet. Nothing when everything is saved. */

export interface SyncView {
  source: "demo" | "sheet";
  online: boolean;
  pending: number;
  problem: Problem | null;
  notice: string | null;
}

export interface SyncMessage {
  text: string;
  tone: "quiet" | "warn";
  openSettings?: boolean;
}

function connectionMessage(view: SyncView): SyncMessage | null | undefined {
  if (!view.online || view.problem === "offline") {
    return view.pending > 0
      ? { text: `Bez sieci: ${waitingChanges(view.pending)}`, tone: "quiet" }
      : null;
  }
  if (view.problem !== "unreachable") return undefined;
  const text =
    view.pending > 0
      ? `Arkusz nie odpowiada: ${waitingChanges(view.pending)}`
      : "Arkusz nie odpowiada. Pokazuję ostatnie dane.";
  return { text, tone: "warn" };
}

export function syncMessage(view: SyncView): SyncMessage | null {
  if (view.source === "demo") return null;
  if (view.problem === "unauthorized")
    return { text: MESSAGES.badKey, tone: "warn", openSettings: true };
  if (view.problem === "outdated") return { text: MESSAGES.outdated, tone: "warn" };
  const network = connectionMessage(view);
  if (network !== undefined) return network;
  if (view.notice) return { text: view.notice, tone: "warn" };
  if (view.pending > 0) return { text: "Zapisuję w arkuszu…", tone: "quiet" };
  return null;
}
