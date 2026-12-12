import { addDays } from "../lib/dates.ts";
import { toHijri } from "./hijri.ts";

export interface SpecialDay {
  kind: "sunnah" | "event";
  label: string;
}

function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/**
 * Informational list of commonly observed voluntary fasting days and Islamic events for a
 * date. It does not decide what is valid or required, and Hijri dates depend on the
 * calendar method and the user's offset setting.
 */
export function specialDaysFor(date: string, offset = 0): SpecialDay[] {
  const result: SpecialDay[] = [];
  const weekday = weekdayOf(date);
  if (weekday === 1) result.push({ kind: "sunnah", label: "Monday" });
  if (weekday === 4) result.push({ kind: "sunnah", label: "Thursday" });

  const hijri = toHijri(date, offset);
  if (!hijri) return result;
  const { month, day } = hijri;

  if (month === 1 && day === 9) result.push({ kind: "sunnah", label: "Tasu'a (9 Muharram)" });
  if (month === 1 && day === 10) result.push({ kind: "sunnah", label: "Ashura (10 Muharram)" });
  if (month === 12 && day === 9) result.push({ kind: "sunnah", label: "Day of Arafah" });
  if (month === 12 && day === 8) result.push({ kind: "event", label: "Tarwiyah (8 Dhu al-Hijjah)" });
  if ([13, 14, 15].includes(day) && !(month === 12 && day === 13)) {
    result.push({ kind: "sunnah", label: "White Day (Ayyam al-Bid)" });
  }
  if (month === 10 && day >= 2) result.push({ kind: "sunnah", label: "Shawwal (six days)" });
  if (month === 10 && day === 1) result.push({ kind: "event", label: "Eid al-Fitr" });
  if (month === 12 && day === 10) result.push({ kind: "event", label: "Eid al-Adha" });
  if (month === 9 && day === 1) result.push({ kind: "event", label: "First day of Ramadan" });
  return result;
}

export interface UpcomingSpecialDay {
  date: string;
  days: SpecialDay[];
}

/** Next special days, leaving out the plain Monday/Thursday and daily Shawwal entries. */
export function upcomingSpecialDays(from: string, count: number, offset = 0, horizon = 400): UpcomingSpecialDay[] {
  const found: UpcomingSpecialDay[] = [];
  for (let index = 0; index < horizon && found.length < count; index += 1) {
    const date = addDays(from, index);
    const days = specialDaysFor(date, offset).filter(
      (item) => item.label !== "Monday" && item.label !== "Thursday" && !item.label.startsWith("Shawwal"),
    );
    if (days.length > 0) found.push({ date, days });
  }
  return found;
}
