import type { FastingRecord } from "../types/domain.ts";

export interface QadaProgress {
  owed: number;
  completed: number;
  remaining: number;
}

/** Remaining = days the user says they owe, minus completed records in the Qada category. */
export function qadaProgress(owed: number, records: FastingRecord[]): QadaProgress {
  const completed = records.filter((record) => record.categoryId === "qada" && record.status === "completed").length;
  const safeOwed = Math.max(0, Math.floor(owed));
  return { owed: safeOwed, completed, remaining: Math.max(0, safeOwed - completed) };
}
