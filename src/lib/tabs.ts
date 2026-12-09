/** Every screen with its own address. "Więcej" holds the screens that are not on the bar. */
export const SCREENS = [
  { id: "dzis", label: "Dziś", icon: "today" },
  { id: "zadania", label: "Zadania", icon: "tasks" },
  { id: "zakupy", label: "Zakupy", icon: "basket" },
  { id: "kalendarz", label: "Kalendarz", icon: "calendar" },
  { id: "wiecej", label: "Więcej", icon: "more" },
  { id: "obowiazki", label: "Obowiązki", icon: "home" },
  { id: "budzet", label: "Budżet", icon: "wallet" },
  { id: "trening", label: "Trening", icon: "dumbbell" },
  { id: "jedzonko", label: "Jedzonko", icon: "bowl" },
] as const;

export type TabId = (typeof SCREENS)[number]["id"];
export type IconName = (typeof SCREENS)[number]["icon"] | "gear";

/** The bottom bar: the screens used every day, then "Więcej". */
export const TABS = SCREENS.slice(0, 5);

/** Screens reached from "Więcej"; the bar marks "Więcej" while one of them is open. */
const UNDER_MORE: readonly TabId[] = ["obowiazki", "budzet", "trening", "jedzonko"];

/** Trening and Jedzonko have their own bottom controls (rest timer, lists), so no plus button. */
const WITHOUT_ADD: readonly TabId[] = ["trening", "jedzonko"];

const DEFAULT_TAB: TabId = "dzis";

/** "#/zakupy" -> "zakupy", also "#/jedzonko?book=…". Hash addresses survive a reload on GitHub Pages. */
export function tabFromHash(hash: string): TabId {
  const id = hash.replace(/^#\/?/, "").split("?")[0];
  const screen = SCREENS.find((item) => item.id === id);
  return screen ? screen.id : DEFAULT_TAB;
}

export function hashFor(tab: TabId): string {
  return `#/${tab}`;
}

/** "#/jedzonko?book=abc" -> book=abc: what a shared link carries for its screen. */
export function hashQuery(hash: string): URLSearchParams {
  const start = hash.indexOf("?");
  return new URLSearchParams(start === -1 ? "" : hash.slice(start + 1));
}

export function hasAddButton(tab: TabId): boolean {
  return !WITHOUT_ADD.includes(tab);
}

/** The bar item that is lit for the open screen. */
export function barTab(tab: TabId): TabId {
  return UNDER_MORE.includes(tab) ? "wiecej" : tab;
}
