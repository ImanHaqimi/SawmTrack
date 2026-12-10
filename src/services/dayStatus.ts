import type { DayType, FastingRecord } from "../types/domain.ts";

export type DayTone = "completed" | "missed" | "other" | "scheduled" | "rest" | "plain";

export function dayTone(plan: DayType | null, dayRecords: FastingRecord[]): DayTone {
  const daud = dayRecords.find((record) => record.categoryId === "puasa_daud");
  const otherCompleted = dayRecords.some(
    (record) => record.categoryId !== "puasa_daud" && record.status === "completed",
  );
  const anyMissed = dayRecords.some((record) => record.status === "missed");

  if (daud?.status === "completed") return "completed";
  if (daud?.status === "missed") return "missed";
  if (otherCompleted) return "other";
  if (plan === "fasting") return "scheduled";
  if (plan === "rest") return "rest";
  if (anyMissed) return "missed";
  return "plain";
}

export function hasOtherFast(dayRecords: FastingRecord[]): boolean {
  return dayRecords.some((record) => record.categoryId !== "puasa_daud" && record.status === "completed");
}
