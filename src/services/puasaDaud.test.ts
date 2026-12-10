import { describe, expect, it } from "vitest";
import { getPuasaDaudDay } from "./puasaDaud.ts";

describe("getPuasaDaudDay", () => {
  it("matches the starting day", () => {
    expect(getPuasaDaudDay("2026-12-01", "fasting", "2026-12-01")).toBe("fasting");
  });

  it("uses the opposite type on the following day", () => {
    expect(getPuasaDaudDay("2026-12-01", "fasting", "2026-12-02")).toBe("rest");
  });

  it("returns to the starting type two days later", () => {
    expect(getPuasaDaudDay("2026-12-01", "fasting", "2026-12-03")).toBe("fasting");
  });

  it("follows the example week", () => {
    const expected = ["fasting", "rest", "fasting", "rest", "fasting", "rest", "fasting"];
    expected.forEach((dayType, index) => {
      const day = String(index + 1).padStart(2, "0");
      expect(getPuasaDaudDay("2026-12-01", "fasting", `2026-12-${day}`)).toBe(dayType);
    });
  });

  it("alternates when the anchor is a rest day", () => {
    expect(getPuasaDaudDay("2026-12-01", "rest", "2026-12-01")).toBe("rest");
    expect(getPuasaDaudDay("2026-12-01", "rest", "2026-12-02")).toBe("fasting");
  });

  it("keeps alternating across a month boundary", () => {
    expect(getPuasaDaudDay("2026-11-30", "fasting", "2026-12-01")).toBe("rest");
  });

  it("keeps alternating across a year boundary", () => {
    expect(getPuasaDaudDay("2026-12-31", "fasting", "2027-01-01")).toBe("rest");
  });

  it("keeps alternating across a leap day", () => {
    expect(getPuasaDaudDay("2024-02-28", "fasting", "2024-02-29")).toBe("rest");
    expect(getPuasaDaudDay("2024-02-28", "fasting", "2024-03-01")).toBe("fasting");
  });

  it("counts a non-leap February correctly", () => {
    expect(getPuasaDaudDay("2025-02-28", "fasting", "2025-03-01")).toBe("rest");
  });

  it("returns null before the anchor and for invalid dates", () => {
    expect(getPuasaDaudDay("2026-12-01", "fasting", "2026-11-30")).toBeNull();
    expect(getPuasaDaudDay("2026-02-31", "fasting", "2026-03-01")).toBeNull();
    expect(getPuasaDaudDay("2026-12-01", "fasting", "2026-13-01")).toBeNull();
  });
});
