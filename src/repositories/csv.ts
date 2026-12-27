import type { FastingCategory, FastingRecord } from "../types/domain.ts";

function cell(value: string): string {
  // Neutralise spreadsheet formula injection, then quote per RFC 4180.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function recordsToCsv(records: FastingRecord[], categories: FastingCategory[]): string {
  const name = new Map(categories.map((category) => [category.id, category.name]));
  const rows = [...records]
    .sort((a, b) => a.date.localeCompare(b.date) || a.categoryId.localeCompare(b.categoryId))
    .map((record) =>
      [record.date, name.get(record.categoryId) ?? record.categoryId, record.status, record.notes, record.createdAt, record.updatedAt]
        .map(cell)
        .join(","),
    );
  return `${["date", "category", "status", "notes", "created_at", "updated_at"].join(",")}\r\n${rows.join("\r\n")}${rows.length ? "\r\n" : ""}`;
}

export function downloadCsv(content: string, filename: string): void {
  const blob = new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
