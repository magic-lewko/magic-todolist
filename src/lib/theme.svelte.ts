import { BAR_COLOR, readChoice, resolveTheme, THEME_KEY, type ThemeChoice } from "./theme.ts";

const darkPhone = window.matchMedia("(prefers-color-scheme: dark)");

function saved(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

function apply(choice: ThemeChoice): void {
  const theme = resolveTheme(choice, darkPhone.matches);
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOR[theme]);
}

class ThemeState {
  choice = $state<ThemeChoice>(readChoice(saved()));

  choose(choice: ThemeChoice): void {
    this.choice = choice;
    try {
      if (choice === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, choice);
    } catch {
      /* private mode: the choice lasts until the app closes */
    }
    apply(choice);
  }
}

export const theme = new ThemeState();

/** Applies the saved choice and follows the phone while the choice is "auto". */
export function startTheme(): void {
  apply(theme.choice);
  darkPhone.addEventListener("change", () => apply(theme.choice));
}
