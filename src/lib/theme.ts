/** What the person chose under "Wygląd": follow the phone, or always light or dark. */
export type ThemeChoice = "auto" | "light" | "dark";
export type Theme = "light" | "dark";

/** Kept on the phone only. index.html reads the same key before the first paint. */
export const THEME_KEY = "mtl-theme";

/** The colour of the phone's status bar, the same as the page background of each theme. */
export const BAR_COLOR: Record<Theme, string> = { light: "#ffffff", dark: "#172020" };

export const THEME_CHOICES: { choice: ThemeChoice; label: string }[] = [
  { choice: "auto", label: "Auto" },
  { choice: "light", label: "Jasny" },
  { choice: "dark", label: "Ciemny" },
];

export function readChoice(saved: string | null): ThemeChoice {
  return saved === "light" || saved === "dark" ? saved : "auto";
}

export function resolveTheme(choice: ThemeChoice, phoneIsDark: boolean): Theme {
  if (choice === "auto") return phoneIsDark ? "dark" : "light";
  return choice;
}
