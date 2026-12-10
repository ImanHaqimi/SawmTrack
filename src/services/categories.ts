import type { FastingCategory } from "../types/domain.ts";

export const BUILT_IN_CATEGORIES: readonly FastingCategory[] = [
  { id: "puasa_daud", name: "Puasa Daud", builtIn: true },
  { id: "ramadan", name: "Ramadan", builtIn: true },
  { id: "qada", name: "Qada", builtIn: true },
  { id: "monday_thursday", name: "Monday–Thursday", builtIn: true },
  { id: "arafah", name: "Arafah", builtIn: true },
  { id: "ashura", name: "Ashura", builtIn: true },
  { id: "syawal", name: "Syawal", builtIn: true },
];

const BUILT_IN_IDS = new Set(BUILT_IN_CATEGORIES.map((category) => category.id));

export function isBuiltInCategory(id: string): boolean {
  return BUILT_IN_IDS.has(id);
}

export function categoryName(categories: FastingCategory[], id: string): string {
  return categories.find((category) => category.id === id)?.name ?? "Unknown category";
}

export function withBuiltInCategories(categories: FastingCategory[]): FastingCategory[] {
  const custom = categories.filter((category) => !category.builtIn && !BUILT_IN_IDS.has(category.id));
  return [...BUILT_IN_CATEGORIES.map((category) => ({ ...category })), ...custom];
}
