import type {
  AppSnapshot,
  CalendarDisplay,
  FastingCategory,
  FastingRecord,
  FastingSchedule,
  JournalEntry,
  LanguagePreference,
  RecordStatus,
  Settings,
  ThemePreference,
} from "../types/domain.ts";
import { LIMITS } from "../lib/limits.ts";
import { parseDateOnly } from "../lib/dates.ts";
import { isBuiltInCategory, withBuiltInCategories } from "../services/categories.ts";
import { allowedOption, ENERGY_LEVELS, MOODS } from "../services/journalOptions.ts";
import { repairSchedules } from "../services/schedules.ts";

const THEMES = new Set<ThemePreference>(["light", "dark", "system"]);
const STATUSES = new Set<RecordStatus>(["completed", "missed", "exempt"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function requiredId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 80) return null;
  return trimmed;
}

function dateField(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return parseDateOnly(value) ? value : null;
}

function timestamp(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 40) return fallback;
  return trimmed;
}

export function createDefaultSnapshot(): AppSnapshot {
  return {
    profile: { displayName: "" },
    settings: {
      theme: "system",
      language: "en",
      calendarDisplay: "gregorian",
      hijriOffset: 0,
      qadaOwed: 0,
      monthlyGoal: 0,
    },
    schedules: [],
    records: [],
    categories: withBuiltInCategories([]),
    journals: [],
  };
}

function unwrap(input: unknown): Record<string, unknown> | null {
  if (!isRecord(input)) return null;
  if (input.app === "sawmtrack") {
    if (input.version !== 1 || !isRecord(input.data)) return null;
    return input.data;
  }
  return input;
}

function clampInt(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function readSettings(value: unknown): Settings {
  const source = isRecord(value) ? value : {};
  const theme = source.theme;
  const language = source.language;
  const calendarDisplay = source.calendarDisplay;
  return {
    theme: typeof theme === "string" && THEMES.has(theme as ThemePreference) ? (theme as ThemePreference) : "system",
    language: language === "ms" ? ("ms" as LanguagePreference) : ("en" as LanguagePreference),
    calendarDisplay: calendarDisplay === "hijri" ? ("hijri" as CalendarDisplay) : ("gregorian" as CalendarDisplay),
    hijriOffset: clampInt(source.hijriOffset, -2, 2),
    qadaOwed: clampInt(source.qadaOwed, 0, 1000),
    monthlyGoal: clampInt(source.monthlyGoal, 0, 31),
  };
}

function readCategories(value: unknown): FastingCategory[] {
  if (!Array.isArray(value)) return withBuiltInCategories([]);
  const custom: FastingCategory[] = [];
  for (const item of value) {
    if (!isRecord(item) || item.builtIn === true) continue;
    const id = requiredId(item.id);
    const name = text(item.name, LIMITS.category);
    if (!id || name.length < 2 || isBuiltInCategory(id)) continue;
    if (custom.some((category) => category.id === id || category.name.toLowerCase() === name.toLowerCase())) continue;
    custom.push({ id, name, builtIn: false });
  }
  return withBuiltInCategories(custom);
}

function readSchedules(value: unknown, now: string): FastingSchedule[] {
  if (!Array.isArray(value)) return [];
  const schedules: FastingSchedule[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = requiredId(item.id);
    const startDate = dateField(item.startDate);
    const startDayType = item.startDayType === "rest" ? "rest" : item.startDayType === "fasting" ? "fasting" : null;
    if (!id || !startDate || !startDayType) continue;
    if (schedules.some((schedule) => schedule.id === id)) continue;
    const endedOn = item.endedOn === null || item.endedOn === undefined ? null : dateField(item.endedOn);
    if (item.endedOn !== null && item.endedOn !== undefined && endedOn === null) continue;
    schedules.push({
      id,
      startDate,
      startDayType,
      scheduleType: "alternating",
      isActive: item.isActive === true && endedOn === null,
      endedOn,
      createdAt: timestamp(item.createdAt, now),
    });
  }
  return repairSchedules(schedules);
}

function readRecords(value: unknown, now: string): FastingRecord[] {
  if (!Array.isArray(value)) return [];
  const records: FastingRecord[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = requiredId(item.id);
    const date = dateField(item.date);
    const categoryId = requiredId(item.categoryId);
    const status = typeof item.status === "string" && STATUSES.has(item.status as RecordStatus)
      ? (item.status as RecordStatus)
      : null;
    if (!id || !date || !categoryId || !status) continue;
    const record: FastingRecord = {
      id,
      date,
      categoryId,
      status,
      notes: text(item.notes, LIMITS.notes),
      createdAt: timestamp(item.createdAt, now),
      updatedAt: timestamp(item.updatedAt, now),
    };
    const key = `${record.date}|${record.categoryId}`;
    const existingIndex = records.findIndex(
      (current) => current.id === record.id || `${current.date}|${current.categoryId}` === key,
    );
    if (existingIndex === -1) {
      records.push(record);
      continue;
    }
    const existing = records[existingIndex];
    if (existing && record.updatedAt >= existing.updatedAt) records[existingIndex] = record;
  }
  return records;
}

function readJournals(value: unknown, now: string): JournalEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: JournalEntry[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = requiredId(item.id);
    const date = dateField(item.date);
    const content = text(item.content, LIMITS.journal);
    if (!id || !date || !content) continue;
    if (entries.some((entry) => entry.id === id)) continue;
    entries.push({
      id,
      date,
      title: text(item.title, LIMITS.title) || "Reflection",
      content,
      mood: allowedOption(text(item.mood, 40), MOODS),
      energy: allowedOption(text(item.energy, 40), ENERGY_LEVELS),
      createdAt: timestamp(item.createdAt, now),
      updatedAt: timestamp(item.updatedAt, now),
    });
  }
  return entries;
}

export function normalizeSnapshot(input: unknown, now = "2026-01-01T00:00:00.000Z"): AppSnapshot | null {
  const data = unwrap(input);
  if (!data) return null;
  const profile = isRecord(data.profile) ? data.profile : {};
  return {
    profile: { displayName: text(profile.displayName, LIMITS.name) },
    settings: readSettings(data.settings),
    schedules: readSchedules(data.schedules, now),
    records: readRecords(data.records, now),
    categories: readCategories(data.categories),
    journals: readJournals(data.journals, now),
  };
}

export function parseBackup(
  input: unknown,
  now = "2026-01-01T00:00:00.000Z",
): { ok: true; snapshot: AppSnapshot } | { ok: false; error: string } {
  if (!isRecord(input) || input.app !== "sawmtrack" || input.version !== 1 || !isRecord(input.data)) {
    return { ok: false, error: "This file is not a SawmTrack backup." };
  }
  for (const key of ["records", "schedules", "journals", "categories"] as const) {
    const value = input.data[key];
    if (value !== undefined && !Array.isArray(value)) {
      return { ok: false, error: "The backup data is not in a recognised shape." };
    }
    if (Array.isArray(value) && value.length > LIMITS.backupItems) {
      return { ok: false, error: "The backup is too large to import." };
    }
  }
  const snapshot = normalizeSnapshot(input.data, now);
  if (!snapshot) return { ok: false, error: "The backup could not be read." };
  return { ok: true, snapshot };
}
