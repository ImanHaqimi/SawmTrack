import { addDays } from "../lib/dates.ts";
import { toHijri } from "./hijri.ts";

export interface RamadanMonth {
  hijriYear: number;
  start: string;
  dates: string[];
}

/**
 * Finds the Gregorian dates of Ramadan for a Hijri year using the locally computed
 * calendar (plus the user's offset). Returns null if it cannot be located.
 */
export function ramadanMonth(hijriYear: number, offset = 0): RamadanMonth | null {
  const approx = Math.floor(hijriYear * 0.970224 + 621.5744);
  let cursor = `${String(approx - 1).padStart(4, "0")}-01-01`;
  const stop = `${String(approx + 1).padStart(4, "0")}-12-31`;
  let start: string | null = null;
  for (let guard = 0; guard < 1100 && cursor <= stop; guard += 1) {
    const hijri = toHijri(cursor, offset);
    if (hijri && hijri.year === hijriYear && hijri.month === 9 && hijri.day === 1) {
      start = cursor;
      break;
    }
    cursor = addDays(cursor, 1);
  }
  if (!start) return null;
  const dates: string[] = [];
  for (let index = 0; index < 31; index += 1) {
    const date = addDays(start, index);
    const hijri = toHijri(date, offset);
    if (!hijri || hijri.month !== 9) break;
    dates.push(date);
  }
  return { hijriYear, start, dates };
}

/** The Hijri year of the current Ramadan, or of the next one once it has passed. */
export function relevantRamadanYear(today: string, offset = 0): number | null {
  const hijri = toHijri(today, offset);
  if (!hijri) return null;
  return hijri.month <= 9 ? hijri.year : hijri.year + 1;
}
