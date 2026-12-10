import { describe, expect, it } from "vitest";
import { addDays, daysBetween, eachDate, monthGrid, parseDateOnly, shiftMonth } from "./dates.ts";

describe("parseDateOnly", () => {
  it("accepts a real calendar date", () => {
    expect(parseDateOnly("2026-12-01")).toEqual({ year: 2026, month: 12, day: 1 });
  });

  it("rejects impossible dates", () => {
    expect(parseDateOnly("2026-02-31")).toBeNull();
    expect(parseDateOnly("2025-02-29")).toBeNull();
    expect(parseDateOnly("2026-13-01")).toBeNull();
    expect(parseDateOnly("01-12-2026")).toBeNull();
  });

  it("accepts 29 February in a leap year", () => {
    expect(parseDateOnly("2024-02-29")).toEqual({ year: 2024, month: 2, day: 29 });
  });
});

describe("daysBetween", () => {
  it("counts calendar days across a leap day", () => {
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
  });

  it("counts the same span as one day outside a leap year", () => {
    expect(daysBetween("2025-02-28", "2025-03-01")).toBe(1);
  });

  it("crosses a month and a year", () => {
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2026-11-30", "2026-12-01")).toBe(1);
  });
});

describe("addDays", () => {
  it("moves across month ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
  });
});

describe("monthGrid", () => {
  it("starts the week on Monday", () => {
    const grid = monthGrid(2026, 12);
    expect(grid[0]?.date).toBeNull();
    expect(grid[1]?.date).toBe("2026-12-01");
    expect(grid.filter((cell) => cell.date).length).toBe(31);
  });
});

describe("shiftMonth", () => {
  it("rolls from December into January", () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  });
});

describe("eachDate", () => {
  it("includes both ends", () => {
    expect(eachDate("2026-12-01", "2026-12-03")).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
  });
});
