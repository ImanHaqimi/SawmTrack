import type { FastingRecord } from "../types/domain.ts";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  earned: boolean;
}

export interface AchievementInput {
  records: FastingRecord[];
  longestStreak: number;
}

const TOTALS = [
  { target: 1, title: "First fast", description: "Record your first completed fast." },
  { target: 10, title: "Ten fasts", description: "Complete 10 fasting days." },
  { target: 30, title: "Thirty fasts", description: "Complete 30 fasting days." },
  { target: 100, title: "One hundred fasts", description: "Complete 100 fasting days." },
  { target: 365, title: "A year of fasting", description: "Complete 365 fasting days." },
];

const STREAKS = [
  { target: 7, title: "7-fast streak", description: "Complete 7 planned Puasa Daud days in a row." },
  { target: 30, title: "30-fast streak", description: "Complete 30 planned Puasa Daud days in a row." },
  { target: 100, title: "100-fast streak", description: "Complete 100 planned Puasa Daud days in a row." },
];

const QADA = [{ target: 10, title: "Ten Qada days", description: "Make up 10 Qada days." }];

export function computeAchievements({ records, longestStreak }: AchievementInput): Achievement[] {
  const total = records.filter((record) => record.status === "completed").length;
  const qada = records.filter((record) => record.categoryId === "qada" && record.status === "completed").length;
  const make = (prefix: string, value: number, items: Array<{ target: number; title: string; description: string }>) =>
    items.map((item) => ({
      id: `${prefix}-${item.target}`,
      title: item.title,
      description: item.description,
      current: Math.min(value, item.target),
      target: item.target,
      earned: value >= item.target,
    }));
  return [...make("total", total, TOTALS), ...make("streak", longestStreak, STREAKS), ...make("qada", qada, QADA)];
}
