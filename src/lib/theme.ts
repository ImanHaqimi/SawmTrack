import type { ThemePreference } from "../types/domain.ts";

const STORAGE_KEY = "sawmtrack-theme";

export function applyTheme(theme: ThemePreference): void {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && systemDark);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  localStorage.setItem(STORAGE_KEY, theme);
}

export function storedThemePreference(): ThemePreference | null {
  const value = localStorage.getItem(STORAGE_KEY);
  if (value === "light" || value === "dark" || value === "system") return value;
  return null;
}
