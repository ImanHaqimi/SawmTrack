import { describe, expect, it } from "vitest";
import type { FastingCategory, FastingRecord } from "../types/domain.ts";
import { recordsToCsv } from "./csv.ts";

const categories: FastingCategory[] = [{ id: "qada", name: "Qada", builtIn: true }];
const record = (over: Partial<FastingRecord>): FastingRecord => ({
  id: "1",
  date: "2026-12-02",
  categoryId: "qada",
  status: "completed",
  notes: "",
  createdAt: "c",
  updatedAt: "u",
  ...over,
});

describe("recordsToCsv", () => {
  it("writes a header and sorted rows with category names", () => {
    const csv = recordsToCsv([record({ date: "2026-12-05" }), record({ id: "2" })], categories);
    expect(csv.split("\r\n")).toEqual([
      "date,category,status,notes,created_at,updated_at",
      "2026-12-02,Qada,completed,,c,u",
      "2026-12-05,Qada,completed,,c,u",
      "",
    ]);
  });

  it("quotes commas, quotes and newlines", () => {
    const csv = recordsToCsv([record({ notes: 'said "hi", then\nleft' })], categories);
    expect(csv).toContain('"said ""hi"", then\nleft"');
  });

  it("neutralises spreadsheet formulas", () => {
    expect(recordsToCsv([record({ notes: "=SUM(A1)" })], categories)).toContain(",'=SUM(A1),");
  });
});
