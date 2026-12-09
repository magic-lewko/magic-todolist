import { today } from "../dates.ts";
import type { BookRecipe } from "./data/book.ts";
import { openBook } from "./book-open.ts";
import { FOOD_TABS, type FoodTab, type Member, type Saved } from "./model.ts";
import { readSaved } from "./saved.ts";

/**
 * Jedzonko's state on this phone, in localStorage under "mtl-jedzonko…" (the origin is shared with
 * other apps). The book's key is kept on its own; the opened recipes stay in memory only.
 */

const PLAN_KEY = "mtl-jedzonko";
const BOOK_KEY = "mtl-jedzonko-key";
const TAB_KEY = "mtl-jedzonko-tab";

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readTab(): FoodTab {
  const saved = readStorage(TAB_KEY);
  return FOOD_TABS.find((tab) => tab === saved) ?? "plan";
}

export class FoodStore {
  s = $state<Saved>(readSaved(readStorage(PLAN_KEY), () => [], today()));
  tab = $state<FoodTab>(readTab());
  /** The opened recipe book; never saved. */
  recipes = $state.raw<BookRecipe[]>([]);
  hasKey = $state(readStorage(BOOK_KEY) !== null);
  /** A plan made on this phone and never changed is not saved, so a link does not ask for it. */
  #pristine: string | null = null;
  #bookTried = false;

  constructor() {
    $effect.root(() => {
      $effect(() => this.#save(JSON.stringify(this.s)));
    });
  }

  #save(json: string): void {
    if (this.#pristine === null && readStorage(PLAN_KEY) === null) this.#pristine = json;
    if (json === this.#pristine) return;
    this.#pristine = "";
    writeStorage(PLAN_KEY, json);
  }

  /** People of the household when the plan has nobody yet. */
  ensureMembers(defaults: () => Member[]): void {
    if (this.s.members.length > 0) return;
    this.s.members = defaults();
    if (readStorage(PLAN_KEY) === null) this.#pristine = JSON.stringify(this.s);
  }

  setTab(tab: FoodTab): void {
    this.tab = tab;
    writeStorage(TAB_KEY, tab);
  }

  /** Something saved on this phone already, so a link or a file asks before replacing it. */
  hasSaved(): boolean {
    return readStorage(PLAN_KEY) !== null;
  }

  replace(saved: Saved): void {
    this.#pristine = "";
    this.s = saved;
  }

  /** Opens the book with the key this phone keeps, once a start. */
  async openKeptBook(): Promise<void> {
    const key = readStorage(BOOK_KEY);
    if (this.#bookTried || !key) return;
    this.#bookTried = true;
    this.recipes = (await openBook(key)) ?? [];
  }

  /** Opens the book with a key from a link; keeps the key only when it fits. */
  async openBookWith(key: string): Promise<boolean> {
    const recipes = await openBook(key);
    if (!recipes) return false;
    this.#bookTried = true;
    this.recipes = recipes;
    this.hasKey = writeStorage(BOOK_KEY, key);
    return true;
  }
}

let store: FoodStore | null = null;

export function foodStore(): FoodStore {
  store ??= new FoodStore();
  return store;
}
