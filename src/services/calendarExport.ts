import type { FastingSchedule } from "../types/domain.ts";
import { addDays } from "../lib/dates.ts";
import { plannedDayType } from "./schedules.ts";

export interface IcsOptions {
  /** First date to include (YYYY-MM-DD). */
  from: string;
  /** Number of days to scan from `from`. */
  days: number;
  /** Hour (0-23) on the evening before the fast when the reminder fires. */
  reminderHourBefore: number;
  /** Timestamp used for DTSTAMP, e.g. new Date().toISOString(). */
  now: string;
}

function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function compact(date: string): string {
  return date.replace(/-/g, "");
}

function stamp(iso: string): string {
  return iso.replace(/[-:]/g, "").replace(/\.\d+/, "");
}

/** RFC 5545 line folding at 75 octets (ASCII content only here). */
function fold(line: string): string {
  if (line.length <= 75) return line;
  const parts = [line.slice(0, 75)];
  for (let index = 75; index < line.length; index += 74) parts.push(` ${line.slice(index, index + 74)}`);
  return parts.join("\r\n");
}

export function fastingDatesToExport(schedules: FastingSchedule[], from: string, days: number): string[] {
  const dates: string[] = [];
  for (let index = 0; index < days; index += 1) {
    const date = addDays(from, index);
    if (plannedDayType(schedules, date) === "fasting") dates.push(date);
  }
  return dates;
}

/**
 * Builds an iCalendar file with one all-day event per planned Puasa Daud fasting
 * day. An all-day event starts at 00:00, so a trigger of -PT(24-hour)H fires at
 * `reminderHourBefore`:00 on the evening before. Event UIDs are stable, so
 * re-importing an updated file replaces events instead of duplicating them.
 */
export function buildFastingIcs(schedules: FastingSchedule[], options: IcsOptions): string {
  const hour = Math.min(23, Math.max(0, Math.round(options.reminderHourBefore)));
  const triggerHours = 24 - hour;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SawmTrack//Puasa Daud//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText("SawmTrack - Puasa Daud")}`,
  ];
  for (const date of fastingDatesToExport(schedules, options.from, options.days)) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:sawmtrack-${compact(date)}@sawmtrack.app`,
      `DTSTAMP:${stamp(options.now)}`,
      `DTSTART;VALUE=DATE:${compact(date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
      `SUMMARY:${escapeText("Puasa Daud - fasting day")}`,
      `DESCRIPTION:${escapeText("Planned fasting day from SawmTrack. Record what actually happened in the app.")}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText("Puasa Daud tomorrow")}`,
      `TRIGGER:-PT${triggerHours}H`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

export function downloadIcs(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
