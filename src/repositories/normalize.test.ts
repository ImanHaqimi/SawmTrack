import { describe, expect, it } from "vitest";
import { normalizeSnapshot, parseBackup } from "./normalize.ts";

describe("normalizeSnapshot", () => {
  it("drops invalid records and keeps one record per date and category", () => {
    const snapshot = normalizeSnapshot({
      records: [
        {
          id: "old",
          date: "2026-12-01",
          categoryId: "puasa_daud",
          status: "missed",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
        {
          id: "new",
          date: "2026-12-01",
          categoryId: "puasa_daud",
          status: "completed",
          notes: "Kept",
          updatedAt: "2026-12-02T00:00:00.000Z",
        },
        {
          id: "bad",
          date: "2026-02-31",
          categoryId: "qada",
          status: "completed",
        },
      ],
    });

    expect(snapshot?.records).toHaveLength(1);
    expect(snapshot?.records[0]?.status).toBe("completed");
    expect(snapshot?.records[0]?.notes).toBe("Kept");
    expect(snapshot?.categories.some((category) => category.id === "puasa_daud")).toBe(true);
  });

  it("repairs two open schedules so only the later one stays active", () => {
    const snapshot = normalizeSnapshot({
      schedules: [
        {
          id: "early",
          startDate: "2026-12-01",
          startDayType: "fasting",
          isActive: true,
          endedOn: null,
          createdAt: "2026-12-01T00:00:00.000Z",
        },
        {
          id: "later",
          startDate: "2026-12-10",
          startDayType: "rest",
          isActive: true,
          endedOn: null,
          createdAt: "2026-12-10T00:00:00.000Z",
        },
      ],
    });
    const early = snapshot?.schedules.find((schedule) => schedule.id === "early");
    const later = snapshot?.schedules.find((schedule) => schedule.id === "later");
    expect(early?.endedOn).toBe("2026-12-09");
    expect(early?.isActive).toBe(false);
    expect(later?.isActive).toBe(true);
    expect(later?.endedOn).toBeNull();
  });
});

describe("parseBackup", () => {
  it("rejects a file that is not a backup", () => {
    expect(parseBackup({ hello: "world" }).ok).toBe(false);
  });

  it("reads a version 1 backup", () => {
    const result = parseBackup({
      app: "sawmtrack",
      version: 1,
      exportedAt: "2026-12-07T00:00:00.000Z",
      data: {
        profile: { displayName: "Aminah" },
        journals: [
          {
            id: "journal-1",
            date: "2026-12-01",
            title: "Evening",
            content: "A quiet day.",
            mood: "Calm",
            energy: "Steady",
          },
        ],
      },
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.snapshot.profile.displayName).toBe("Aminah");
      expect(result.snapshot.journals[0]?.content).toBe("A quiet day.");
    }
  });
});
