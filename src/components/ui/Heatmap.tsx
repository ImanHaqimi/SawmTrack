import { useMemo } from "react";
import type { FastingRecord, FastingSchedule } from "../../types/domain.ts";
import { addDays, daysBetween, formatLongDate } from "../../lib/dates.ts";
import { cx } from "../../lib/cx.ts";
import { useT } from "../../i18n/useT.ts";
import { dayTone, type DayTone } from "../../services/dayStatus.ts";
import { plannedDayType } from "../../services/schedules.ts";

export const HEAT_TONE: Record<DayTone, string> = {
  completed: "bg-[#1F7A56]",
  missed: "bg-[#C45B4D]",
  exempt: "bg-[#7C93B8]",
  other: "bg-[#C6A45A]",
  scheduled: "bg-[#A9D3BC] dark:bg-[#2E5A47]",
  rest: "bg-[#E4E8DE] dark:bg-[#24342D]",
  plain: "bg-[#EFEDE3] dark:bg-[#1B2A24]",
};

const TONE_LABEL: Record<DayTone, string> = {
  completed: "completed",
  missed: "missed",
  exempt: "exempt",
  other: "other fast",
  scheduled: "scheduled",
  rest: "rest day",
  plain: "no plan",
};

/** Mondays-first 7-row grid covering the last `weeks` weeks up to `today`. */
export function Heatmap({
  schedules,
  records,
  today,
  weeks = 26,
}: {
  schedules: FastingSchedule[];
  records: FastingRecord[];
  today: string;
  weeks?: number;
}) {
  const t = useT();
  const cells = useMemo(() => {
    const byDate = new Map<string, FastingRecord[]>();
    for (const record of records) {
      const list = byDate.get(record.date);
      if (list) list.push(record);
      else byDate.set(record.date, [record]);
    }
    const [y, m, d] = today.split("-").map(Number);
    const weekday = (new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)).getUTCDay() + 6) % 7;
    const monday = addDays(today, -weekday);
    const start = addDays(monday, -(weeks - 1) * 7);
    const total = weeks * 7;
    return Array.from({ length: total }, (_, index) => {
      const date = addDays(start, index);
      const future = (daysBetween(today, date) ?? 0) > 0;
      const tone = future ? null : dayTone(plannedDayType(schedules, date), byDate.get(date) ?? []);
      return { date, tone, future };
    });
  }, [schedules, records, today, weeks]);

  return (
    <div className="overflow-x-auto pb-1">
      <div
        className="grid w-max grid-flow-col grid-rows-7 gap-1"
        role="img"
        aria-label={t("Fasting activity for the last {weeks} weeks", { weeks })}
      >
        {cells.map((cell) =>
          cell.future || !cell.tone ? (
            <span key={cell.date} className="h-3.5 w-3.5 rounded-[4px]" />
          ) : (
            <span
              key={cell.date}
              title={`${formatLongDate(cell.date)}: ${t(TONE_LABEL[cell.tone])}`}
              className={cx("h-3.5 w-3.5 rounded-[4px]", HEAT_TONE[cell.tone], cell.date === today && "ring-2 ring-[#C6A45A]")}
            />
          ),
        )}
      </div>
    </div>
  );
}

export function HeatmapLegend() {
  const t = useT();
  const items: DayTone[] = ["completed", "missed", "exempt", "scheduled", "rest", "other"];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((tone) => (
        <li key={tone} className="flex items-center gap-1.5">
          <span className={cx("h-3 w-3 rounded-[4px]", HEAT_TONE[tone])} />
          {t(TONE_LABEL[tone].charAt(0).toUpperCase() + TONE_LABEL[tone].slice(1))}
        </li>
      ))}
    </ul>
  );
}
