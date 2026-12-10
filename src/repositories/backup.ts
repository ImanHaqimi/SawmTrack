import type { AppSnapshot } from "../types/domain.ts";
import { todayISO } from "../lib/dates.ts";

export interface BackupFile {
  app: "sawmtrack";
  version: 1;
  exportedAt: string;
  data: AppSnapshot;
}

export function createBackup(snapshot: AppSnapshot, exportedAt = new Date().toISOString()): BackupFile {
  return {
    app: "sawmtrack",
    version: 1,
    exportedAt,
    data: snapshot,
  };
}

export function downloadBackup(snapshot: AppSnapshot): void {
  const payload = createBackup(snapshot);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sawmtrack-backup-${todayISO()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
