let activeLocale = "en-GB";

/** Locale used by the display formatters below (set from the language setting). */
export function setDateLocale(locale: string): void {
  activeLocale = locale;
}

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function parseDateOnly(value: string): CalendarDate | null {
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatDateOnly(date: CalendarDate): string {
  const month = String(date.month).padStart(2, "0");
  const day = String(date.day).padStart(2, "0");
  return `${date.year}-${month}-${day}`;
}

export function toUtcDayNumber(date: CalendarDate): number {
  return Math.floor(Date.UTC(date.year, date.month - 1, date.day) / 86_400_000);
}

export function daysBetween(start: string, target: string): number | null {
  const startDate = parseDateOnly(start);
  const targetDate = parseDateOnly(target);
  if (!startDate || !targetDate) return null;
  return toUtcDayNumber(targetDate) - toUtcDayNumber(startDate);
}

export function addDays(iso: string, amount: number): string {
  const parsed = parseDateOnly(iso);
  if (!parsed) throw new Error(`Invalid date: ${iso}`);
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + amount));
  return formatDateOnly({
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  });
}

export function isOnOrBefore(date: string, limit: string): boolean {
  const difference = daysBetween(date, limit);
  return difference !== null && difference >= 0;
}

export function inRange(date: string, start: string, end: string): boolean {
  const afterStart = daysBetween(start, date);
  const beforeEnd = daysBetween(date, end);
  return afterStart !== null && beforeEnd !== null && afterStart >= 0 && beforeEnd >= 0;
}

export function eachDate(start: string, end: string): string[] {
  const span = daysBetween(start, end);
  if (span === null || span < 0) return [];
  const dates: string[] = [];
  for (let index = 0; index <= span; index += 1) dates.push(addDays(start, index));
  return dates;
}

export function todayISO(now = new Date()): string {
  return formatDateOnly({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
}

export function monthBounds(year: number, month: number): { start: string; end: string } | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    start: formatDateOnly({ year, month, day: 1 }),
    end: formatDateOnly({ year, month, day: last }),
  };
}

export function yearBounds(year: number): { start: string; end: string } | null {
  if (!Number.isInteger(year) || year < 1) return null;
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const shifted = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1 };
}

export interface MonthCell {
  date: string | null;
}

export function monthGrid(year: number, month: number): MonthCell[] {
  const bounds = monthBounds(year, month);
  if (!bounds) return [];
  const weekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const leading = (weekday + 6) % 7;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: MonthCell[] = [];
  for (let index = 0; index < leading; index += 1) cells.push({ date: null });
  for (let day = 1; day <= last; day += 1) {
    cells.push({ date: formatDateOnly({ year, month, day }) });
  }
  while (cells.length % 7 !== 0) cells.push({ date: null });
  return cells;
}

function utcDate(iso: string): Date | null {
  const parsed = parseDateOnly(iso);
  if (!parsed) return null;
  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
}

export function formatLongDate(iso: string): string {
  const date = utcDate(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat(activeLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatMediumDate(iso: string): string {
  const date = utcDate(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat(activeLocale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatMonthYear(year: number, month: number): string {
  const label = MONTH_LABELS[month - 1] ?? "";
  return `${label} ${year}`;
}
