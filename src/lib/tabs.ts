/** Every screen with its own address. "Więcej" holds the screens that are not on the bar. */
export const SCREENS = [
  { id: "dzis", label: "Dziś", icon: "today" },
  { id: "zadania", label: "Zadania", icon: "tasks" },
  { id: "zakupy", label: "Zakupy", icon: "basket" },
  { id: "kalendarz", label: "Kalendarz", icon: "calendar" },
  { id: "wiecej", label: "Więcej", icon: "more" },
  { id: "obowiazki", label: "Obowiązki", icon: "home" },
] as const;

export type TabId = (typeof SCREENS)[number]["id"];
export type IconName = (typeof SCREENS)[number]["icon"] | "gear";

/** The bottom bar: the screens used every day, then "Więcej". */
export const TABS = SCREENS.slice(0, 5);

/** Screens reached from "Więcej"; the bar marks "Więcej" while one of them is open. */
const UNDER_MORE: readonly TabId[] = ["obowiazki"];

const DEFAULT_TAB: TabId = "dzis";

/** "#/zakupy" -> "zakupy". Hash addresses keep working after a reload on GitHub Pages. */
export function tabFromHash(hash: string): TabId {
  const id = hash.replace(/^#\/?/, "");
  const screen = SCREENS.find((item) => item.id === id);
  return screen ? screen.id : DEFAULT_TAB;
}

export function hashFor(tab: TabId): string {
  return `#/${tab}`;
}

/** The bar item that is lit for the open screen. */
export function barTab(tab: TabId): TabId {
  return UNDER_MORE.includes(tab) ? "wiecej" : tab;
}
