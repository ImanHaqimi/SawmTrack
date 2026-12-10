import { useState } from "react";
import { Link } from "react-router-dom";
import { Disclaimer } from "../../components/common/Disclaimer.tsx";
import { Button, buttonClass } from "../../components/ui/Button.tsx";
import { Card, Stat } from "../../components/ui/Card.tsx";
import { useAppData } from "../../context/app-data.ts";
import type { RecordDraft } from "../../context/app-data.ts";
import { RecordDialog } from "../fasting/RecordDialog.tsx";
import { categoryName } from "../../services/categories.ts";
import { completedCount, periodStats } from "../../services/statistics.ts";
import { activeSchedule, plannedDayType, upcomingFastingDates } from "../../services/schedules.ts";
import { formatLongDate, formatMediumDate, monthBounds, todayISO, yearBounds } from "../../lib/dates.ts";
import { formatPercent } from "../../lib/format.ts";

export function DashboardPage() {
  const data = useAppData();
  const today = todayISO();
  const now = new Date();
  const month = monthBounds(now.getFullYear(), now.getMonth() + 1);
  const year = yearBounds(now.getFullYear());
  const plan = plannedDayType(data.schedules, today);
  const monthStats = month && periodStats(data.schedules, data.records, month.start, month.end, today);
  const yearStats = year && periodStats(data.schedules, data.records, year.start, year.end, today);
  const upcoming = upcomingFastingDates(data.schedules, today, 3).filter((date) => date !== today);
  const todayRecords = data.records.filter((record) => record.date === today);
  const daudRecord = todayRecords.find((record) => record.categoryId === "puasa_daud");
  const [draft, setDraft] = useState<RecordDraft | null>(null);

  const recent = [...data.records]
    .sort((left, right) => right.date.localeCompare(left.date) || right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 6);

  const openToday = () => {
    setDraft({
      id: daudRecord?.id,
      date: today,
      categoryId: daudRecord?.categoryId ?? "puasa_daud",
      status: daudRecord?.status ?? "completed",
      notes: daudRecord?.notes ?? "",
    });
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium tracking-[0.16em] text-accent uppercase">Today</p>
        <h1 className="font-display text-4xl text-ink sm:text-5xl">{formatLongDate(today)}</h1>
        {data.profile.displayName ? (
          <p className="mt-2 text-sm text-muted">Recorded for {data.profile.displayName}</p>
        ) : null}
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <article className="rounded-3xl bg-[#174C3C] p-6 text-[#F7F4EB] sm:p-8 lg:col-span-2">
          <p className="text-xs tracking-[0.16em] text-[#DDE8DC] uppercase">Puasa Daud</p>
          <h2 className="mt-3 font-display text-4xl">
            {plan === "fasting" ? "Fasting" : plan === "rest" ? "Rest" : "No schedule"}
          </h2>
          <span className="mt-4 block h-px w-10 bg-[#C6A45A]" />
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#E7F0E8]">
            {plan === null
              ? "Choose a starting date to generate the alternating pattern."
              : daudRecord?.status === "completed"
                ? "Marked completed. The following days stay on the same pattern."
                : daudRecord?.status === "missed"
                  ? "Marked missed. Later fasting days do not move."
                  : plan === "fasting"
                    ? "This day is on your plan. It stays unfinished until you record it."
                    : "Nothing is planned for Puasa Daud today."}
          </p>
          {upcoming[0] ? (
            <p className="mt-4 text-sm text-[#F7F4EB]">
              Next fasting day: <span className="text-[#E0C37A]">{formatMediumDate(upcoming[0])}</span>
              {upcoming[1] ? <span className="text-[#DDE8DC]"> · then {formatMediumDate(upcoming[1])}</span> : null}
            </p>
          ) : plan === "fasting" && upcoming.length === 0 ? null : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="inverse" onClick={openToday}>
              Record fasting
            </Button>
            {activeSchedule(data.schedules) ? (
              <Link to="/calendar" className="rounded-full px-4 py-2.5 text-sm text-[#F7F4EB] underline-offset-4 hover:underline">
                Open calendar
              </Link>
            ) : (
              <Link to="/settings#schedule" className="rounded-full px-4 py-2.5 text-sm text-[#F7F4EB] underline-offset-4 hover:underline">
                Set up Puasa Daud
              </Link>
            )}
          </div>
        </article>

        <Card className="flex flex-col justify-between gap-6">
          <Stat label="Completed" value={String(completedCount(data.records))} detail="All fasting categories" />
          <Stat
            label="This month"
            value={monthStats ? formatPercent(monthStats.completionRate) : "—"}
            detail={
              monthStats
                ? `${monthStats.completedOnPlan} completed · ${monthStats.missed} missed · ${monthStats.scheduled} scheduled`
                : undefined
            }
          />
          <Stat
            label="This year"
            value={yearStats ? String(yearStats.completedOnPlan) : "—"}
            detail={yearStats ? `${formatPercent(yearStats.completionRate)} of planned days so far` : undefined}
          />
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-ink">Recent activity</h2>
          <Link to="/records" className={buttonClass("ghost", "px-3 py-2")}>
            All records
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">No fasting records yet. A planned day is saved only when you record it.</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((record) => (
              <li key={record.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                <div>
                  <Link to={`/calendar?date=${record.date}`} className="text-sm font-medium text-ink hover:underline">
                    {formatMediumDate(record.date)}
                  </Link>
                  <p className="text-sm text-muted">
                    {categoryName(data.categories, record.categoryId)} · {record.status === "completed" ? "Completed" : "Missed"}
                  </p>
                </div>
                {record.notes ? <p className="max-w-sm text-sm text-muted">{record.notes}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Disclaimer />
      <RecordDialog
        draft={draft}
        categories={data.categories}
        onClose={() => setDraft(null)}
        onSubmit={data.saveRecord}
        onDelete={data.deleteRecord}
      />
    </div>
  );
}
