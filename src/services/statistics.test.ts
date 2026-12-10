import { describe, expect, it } from "vitest";
import type { FastingRecord, FastingSchedule } from "../types/domain.ts";
import { monthlyCompletedTrend, periodStats } from "./statistics.ts";

const schedule: FastingSchedule = {
  id: "schedule-1",
  startDate: "2026-12-01",
  startDayType: "fasting",
  scheduleType: "alternating",
  isActive: true,
  endedOn: null,
  createdAt: "2026-12-01T00:00:00.000Z",
};

function record(partial: Pick<FastingRecord, "id" | "date" | "categoryId" | "status">): FastingRecord {
  return {
    notes: "",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

describe("periodStats", () => {
  const records = [
    record({ id: "1", date: "2026-12-01", categoryId: "puasa_daud", status: "completed" }),
    record({ id: "2", date: "2026-12-03", categoryId: "puasa_daud", status: "missed" }),
    record({ id: "3", date: "2026-12-05", categoryId: "puasa_daud", status: "completed" }),
    record({ id: "4", date: "2026-12-02", categoryId: "qada", status: "completed" }),
    record({ id: "5", date: "2026-11-30", categoryId: "puasa_daud", status: "completed" }),
  ];

  it("counts the plan and the records separately", () => {
    const stats = periodStats([schedule], records, "2026-12-01", "2026-12-31", "2026-12-07");
    expect(stats.scheduled).toBe(16);
    expect(stats.scheduledToDate).toBe(4);
    expect(stats.completedOnPlan).toBe(2);
    expect(stats.missed).toBe(1);
    expect(stats.completionRate).toBe(0.5);
    expect(stats.byCategory).toEqual([
      { categoryId: "puasa_daud", completed: 2, missed: 1 },
      { categoryId: "qada", completed: 1, missed: 0 },
    ]);
  });

  it("does not treat a missed day as a shift in the plan", () => {
    const stats = periodStats([schedule], records, "2026-12-07", "2026-12-07", "2026-12-07");
    expect(stats.scheduled).toBe(1);
    expect(stats.completedOnPlan).toBe(0);
  });
});

describe("monthlyCompletedTrend", () => {
  it("returns months in chronological order", () => {
    const trend = monthlyCompletedTrend(
      [record({ id: "1", date: "2026-11-02", categoryId: "qada", status: "completed" })],
      { year: 2026, month: 12 },
      3,
    );
    expect(trend.map((point) => point.key)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(trend[1]?.completed).toBe(1);
    expect(trend[2]?.completed).toBe(0);
  });
});
