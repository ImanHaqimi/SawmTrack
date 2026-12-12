import { describe, expect, it } from "vitest";
import type { FastingSchedule } from "../types/domain.ts";
import { buildFastingIcs, fastingDatesToExport } from "./calendarExport.ts";

const schedule: FastingSchedule = {
  id: "s",
  startDate: "2026-12-01",
  startDayType: "fasting",
  scheduleType: "alternating",
  isActive: true,
  endedOn: null,
  createdAt: "2026-12-01T00:00:00.000Z",
};
const now = "2026-12-12T10:00:00.000Z";

describe("calendar export", () => {
  it("lists only planned fasting days, across a year boundary", () => {
    expect(fastingDatesToExport([schedule], "2026-12-29", 6)).toEqual(["2026-12-29", "2026-12-31", "2027-01-02"]);
  });

  it("exports nothing without a schedule", () => {
    const ics = buildFastingIcs([], { from: "2026-12-01", days: 10, reminderHourBefore: 21, now });
    expect(ics).not.toContain("BEGIN:VEVENT");
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
  });

  it("builds all-day events with a 21:00 evening-before reminder and stable UIDs", () => {
    const ics = buildFastingIcs([schedule], { from: "2026-12-11", days: 4, reminderHourBefore: 21, now });
    expect(ics).toContain("DTSTART;VALUE=DATE:20261211");
    expect(ics).toContain("DTEND;VALUE=DATE:20261212");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261213");
    expect(ics).not.toContain("DTSTART;VALUE=DATE:20261212");
    expect(ics).toContain("TRIGGER:-PT3H");
    expect(ics).toContain("UID:sawmtrack-20261211@sawmtrack.app");
    expect(ics).toContain("DTSTAMP:20261212T100000Z");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("supports other reminder hours", () => {
    const ics = buildFastingIcs([schedule], { from: "2026-12-11", days: 1, reminderHourBefore: 20, now });
    expect(ics).toContain("TRIGGER:-PT4H");
  });
});
