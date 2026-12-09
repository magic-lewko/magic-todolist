import { fresh, read } from "./saved.ts";
import type { Person, Saved, Session, SubTab } from "./types.ts";

/** Trening lives in localStorage on this phone only, not in the sheet. The origin is shared: "mtl-". */
const KEY = "mtl-trening";
const TAB_KEY = "mtl-trening-tab";
export const SUB_TABS: readonly SubTab[] = ["log", "progress", "plans"];

function load(): Saved | null {
  try {
    return read(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return null;
  }
}

function loadTab(): SubTab {
  try {
    const raw = localStorage.getItem(TAB_KEY);
    return SUB_TABS.find((id) => id === raw) ?? "log";
  } catch {
    return "log";
  }
}

const loaded = load();

/** The saved state of Trening and what the screen shows now. Changes go through workout.ts and plans-edit.ts. */
class TrainingStore {
  #adoptable = loaded === null;
  s = $state<Saved>(loaded ?? fresh({ id: "me", name: "" }));
  /** The open part: Trening, Postępy or Plany. Kept apart from the backup. */
  tab = $state<SubTab>(loadTab());
  /** The exercise the progress chart shows, picked there or from a workout. Not saved. */
  chart = $state("");
  /** The workout just finished, shown until closed. */
  summaryId = $state<string | null>(null);
  /** What happened to the plans of a link. */
  linkMessage = $state("");

  /** The running workout of the person on screen. */
  get active(): Session | undefined {
    return this.s.active[this.s.person];
  }

  /** Someone has a workout running: the screen stays on. */
  get running(): boolean {
    return Object.keys(this.s.active).length > 0;
  }

  /** A phone with nothing saved trains as its household person. */
  adopt(person: Person): void {
    if (!this.#adoptable) return;
    this.#adoptable = false;
    this.s.people = [{ ...person }];
    this.s.person = person.id;
  }

  setTab(tab: SubTab): void {
    this.tab = tab;
    try {
      localStorage.setItem(TAB_KEY, tab);
    } catch {
      return;
    }
  }

  /** Puts a backup in place of everything Trening keeps on this phone. */
  replace(saved: Saved): void {
    this.#adoptable = false;
    this.summaryId = null;
    this.s = saved;
  }
}

export const training = new TrainingStore();

let asked = false;

/** Saves on every change; the first save also asks the browser to keep the data when space runs low. */
$effect.root(() => {
  let first = true;
  $effect(() => {
    const json = JSON.stringify(training.s);
    if (first) {
      first = false;
      return;
    }
    try {
      localStorage.setItem(KEY, json);
    } catch {
      return;
    }
    if (asked) return;
    asked = true;
    navigator.storage?.persist?.().catch(() => undefined);
  });
});
