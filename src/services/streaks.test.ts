import { describe, expect, it } from "vitest";
import type { FastingRecord, FastingSchedule } from "../types/domain.ts";
import { fastingStreaks } from "./streaks.ts";

const schedule: FastingSchedule = {
  id: "s",
  startDate: "2026-12-01",
  startDayType: "fasting",
  scheduleType: "alternating",
  isActive: true,
  endedOn: null,
  createdAt: "2026-12-01T00:00:00.000Z",
};

const done = (date: string, status: "completed" | "missed" = "completed"): FastingRecord => ({
  id: date,
  date,
  categoryId: "puasa_daud",
  status,
  notes: "",
  createdAt: "",
  updatedAt: "",
});

describe("fastingStreaks", () => {
  it("returns zero without a schedule", () => {
    expect(fastingStreaks([], [], "2026-12-10")).toEqual({ current: 0, longest: 0 });
  });

  it("counts planned days and skips rest days", () => {
    const records = [done("2026-12-01"), done("2026-12-03"), done("2026-12-05")];
    expect(fastingStreaks([schedule], records, "2026-12-06")).toEqual({ current: 3, longest: 3 });
  });

  it("a missed day breaks the current streak but keeps the longest", () => {
    const records = [done("2026-12-01"), done("2026-12-03"), done("2026-12-05", "missed"), done("2026-12-07")];
    expect(fastingStreaks([schedule], records, "2026-12-08")).toEqual({ current: 1, longest: 2 });
  });

  it("an unrecorded past planned day breaks the streak, but unrecorded today does not", () => {
    const records = [done("2026-12-01"), done("2026-12-03")];
    expect(fastingStreaks([schedule], records, "2026-12-05").current).toBe(2);
    expect(fastingStreaks([schedule], records, "2026-12-06").current).toBe(0);
  });
});
