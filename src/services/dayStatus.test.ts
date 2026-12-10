import { describe, expect, it } from "vitest";
import type { FastingRecord } from "../types/domain.ts";
import { dayTone } from "./dayStatus.ts";

function record(categoryId: string, status: FastingRecord["status"]): FastingRecord {
  return {
    id: categoryId,
    date: "2026-12-01",
    categoryId,
    status,
    notes: "",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

describe("dayTone", () => {
  it("prefers a completed Puasa Daud record", () => {
    expect(dayTone("fasting", [record("puasa_daud", "completed")])).toBe("completed");
  });

  it("marks a missed planned fast", () => {
    expect(dayTone("fasting", [record("puasa_daud", "missed")])).toBe("missed");
  });

  it("uses gold for another completed category", () => {
    expect(dayTone("rest", [record("qada", "completed")])).toBe("other");
  });

  it("shows the plan when nothing is recorded", () => {
    expect(dayTone("fasting", [])).toBe("scheduled");
    expect(dayTone("rest", [])).toBe("rest");
    expect(dayTone(null, [])).toBe("plain");
  });
});
