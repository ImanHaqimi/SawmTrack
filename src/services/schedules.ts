import type { DayType, FastingSchedule } from "../types/domain.ts";
import { addDays, daysBetween, parseDateOnly } from "../lib/dates.ts";
import { getPuasaDaudDay } from "./puasaDaud.ts";

export function scheduleCovers(schedule: FastingSchedule, date: string): boolean {
  const fromStart = daysBetween(schedule.startDate, date);
  if (fromStart === null || fromStart < 0) return false;
  if (schedule.endedOn === null) return true;
  const untilEnd = daysBetween(date, schedule.endedOn);
  return untilEnd !== null && untilEnd >= 0;
}

export function scheduleWasUsed(schedule: FastingSchedule): boolean {
  if (schedule.endedOn === null) return true;
  const span = daysBetween(schedule.startDate, schedule.endedOn);
  return span !== null && span >= 0;
}

export function scheduleForDate(schedules: FastingSchedule[], date: string): FastingSchedule | null {
  const matches = schedules.filter((schedule) => scheduleCovers(schedule, date));
  if (matches.length === 0) return null;
  return (
    [...matches].sort((left, right) => {
      const byStart = daysBetween(right.startDate, left.startDate) ?? 0;
      if (byStart !== 0) return byStart;
      return left.createdAt.localeCompare(right.createdAt);
    }).at(-1) ?? null
  );
}

export function plannedDayType(schedules: FastingSchedule[], date: string): DayType | null {
  const schedule = scheduleForDate(schedules, date);
  if (!schedule) return null;
  return getPuasaDaudDay(schedule.startDate, schedule.startDayType, date);
}

export function endScheduleBefore(schedule: FastingSchedule, nextStart: string): FastingSchedule {
  return {
    ...schedule,
    isActive: false,
    endedOn: addDays(nextStart, -1),
  };
}

export function applyNewSchedule(existing: FastingSchedule[], next: FastingSchedule): FastingSchedule[] {
  const closed = existing.map((schedule) => {
    const startsOnOrAfter = (daysBetween(next.startDate, schedule.startDate) ?? -1) >= 0;
    const coversStart = scheduleCovers(schedule, next.startDate);
    if (!coversStart && !startsOnOrAfter) return { ...schedule, isActive: false };
    return endScheduleBefore(schedule, next.startDate);
  });
  return [
    ...closed,
    {
      ...next,
      scheduleType: "alternating",
      isActive: true,
      endedOn: null,
    },
  ];
}

export function pauseActiveSchedule(schedules: FastingSchedule[], pauseOn: string): FastingSchedule[] {
  return schedules.map((schedule) => {
    if (!schedule.isActive) return schedule;
    return endScheduleBefore(schedule, pauseOn);
  });
}

export function repairSchedules(schedules: FastingSchedule[]): FastingSchedule[] {
  const sorted = [...schedules].sort((left, right) => {
    const byStart = daysBetween(right.startDate, left.startDate) ?? 0;
    if (byStart !== 0) return byStart;
    return left.createdAt.localeCompare(right.createdAt);
  });
  const open = sorted.filter((schedule) => schedule.endedOn === null);
  if (open.length === 0) return sorted.map((schedule) => ({ ...schedule, isActive: false }));
  const keeper = open[open.length - 1];
  if (!keeper) return sorted;
  return sorted.map((schedule) => {
    if (schedule.id === keeper.id) return { ...schedule, isActive: true, endedOn: null };
    if (schedule.endedOn === null) return endScheduleBefore(schedule, keeper.startDate);
    return { ...schedule, isActive: false };
  });
}

export function activeSchedule(schedules: FastingSchedule[]): FastingSchedule | null {
  return schedules.find((schedule) => schedule.isActive && schedule.endedOn === null) ?? null;
}

export function upcomingFastingDates(schedules: FastingSchedule[], from: string, count: number): string[] {
  if (!parseDateOnly(from) || count <= 0) return [];
  const dates: string[] = [];
  for (let index = 0; index < 400 && dates.length < count; index += 1) {
    const date = addDays(from, index);
    if (plannedDayType(schedules, date) === "fasting") dates.push(date);
  }
  return dates;
}
