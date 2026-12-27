import { createContext, useContext } from "react";
import type {
  AppSnapshot,
  DayType,
  JournalEntry,
  RecordStatus,
  Settings,
} from "../types/domain.ts";

export interface RecordDraft {
  id?: string;
  date: string;
  categoryId: string;
  status: RecordStatus;
  notes: string;
}

export interface JournalDraft {
  id?: string;
  date: string;
  title: string;
  content: string;
  mood: string;
  energy: string;
}

export interface AppData extends AppSnapshot {
  persistError: string | null;
  undo: { label: string } | null;
  performUndo: () => void;
  dismissUndo: () => void;
  setDisplayName: (name: string) => void;
  setSettings: (partial: Partial<Settings>) => void;
  createSchedule: (startDate: string, startDayType: DayType) => string | null;
  pauseSchedule: (pauseOn: string) => string | null;
  saveRecord: (draft: RecordDraft) => string | null;
  deleteRecord: (id: string) => void;
  saveJournal: (draft: JournalDraft) => string | null;
  deleteJournal: (id: string) => void;
  addCategory: (name: string) => string | null;
  deleteCategory: (id: string) => string | null;
  importSnapshot: (snapshot: AppSnapshot) => void;
  resetAll: () => void;
}

export const AppDataContext = createContext<AppData | null>(null);

export function useAppData(): AppData {
  const value = useContext(AppDataContext);
  if (!value) throw new Error("useAppData must be used within AppDataProvider");
  return value;
}

export function journalFromEntry(entry: JournalEntry): JournalDraft {
  return {
    id: entry.id,
    date: entry.date,
    title: entry.title,
    content: entry.content,
    mood: entry.mood,
    energy: entry.energy,
  };
}
