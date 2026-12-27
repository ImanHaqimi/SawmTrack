import type { FastingRecord } from "../types/domain.ts";
import { inRange, monthBounds } from "../lib/dates.ts";

export interface GoalProgress {
  goal: number;
  completed: number;
  daysLeft: number;
  /** Where you would be if spread evenly across the month. */
  expectedByNow: number;
  behind: boolean;
  reachable: boolean;
}

/** Counts completed fasting days (all categories) in a calendar month against a personal goal. */
export function monthlyGoalProgress(
  goal: number,
  records: FastingRecord[],
  year: number,
  month: number,
  today: string,
): GoalProgress | null {
  const bounds = monthBounds(year, month);
  if (!bounds || goal <= 0) return null;
  const days = Number(bounds.end.slice(-2));
  const dayOfMonth = Math.min(days, Math.max(1, Number(today.slice(-2))));
  const completed = new Set(
    records
      .filter((record) => record.status === "completed" && inRange(record.date, bounds.start, bounds.end))
      .map((record) => `${record.date}|${record.categoryId}`),
  ).size;
  const daysLeft = days - dayOfMonth + 1;
  const expectedByNow = (goal * dayOfMonth) / days;
  return {
    goal,
    completed,
    daysLeft,
    expectedByNow,
    behind: completed < goal && expectedByNow - completed >= 2,
    reachable: goal - completed <= daysLeft,
  };
}
