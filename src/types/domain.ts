export type DayType = "fasting" | "rest";

export type ScheduleType = "alternating";

export type RecordStatus = "completed" | "missed" | "exempt";

export type ThemePreference = "light" | "dark" | "system";

export type LanguagePreference = "en" | "ms";

export type CalendarDisplay = "gregorian" | "hijri";

export interface FastingSchedule {
  id: string;
  startDate: string;
  startDayType: DayType;
  scheduleType: ScheduleType;
  isActive: boolean;
  endedOn: string | null;
  createdAt: string;
}

export interface FastingCategory {
  id: string;
  name: string;
  builtIn: boolean;
}

export interface FastingRecord {
  id: string;
  date: string;
  categoryId: string;
  status: RecordStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  content: string;
  mood: string;
  energy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  displayName: string;
}

export interface Settings {
  theme: ThemePreference;
  language: LanguagePreference;
  calendarDisplay: CalendarDisplay;
  /** Days added to the computed Hijri date (-2..2) to match local moon sighting. */
  hijriOffset: number;
  /** Missed Ramadan days the user says they still owe (user-entered). */
  qadaOwed: number;
  /** Personal goal: completed fasting days per month (0 = no goal). */
  monthlyGoal: number;
}

export interface AppSnapshot {
  profile: Profile;
  settings: Settings;
  schedules: FastingSchedule[];
  records: FastingRecord[];
  categories: FastingCategory[];
  journals: JournalEntry[];
}
