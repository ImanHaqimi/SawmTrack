import { describe, expect, it } from "vitest";
import type { FastingSchedule } from "../types/domain.ts";
import { applyNewSchedule, pauseActiveSchedule, plannedDayType } from "./schedules.ts";

function schedule(
  partial: Pick<FastingSchedule, "id" | "startDate" | "startDayType"> & Partial<FastingSchedule>,
): FastingSchedule {
  return {
    scheduleType: "alternating",
    isActive: true,
    endedOn: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

describe("planned schedules", () => {
  const original = schedule({ id: "first", startDate: "2026-12-01", startDayType: "fasting" });

  it("does not move later days when a planned day is missed", () => {
    expect(plannedDayType([original], "2026-12-01")).toBe("fasting");
    expect(plannedDayType([original], "2026-12-07")).toBe("fasting");
    expect(plannedDayType([original], "2026-12-08")).toBe("rest");
  });

  it("keeps history when a new schedule starts", () => {
    const replacement = schedule({
      id: "second",
      startDate: "2026-12-05",
      startDayType: "rest",
      createdAt: "2026-12-05T00:00:00.000Z",
    });
    const schedules = applyNewSchedule([original], replacement);

    expect(plannedDayType(schedules, "2026-12-01")).toBe("fasting");
    expect(plannedDayType(schedules, "2026-12-04")).toBe("rest");
    expect(plannedDayType(schedules, "2026-12-05")).toBe("rest");
    expect(plannedDayType(schedules, "2026-12-06")).toBe("fasting");
    expect(schedules.find((item) => item.id === "first")?.endedOn).toBe("2026-12-04");
    expect(schedules.find((item) => item.id === "first")?.isActive).toBe(false);
  });

  it("stops the plan on the pause date without changing earlier days", () => {
    const paused = pauseActiveSchedule([original], "2026-12-06");
    expect(plannedDayType(paused, "2026-12-05")).toBe("fasting");
    expect(plannedDayType(paused, "2026-12-06")).toBeNull();
    expect(plannedDayType(paused, "2026-12-07")).toBeNull();
  });

  it("leaves an earlier closed schedule untouched", () => {
    const closed = schedule({
      id: "old",
      startDate: "2026-11-01",
      startDayType: "rest",
      isActive: false,
      endedOn: "2026-11-30",
    });
    const schedules = applyNewSchedule([closed, original], schedule({
      id: "next",
      startDate: "2027-01-01",
      startDayType: "fasting",
      createdAt: "2027-01-01T00:00:00.000Z",
    }));
    expect(schedules.find((item) => item.id === "old")?.endedOn).toBe("2026-11-30");
    expect(plannedDayType(schedules, "2026-11-01")).toBe("rest");
    expect(plannedDayType(schedules, "2026-12-31")).toBe("fasting");
    expect(plannedDayType(schedules, "2027-01-01")).toBe("fasting");
  });
});
