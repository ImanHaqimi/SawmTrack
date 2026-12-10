import type { DayType } from "../types/domain.ts";
import { daysBetween } from "../lib/dates.ts";

/**
 * Day type for one date on a Puasa Daud anchor.
 * A missed or completed fast must never be an input: the pattern does not move.
 * Returns null when the target is before the anchor or either date is invalid.
 */
export function getPuasaDaudDay(
  startDate: string,
  startDayType: DayType,
  targetDate: string,
): DayType | null {
  if (startDayType !== "fasting" && startDayType !== "rest") return null;
  const difference = daysBetween(startDate, targetDate);
  if (difference === null || difference < 0) return null;
  if (difference % 2 === 0) return startDayType;
  return startDayType === "fasting" ? "rest" : "fasting";
}
