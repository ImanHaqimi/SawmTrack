import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AppSnapshot, DayType, FastingRecord, FastingSchedule, Settings } from "../types/domain.ts";
import { LIMITS } from "../lib/limits.ts";
import { parseDateOnly, setDateLocale } from "../lib/dates.ts";
import { dateLocale } from "../i18n/index.ts";
import { applyTheme } from "../lib/theme.ts";
import { isBuiltInCategory } from "../services/categories.ts";
import { allowedOption, ENERGY_LEVELS, MOODS } from "../services/journalOptions.ts";
import { activeSchedule, applyNewSchedule, pauseActiveSchedule } from "../services/schedules.ts";
import { createDefaultSnapshot } from "../repositories/normalize.ts";
import { loadSnapshot, persistSnapshot } from "../repositories/db.ts";
import { AppDataContext, type AppData, type JournalDraft, type RecordDraft } from "./app-data.ts";

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-6 text-ink">
      <div className="text-center">
        <p className="font-display text-3xl">SawmTrack</p>
        <p className="mt-2 text-sm text-muted">Opening your fasting record…</p>
      </div>
    </div>
  );
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [persistError, setPersistError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const saved = useRef<AppSnapshot | null>(null);
  const snapshotRef = useRef<AppSnapshot | null>(null);
  const pendingLabel = useRef<string | null>(null);
  const [undoState, setUndoState] = useState<{ label: string; previous: AppSnapshot } | null>(null);
  snapshotRef.current = snapshot;

  useEffect(() => {
    let active = true;
    loadSnapshot()
      .then((loaded) => {
        if (!active) return;
        saved.current = loaded;
        setSnapshot(loaded);
      })
      .catch(() => {
        if (active) setLoadError("SawmTrack could not open the saved records on this device.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!snapshot || snapshot === saved.current) return;
    saved.current = snapshot;
    void persistSnapshot(snapshot)
      .then(() => setPersistError(null))
      .catch((error: unknown) => {
        setPersistError(error instanceof Error ? error.message : "Could not save data on this device.");
      });
  }, [snapshot]);

  const theme = snapshot?.settings.theme;
  const language = snapshot?.settings.language;
  if (language) setDateLocale(dateLocale(language));
  useEffect(() => {
    if (language) document.documentElement.lang = language === "ms" ? "ms" : "en";
  }, [language]);
  useEffect(() => {
    if (!theme) return;
    applyTheme(theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (theme === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  const update = useCallback((recipe: (current: AppSnapshot) => AppSnapshot) => {
    const current = snapshotRef.current;
    if (!current) return;
    const next = recipe(current);
    const label = pendingLabel.current;
    pendingLabel.current = null;
    if (next === current) return;
    snapshotRef.current = next;
    setSnapshot(next);
    if (label) setUndoState({ label, previous: current });
  }, []);

  const performUndo = useCallback(() => {
    setUndoState((state) => {
      if (state) {
        snapshotRef.current = state.previous;
        setSnapshot(state.previous);
      }
      return null;
    });
  }, []);

  const dismissUndo = useCallback(() => setUndoState(null), []);

  const setDisplayName = useCallback(
    (name: string) => {
      update((current) => ({
        ...current,
        profile: { displayName: name.trim().slice(0, LIMITS.name) },
      }));
    },
    [update],
  );

  const setSettings = useCallback(
    (partial: Partial<Settings>) => {
      update((current) => ({ ...current, settings: { ...current.settings, ...partial } }));
    },
    [update],
  );

  const createSchedule = useCallback(
    (startDate: string, startDayType: DayType): string | null => {
      if (!parseDateOnly(startDate)) return "Enter a valid start date.";
      const current = snapshotRef.current;
      if (!current) return "Records are still loading.";
      const active = activeSchedule(current.schedules);
      if (active && active.startDate === startDate && active.startDayType === startDayType) {
        return "That schedule is already in place.";
      }
      const next: FastingSchedule = {
        id: crypto.randomUUID(),
        startDate,
        startDayType,
        scheduleType: "alternating",
        isActive: true,
        endedOn: null,
        createdAt: new Date().toISOString(),
      };
      update((snap) => ({ ...snap, schedules: applyNewSchedule(snap.schedules, next) }));
      return null;
    },
    [update],
  );

  const pauseSchedule = useCallback(
    (pauseOn: string): string | null => {
      if (!parseDateOnly(pauseOn)) return "Enter a valid pause date.";
      if (!snapshotRef.current) return "Records are still loading.";
      if (!activeSchedule(snapshotRef.current.schedules)) return "There is no active schedule to pause.";
      update((snap) => ({ ...snap, schedules: pauseActiveSchedule(snap.schedules, pauseOn) }));
      return null;
    },
    [update],
  );

  const saveRecord = useCallback(
    (draft: RecordDraft): string | null => {
      if (!parseDateOnly(draft.date)) return "Enter a valid date.";
      const current = snapshotRef.current;
      if (!current) return "Records are still loading.";
      if (!current.categories.some((category) => category.id === draft.categoryId)) {
        return "Choose a fasting category.";
      }
      const notes = draft.notes.trim().slice(0, LIMITS.notes);
      pendingLabel.current = "Record saved";
      update((snap) => {
        if (!snap.categories.some((category) => category.id === draft.categoryId)) return snap;
        const now = new Date().toISOString();
        const duplicate = snap.records.find(
          (record) =>
            record.date === draft.date && record.categoryId === draft.categoryId && record.id !== draft.id,
        );
        const id = draft.id ?? duplicate?.id ?? crypto.randomUUID();
        const previous = snap.records.find((record) => record.id === id);
        const next: FastingRecord = {
          id,
          date: draft.date,
          categoryId: draft.categoryId,
          status: draft.status,
          notes,
          createdAt: previous?.createdAt ?? now,
          updatedAt: now,
        };
        return {
          ...snap,
          records: [
            ...snap.records.filter(
              (record) =>
                record.id !== id && !(record.date === draft.date && record.categoryId === draft.categoryId),
            ),
            next,
          ],
        };
      });
      return null;
    },
    [update],
  );

  const deleteRecord = useCallback(
    (id: string) => {
      pendingLabel.current = "Record deleted";
      update((snap) => ({ ...snap, records: snap.records.filter((record) => record.id !== id) }));
    },
    [update],
  );

  const saveJournal = useCallback(
    (draft: JournalDraft): string | null => {
      if (!parseDateOnly(draft.date)) return "Enter a valid date.";
      const content = draft.content.trim().slice(0, LIMITS.journal);
      if (!content) return "Write a reflection before saving.";
      pendingLabel.current = "Entry saved";
      update((snap) => {
        const now = new Date().toISOString();
        const id = draft.id ?? crypto.randomUUID();
        const previous = snap.journals.find((entry) => entry.id === id);
        const next = {
          id,
          date: draft.date,
          title: draft.title.trim().slice(0, LIMITS.title) || "Reflection",
          content,
          mood: allowedOption(draft.mood, MOODS),
          energy: allowedOption(draft.energy, ENERGY_LEVELS),
          createdAt: previous?.createdAt ?? now,
          updatedAt: now,
        };
        return {
          ...snap,
          journals: [...snap.journals.filter((entry) => entry.id !== id), next],
        };
      });
      return null;
    },
    [update],
  );

  const deleteJournal = useCallback(
    (id: string) => {
      pendingLabel.current = "Entry deleted";
      update((snap) => ({ ...snap, journals: snap.journals.filter((entry) => entry.id !== id) }));
    },
    [update],
  );

  const addCategory = useCallback(
    (rawName: string): string | null => {
      const name = rawName.trim().slice(0, LIMITS.category);
      if (name.length < 2) return "Use at least two characters.";
      const current = snapshotRef.current;
      if (!current) return "Records are still loading.";
      if (current.categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
        return "That category already exists.";
      }
      update((snap) => ({
        ...snap,
        categories: [...snap.categories, { id: crypto.randomUUID(), name, builtIn: false }],
      }));
      return null;
    },
    [update],
  );

  const deleteCategory = useCallback(
    (id: string): string | null => {
      if (isBuiltInCategory(id)) return "Built-in categories stay available.";
      const current = snapshotRef.current;
      if (!current) return "Records are still loading.";
      if (current.records.some((record) => record.categoryId === id)) {
        return "This category still has fasting records.";
      }
      update((snap) => ({ ...snap, categories: snap.categories.filter((category) => category.id !== id) }));
      return null;
    },
    [update],
  );

  const importSnapshot = useCallback((next: AppSnapshot) => {
    setSnapshot(next);
  }, []);

  const resetAll = useCallback(() => {
    setSnapshot(createDefaultSnapshot());
  }, []);

  const value = useMemo<AppData | null>(() => {
    if (!snapshot) return null;
    return {
      ...snapshot,
      persistError,
      undo: undoState ? { label: undoState.label } : null,
      performUndo,
      dismissUndo,
      setDisplayName,
      setSettings,
      createSchedule,
      pauseSchedule,
      saveRecord,
      deleteRecord,
      saveJournal,
      deleteJournal,
      addCategory,
      deleteCategory,
      importSnapshot,
      resetAll,
    };
  }, [
    snapshot,
    persistError,
    undoState,
    performUndo,
    dismissUndo,
    setDisplayName,
    setSettings,
    createSchedule,
    pauseSchedule,
    saveRecord,
    deleteRecord,
    saveJournal,
    deleteJournal,
    addCategory,
    deleteCategory,
    importSnapshot,
    resetAll,
  ]);

  if (loadError) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-6 text-center text-ink">
        <p>{loadError}</p>
      </div>
    );
  }

  if (!value) return <LoadingScreen />;

  return <AppDataContext value={value}>{children}</AppDataContext>;
}
