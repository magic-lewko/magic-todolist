export const TABS = [
  { id: "dzis", label: "Dziś", icon: "today" },
  { id: "zadania", label: "Zadania", icon: "tasks" },
  { id: "zakupy", label: "Zakupy", icon: "basket" },
  { id: "obowiazki", label: "Obowiązki", icon: "home" },
  { id: "kalendarz", label: "Kalendarz", icon: "calendar" },
] as const;

export type TabId = (typeof TABS)[number]["id"];
export type IconName = (typeof TABS)[number]["icon"];

const DEFAULT_TAB: TabId = "dzis";

/** "#/zakupy" -> "zakupy". Hash addresses keep working after a reload on GitHub Pages. */
export function tabFromHash(hash: string): TabId {
  const id = hash.replace(/^#\/?/, "");
  const tab = TABS.find((item) => item.id === id);
  return tab ? tab.id : DEFAULT_TAB;
}

export function hashFor(tab: TabId): string {
  return `#/${tab}`;
}
