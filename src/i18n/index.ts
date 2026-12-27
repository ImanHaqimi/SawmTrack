export type Lang = "en" | "ms";

/** Dictionaries map the English source text to its translation. Missing keys fall back to English. */
import { msShell } from "./ms.shell.ts";
import { msDashboard } from "./ms.dashboard.ts";
import { msRecords } from "./ms.records.ts";
import { msSettings } from "./ms.settings.ts";

const MS: Record<string, string> = { ...msShell, ...msDashboard, ...msRecords, ...msSettings };

export type Vars = Record<string, string | number>;

export function translate(lang: Lang, key: string, vars?: Vars): string {
  const template = lang === "ms" ? (MS[key] ?? key) : key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}

export function dateLocale(lang: Lang): string {
  return lang === "ms" ? "ms-MY" : "en-GB";
}
