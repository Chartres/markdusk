import "katex/dist/katex.min.css";
import "./smoke.css";
import "./amber.css";
import "./verdure.css";

export type Appearance = "system" | "light" | "dark";
export type Theme = "smoke" | "amber" | "verdure";

export function applyAppearance(mode: Appearance): void {
  if (mode === "system") {
    document.documentElement.removeAttribute("data-appearance");
  } else {
    document.documentElement.setAttribute("data-appearance", mode);
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
}

const THEME_KEY = "markdusk.theme.v1";
export const THEMES: Theme[] = ["smoke", "amber", "verdure"];

/** The theme the writer picked, or null before the first-launch choice. */
export function savedTheme(): Theme | null {
  try {
    const t = globalThis.localStorage?.getItem(THEME_KEY);
    return THEMES.includes(t as Theme) ? (t as Theme) : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme): void {
  try {
    globalThis.localStorage?.setItem(THEME_KEY, theme);
  } catch {
    // localStorage unavailable — the choice holds for this session.
  }
}
