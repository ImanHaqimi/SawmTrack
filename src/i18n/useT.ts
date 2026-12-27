import { useAppData } from "../context/app-data.ts";
import { translate, type Vars } from "./index.ts";

/**
 * Returns t(englishText, vars?). Write the English text as the key and use {name} placeholders,
 * e.g. t("{count} days remaining", { count: 3 }).
 */
export function useT(): (key: string, vars?: Vars) => string {
  const language = useAppData().settings.language;
  return (key, vars) => translate(language, key, vars);
}
