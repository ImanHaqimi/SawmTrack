import { describe, expect, it } from "vitest";
import type { FastingRecord, FastingSchedule } from "../types/domain.ts";
import { computeAchievements } from "./achievements.ts";
import { monthlyGoalProgress } from "./goals.ts";
import { ramadanMonth, relevantRamadanYear } from "./ramadan.ts";
import { periodStats } from "./statistics.ts";
import { fastingStreaks } from "./streaks.ts";

const rec = (date: string, status: FastingRecord["status"], categoryId = "puasa_daud"): FastingRecord => ({
  id: `${date}-${categoryId}`,
  date,
  categoryId,
  status,
  notes: "",
  createdAt: "",
  updatedAt: "",
});

const schedule: FastingSchedule = {
  id: "s",
  startDate: "2026-12-01",
  startDayType: "fasting",
  scheduleType: "alternating",
  isActive: true,
  endedOn: null,
  createdAt: "2026-12-01T00:00:00.000Z",
};

describe("ramadanMonth", () => {
  it("finds Ramadan 1446 starting 1 March 2025 with 29 or 30 days", () => {
    const month = ramadanMonth(1446);
    expect(month?.start).toBe("2025-03-01");
    expect([29, 30]).toContain(month?.dates.length);
  });

  it("applies the offset", () => {
    expect(ramadanMonth(1446, 1)?.start).toBe("2025-02-28");
  });

  it("picks the current or next Ramadan year", () => {
    expect(relevantRamadanYear("2025-03-10")).toBe(1446);
    expect(relevantRamadanYear("2025-06-10")).toBe(1447);
  });
});

describe("monthlyGoalProgress", () => {
  it("returns null without a goal", () => {
    expect(monthlyGoalProgress(0, [], 2026, 12, "2026-12-10")).toBeNull();
  });

  it("tracks completed days and flags falling behind", () => {
    const records = [rec("2026-12-01", "completed"), rec("2026-12-02", "missed")];
    const progress = monthlyGoalProgress(20, records, 2026, 12, "2026-12-20");
    expect(progress?.completed).toBe(1);
    expect(progress?.behind).toBe(true);
    expect(progress?.reachable).toBe(false);
  });

  it("is on track when pace is met", () => {
    const records = Array.from({ length: 10 }, (_, i) => rec(`2026-12-${String(i + 1).padStart(2, "0")}`, "completed"));
    const progress = monthlyGoalProgress(20, records, 2026, 12, "2026-12-10");
    expect(progress?.behind).toBe(false);
    expect(progress?.reachable).toBe(true);
  });
});

describe("exempt days", () => {
  it("are excused from the plan and do not break the streak", () => {
    const records = [rec("2026-12-01", "completed"), rec("2026-12-03", "exempt"), rec("2026-12-05", "completed")];
    expect(fastingStreaks([schedule], records, "2026-12-06")).toEqual({ current: 2, longest: 2 });
    const stats = periodStats([schedule], records, "2026-12-01", "2026-12-06", "2026-12-06");
    expect(stats.scheduledToDate).toBe(2);
    expect(stats.missed).toBe(0);
    expect(stats.completionRate).toBe(1);
  });
});

describe("achievements", () => {
  it("marks thresholds as earned", () => {
    const records = Array.from({ length: 12 }, (_, i) => rec(`2026-11-${String(i + 1).padStart(2, "0")}`, "completed"));
    const list = computeAchievements({ records, longestStreak: 8 });
    const earned = list.filter((item) => item.earned).map((item) => item.id);
    expect(earned).toEqual(["total-1", "total-10", "streak-7"]);
    expect(list.find((item) => item.id === "total-30")?.current).toBe(12);
  });
});
