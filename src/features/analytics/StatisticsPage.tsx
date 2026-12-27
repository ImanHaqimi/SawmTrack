import { useState } from "react";
import { PageHeader } from "../../components/common/PageHeader.tsx";
import { Disclaimer } from "../../components/common/Disclaimer.tsx";
import { Card, Stat } from "../../components/ui/Card.tsx";
import { controlClass } from "../../components/ui/Field.tsx";
import { useAppData } from "../../context/app-data.ts";
import { categoryName } from "../../services/categories.ts";
import { completedCount, monthlyCompletedTrend, periodStats } from "../../services/statistics.ts";
import { computeAchievements } from "../../services/achievements.ts";
import { fastingStreaks } from "../../services/streaks.ts";
import { MONTH_LABELS, monthBounds, todayISO, yearBounds } from "../../lib/dates.ts";
import { formatPercent } from "../../lib/format.ts";

export function StatisticsPage() {
  const data = useAppData();
  const today = todayISO();
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(0); // 0 = whole year

  const bounds = month === 0 ? yearBounds(year) : monthBounds(year, month);
  const stats = bounds ? periodStats(data.schedules, data.records, bounds.start, bounds.end, today) : null;
  const trend = monthlyCompletedTrend(data.records, { year: currentYear, month: currentMonth }, 12);
  const achievements = computeAchievements({
    records: data.records,
    longestStreak: fastingStreaks(data.schedules, data.records, today).longest,
  });
  const max = Math.max(1, ...trend.map((point) => point.completed));
  const years = Array.from({ length: 6 }, (_, index) => currentYear - index);
  const label = month === 0 ? String(year) : `${MONTH_LABELS[month - 1]} ${year}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Statistics"
        title="Your fasting in numbers"
        description="Calculated from the records you saved, compared with your planned Puasa Daud days."
      />
      <div className="grid gap-3 sm:max-w-md sm:grid-cols-2">
        <select aria-label="Year" className={controlClass} value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {years.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select aria-label="Month" className={controlClass} value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          <option value={0}>Whole year</option>
          {MONTH_LABELS.map((name, index) => (
            <option key={name} value={index + 1}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <p className="text-xs tracking-[0.16em] text-accent uppercase">{label}</p>
        <div className="mt-4 grid grid-cols-2 gap-6 lg:grid-cols-4">
          <Stat label="Completed" value={String(stats?.completedOnPlan ?? 0)} detail="On planned days" />
          <Stat label="Missed" value={String(stats?.missed ?? 0)} />
          <Stat label="Scheduled" value={String(stats?.scheduled ?? 0)} detail={`${stats?.scheduledToDate ?? 0} up to today`} />
          <Stat label="Completion" value={formatPercent(stats?.completionRate ?? null)} detail="Completed ÷ planned so far" />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-2xl text-ink">By category</h2>
          {stats && stats.byCategory.length > 0 ? (
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-muted">
                <tr>
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 text-right font-medium">Completed</th>
                  <th className="pb-2 text-right font-medium">Missed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-ink">
                {stats.byCategory.map((row) => (
                  <tr key={row.categoryId}>
                    <td className="py-2">{categoryName(data.categories, row.categoryId)}</td>
                    <td className="py-2 text-right">{row.completed}</td>
                    <td className="py-2 text-right">{row.missed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-3 text-sm text-muted">No records in this period.</p>
          )}
          <p className="mt-4 text-sm text-muted">
            All-time completed days: <span className="text-ink">{completedCount(data.records)}</span>
          </p>
        </Card>

        <Card>
          <h2 className="font-display text-2xl text-ink">Last 12 months</h2>
          <p className="mt-1 text-sm text-muted">Completed days, all categories.</p>
          <ul className="mt-4 flex h-44 items-end gap-1.5" aria-label="Completed fasting days per month">
            {trend.map((point) => (
              <li key={point.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-muted">{point.completed}</span>
                <span
                  className="w-full rounded-t-md bg-primary"
                  style={{ height: `${Math.max(2, (point.completed / max) * 100)}%`, opacity: point.completed ? 1 : 0.25 }}
                />
                <span className="text-[9px] text-muted">{point.label.split(" ")[0]}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card>
        <h2 className="font-display text-2xl text-ink">Achievements</h2>
        <p className="mt-1 text-sm text-muted">
          {achievements.filter((item) => item.earned).length} of {achievements.length} earned
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((item) => (
            <li
              key={item.id}
              className={`rounded-2xl border border-line p-4 ${item.earned ? "bg-muted-surface" : "opacity-70"}`}
            >
              <p className="text-sm font-medium text-ink">
                {item.earned ? "★ " : ""}
                {item.title}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">{item.description}</p>
              <p className="mt-2 text-xs text-muted">
                {item.current}/{item.target}
              </p>
            </li>
          ))}
        </ul>
      </Card>
      <Disclaimer />
    </div>
  );
}
