import type { FastingRecord, FastingSchedule } from "../types/domain.ts";
import { eachDate, inRange, isOnOrBefore, monthBounds } from "../lib/dates.ts";
import { plannedDayType } from "./schedules.ts";

export interface CategoryBreakdown {
  categoryId: string;
  completed: number;
  missed: number;
}

export interface PeriodStats {
  scheduled: number;
  scheduledToDate: number;
  completedOnPlan: number;
  missed: number;
  completionRate: number | null;
  byCategory: CategoryBreakdown[];
}

export interface TrendPoint {
  key: string;
  label: string;
  completed: number;
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function periodStats(
  schedules: FastingSchedule[],
  records: FastingRecord[],
  start: string,
  end: string,
  today: string,
): PeriodStats {
  const planned = new Set<string>();
  let scheduled = 0;
  let scheduledToDate = 0;

  for (const date of eachDate(start, end)) {
    if (plannedDayType(schedules, date) !== "fasting") continue;
    scheduled += 1;
    planned.add(date);
    if (isOnOrBefore(date, today)) scheduledToDate += 1;
  }

  const ranged = records.filter((record) => inRange(record.date, start, end));
  // Days the user marked exempt are excused: they leave the "planned so far" count.
  const exemptDates = new Set(
    ranged
      .filter((record) => record.categoryId === "puasa_daud" && record.status === "exempt")
      .map((record) => record.date),
  );
  for (const date of exemptDates) {
    if (planned.has(date) && isOnOrBefore(date, today)) scheduledToDate -= 1;
  }
  const seen = new Set<string>();
  let completedOnPlan = 0;
  for (const record of ranged) {
    if (record.categoryId !== "puasa_daud" || record.status !== "completed") continue;
    if (!planned.has(record.date) || !isOnOrBefore(record.date, today)) continue;
    if (seen.has(record.date)) continue;
    seen.add(record.date);
    completedOnPlan += 1;
  }

  const missed = ranged.filter(
    (record) => record.categoryId === "puasa_daud" && record.status === "missed",
  ).length;

  const byCategory = new Map<string, CategoryBreakdown>();
  for (const record of ranged) {
    const current = byCategory.get(record.categoryId) ?? {
      categoryId: record.categoryId,
      completed: 0,
      missed: 0,
    };
    if (record.status === "completed") current.completed += 1;
    if (record.status === "missed") current.missed += 1;
    byCategory.set(record.categoryId, current);
  }

  return {
    scheduled,
    scheduledToDate,
    completedOnPlan,
    missed,
    completionRate: scheduledToDate === 0 ? null : completedOnPlan / scheduledToDate,
    byCategory: [...byCategory.values()].sort(
      (left, right) => right.completed - left.completed || left.categoryId.localeCompare(right.categoryId),
    ),
  };
}

export function completedCount(records: FastingRecord[]): number {
  return records.filter((record) => record.status === "completed").length;
}

export function monthlyCompletedTrend(
  records: FastingRecord[],
  endMonth: { year: number; month: number },
  months: number,
): TrendPoint[] {
  const points: TrendPoint[] = [];
  let year = endMonth.year;
  let month = endMonth.month;
  for (let index = 0; index < months; index += 1) {
    const bounds = monthBounds(year, month);
    const completed = bounds
      ? records.filter((record) => record.status === "completed" && inRange(record.date, bounds.start, bounds.end))
          .length
      : 0;
    points.push({
      key: `${year}-${String(month).padStart(2, "0")}`,
      label: `${SHORT_MONTHS[month - 1] ?? ""} ${String(year).slice(2)}`,
      completed,
    });
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
  return points.reverse();
}
