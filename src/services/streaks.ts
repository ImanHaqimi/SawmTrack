import type { FastingRecord, FastingSchedule } from "../types/domain.ts";
import { addDays, daysBetween } from "../lib/dates.ts";
import { plannedDayType } from "./schedules.ts";

export interface StreakInfo {
  current: number;
  longest: number;
}

/**
 * A streak counts consecutive planned Puasa Daud fasting days that were recorded
 * as completed. Rest days are skipped. A missed or unrecorded past planned day
 * ends the streak. Today does not break the streak while it is still unrecorded.
 * Streaks are display-only and never influence the schedule.
 */
export function fastingStreaks(
  schedules: FastingSchedule[],
  records: FastingRecord[],
  today: string,
): StreakInfo {
  const status = new Map<string, string>();
  for (const record of records) {
    if (record.categoryId === "puasa_daud") status.set(record.date, record.status);
  }
  const first = schedules.map((schedule) => schedule.startDate).sort()[0];
  if (!first || (daysBetween(first, today) ?? -1) < 0) return { current: 0, longest: 0 };

  let longest = 0;
  let run = 0;
  const span = daysBetween(first, today) ?? 0;
  for (let index = 0; index <= span; index += 1) {
    const date = addDays(first, index);
    if (plannedDayType(schedules, date) !== "fasting") continue;
    const state = status.get(date);
    if (state === "completed") {
      run += 1;
      longest = Math.max(longest, run);
    } else if (state === "exempt" || (date === today && state === undefined)) {
      // exempt days and an undecided today neither extend nor break the streak
    } else {
      run = 0;
    }
  }
  return { current: run, longest };
}
