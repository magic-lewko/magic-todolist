/** Every screen with its own address. The first four are in the bar, the rest under "Więcej". */
export const SCREENS = [
  { id: "dzis", label: "Dziś", icon: "today" },
  { id: "zadania", label: "Zadania", icon: "tasks" },
  { id: "zakupy", label: "Zakupy", icon: "basket" },
  { id: "kalendarz", label: "Kalendarz", icon: "calendar" },
  { id: "trening", label: "Trening", icon: "dumbbell" },
  { id: "jedzonko", label: "Jedzonko", icon: "bowl" },
] as const;

export type TabId = (typeof SCREENS)[number]["id"];
export type IconName = (typeof SCREENS)[number]["icon"] | "more" | "gear";

type Screen = (typeof SCREENS)[number];

/** The screens with their own place in the bottom bar (T16). */
export const BAR_SCREENS: readonly Screen[] = SCREENS.slice(0, 4);

/** The screens behind "Więcej" in the bottom bar. */
export const MORE_SCREENS: readonly Screen[] = SCREENS.slice(4);

/** Trening and Jedzonko have their own bottom controls (rest timer, lists), so no plus button. */
const WITHOUT_ADD: readonly TabId[] = ["trening", "jedzonko"];

const DEFAULT_TAB: TabId = "dzis";

/**
 * "#/zakupy" -> "zakupy", also "#/jedzonko?book=…". Hash addresses survive a reload on GitHub Pages.
 * Old addresses ("#/wiecej", "#/obowiazki", "#/budzet") and unknown ones open Dziś.
 */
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

/** True when the screen lives behind "Więcej", so that button shows as the current one. */
export function isMoreScreen(tab: TabId): boolean {
  return MORE_SCREENS.some((screen) => screen.id === tab);
}

export function screenLabel(tab: TabId): string {
  return SCREENS.find((screen) => screen.id === tab)?.label ?? "";
}
