import { describe, expect, it } from "vitest";
import type { FastingRecord } from "../types/domain.ts";
import { formatHijri, toHijri } from "./hijri.ts";
import { qadaProgress } from "./qada.ts";
import { specialDaysFor, upcomingSpecialDays } from "./sunnah.ts";

describe("hijri", () => {
  it("converts a known Umm al-Qura date (1 Ramadan 1446 = 1 March 2025)", () => {
    expect(toHijri("2025-03-01")).toEqual({ year: 1446, month: 9, day: 1 });
  });

  it("applies the user's offset in either direction", () => {
    expect(toHijri("2025-03-01", -1)).toMatchObject({ month: 8 });
    expect(toHijri("2025-03-01", 1)).toEqual({ year: 1446, month: 9, day: 2 });
  });

  it("rejects invalid dates and formats readable text", () => {
    expect(toHijri("2025-02-30")).toBeNull();
    expect(formatHijri("2025-03-01")).toBe("1 Ramadan 1446 AH");
  });
});

describe("special days", () => {
  it("flags Mondays and Thursdays", () => {
    expect(specialDaysFor("2026-12-14").some((item) => item.label === "Monday")).toBe(true); // Monday
    expect(specialDaysFor("2026-12-17").some((item) => item.label === "Thursday")).toBe(true); // Thursday
    expect(specialDaysFor("2026-12-15")).toEqual([]);
  });

  it("finds Ashura and Arafah from the Hijri date", () => {
    const labels = (date: string) => specialDaysFor(date).map((item) => item.label);
    // 10 Muharram 1447 is 5 July 2025 (Umm al-Qura); 9 Dhu al-Hijjah 1446 is 5 June 2025.
    expect(labels("2025-07-05").some((label) => label.startsWith("Ashura"))).toBe(true);
    expect(labels("2025-06-05")).toContain("Day of Arafah");
  });

  it("lists upcoming special days in order and skips plain Mon/Thu", () => {
    const list = upcomingSpecialDays("2025-05-01", 3);
    expect(list).toHaveLength(3);
    expect(list[0]!.date <= list[1]!.date).toBe(true);
    expect(list.every((entry) => entry.days.every((day) => day.label !== "Monday"))).toBe(true);
  });
});

describe("qadaProgress", () => {
  const rec = (id: string, categoryId: string, status: "completed" | "missed"): FastingRecord => ({
    id,
    date: "2026-12-01",
    categoryId,
    status,
    notes: "",
    createdAt: "",
    updatedAt: "",
  });

  it("subtracts completed Qada days only", () => {
    const records = [rec("1", "qada", "completed"), rec("2", "qada", "missed"), rec("3", "puasa_daud", "completed")];
    expect(qadaProgress(5, records)).toEqual({ owed: 5, completed: 1, remaining: 4 });
  });

  it("never goes negative", () => {
    expect(qadaProgress(0, [rec("1", "qada", "completed")]).remaining).toBe(0);
  });
});
