import { addDays, parseDateOnly } from "../lib/dates.ts";

export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

export const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi' al-awwal",
  "Rabi' al-thani",
  "Jumada al-awwal",
  "Jumada al-thani",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qi'dah",
  "Dhu al-Hijjah",
] as const;

const formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Converts a Gregorian date-only string to the Umm al-Qura Hijri calendar, computed
 * locally by the browser. `offset` (days) lets users match their local moon sighting.
 * Returns null for invalid input.
 */
export function toHijri(date: string, offset = 0): HijriDate | null {
  const parsed = parseDateOnly(date);
  if (!parsed) return null;
  const shifted = parseDateOnly(addDays(date, offset));
  if (!shifted) return null;
  const parts = formatter.formatToParts(new Date(Date.UTC(shifted.year, shifted.month - 1, shifted.day)));
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const year = read("year");
  const month = read("month");
  const day = read("day");
  if (![year, month, day].every(Number.isFinite)) return null;
  return { year, month, day };
}

export function formatHijri(date: string, offset = 0): string {
  const hijri = toHijri(date, offset);
  if (!hijri) return "";
  return `${hijri.day} ${HIJRI_MONTHS[hijri.month - 1] ?? ""} ${hijri.year} AH`;
}
