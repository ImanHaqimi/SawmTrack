import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CheckCircle2, Flame, Trophy, XCircle } from "lucide-react";
import { Disclaimer } from "../../components/common/Disclaimer.tsx";
import { Button, buttonClass } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { Heatmap, HeatmapLegend, HEAT_TONE } from "../../components/ui/Heatmap.tsx";
import { ProgressRing } from "../../components/ui/ProgressRing.tsx";
import { useAppData } from "../../context/app-data.ts";
import type { RecordDraft } from "../../context/app-data.ts";
import { RecordDialog } from "../fasting/RecordDialog.tsx";
import { categoryName } from "../../services/categories.ts";
import { dayTone } from "../../services/dayStatus.ts";
import { completedCount, periodStats } from "../../services/statistics.ts";
import { fastingStreaks } from "../../services/streaks.ts";
import { formatHijri } from "../../services/hijri.ts";
import { qadaProgress } from "../../services/qada.ts";
import { monthlyGoalProgress } from "../../services/goals.ts";
import { specialDaysFor, upcomingSpecialDays } from "../../services/sunnah.ts";
import { activeSchedule, plannedDayType, upcomingFastingDates } from "../../services/schedules.ts";
import { addDays, formatLongDate, formatMediumDate, monthBounds, todayISO, yearBounds } from "../../lib/dates.ts";
import { formatPercent } from "../../lib/format.ts";
import { cx } from "../../lib/cx.ts";
import { useT } from "../../i18n/useT.ts";
import { STATUS_BADGE, STATUS_LABEL } from "../../lib/status.ts";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function DashboardPage() {
  const t = useT();
  const data = useAppData();
  const [today] = useState(() => todayISO());
  const [hour] = useState(() => new Date().getHours());
  const year = Number(today.slice(0, 4));
  const monthNumber = Number(today.slice(5, 7));
  const month = monthBounds(year, monthNumber);
  const yearRange = yearBounds(year);
  const plan = plannedDayType(data.schedules, today);
  const monthStats = month && periodStats(data.schedules, data.records, month.start, month.end, today);
  const yearStats = yearRange && periodStats(data.schedules, data.records, yearRange.start, yearRange.end, today);
  const streaks = fastingStreaks(data.schedules, data.records, today);
  const upcoming = upcomingFastingDates(data.schedules, today, 4).filter((date) => date !== today).slice(0, 3);
  const daudRecord = data.records.find((record) => record.date === today && record.categoryId === "puasa_daud");
  const [draft, setDraft] = useState<RecordDraft | null>(null);
  const hasSchedule = activeSchedule(data.schedules) !== null;
  const offset = data.settings.hijriOffset;
  const todaySpecial = specialDaysFor(today, offset);
  const specialAhead = upcomingSpecialDays(addDays(today, 1), 4, offset);
  const qada = qadaProgress(data.settings.qadaOwed, data.records);
  const goal = monthlyGoalProgress(data.settings.monthlyGoal, data.records, year, monthNumber, today);

  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -weekday);
  const week = WEEKDAYS.map((label, index) => {
    const date = addDays(monday, index);
    const dayRecords = data.records.filter((record) => record.date === date);
    return { label, date, tone: dayTone(plannedDayType(data.schedules, date), dayRecords) };
  });

  const recent = [...data.records]
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  const openToday = (status: "completed" | "missed" = "completed") =>
    setDraft({
      id: daudRecord?.id,
      date: today,
      categoryId: "puasa_daud",
      status: daudRecord?.status ?? status,
      notes: daudRecord?.notes ?? "",
    });

  const heading = plan === "fasting" ? "Fasting day" : plan === "rest" ? "Rest day" : "No schedule yet";
  const sub = !hasSchedule
    ? "Set your Puasa Daud start date to generate the alternating pattern."
    : daudRecord?.status === "completed"
      ? "Marked completed. May it be accepted."
      : daudRecord?.status === "missed"
        ? "Marked missed. Later fasting days stay on the same pattern."
        : plan === "fasting"
          ? "Planned for today. It stays unrecorded until you save it."
          : "Nothing planned for Puasa Daud today.";

  return (
    <div className="space-y-5">
      <header className="px-1">
        <p className="text-sm text-muted">
          {t(greeting(hour))}
          {data.profile.displayName ? `, ${data.profile.displayName}` : ""}
        </p>
        <h1 className="font-display text-3xl text-ink sm:text-4xl">{formatLongDate(today)}</h1>
        {data.settings.calendarDisplay === "hijri" ? (
          <p className="mt-1 text-sm text-accent">{formatHijri(today, data.settings.hijriOffset)}</p>
        ) : null}
      </header>

      <section
        aria-label={t("Today")}
        className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#174C3C] via-[#1A5744] to-[#0E3328] p-6 text-[#F7F4EB] shadow-lg sm:p-8"
      >
        <svg aria-hidden="true" viewBox="0 0 200 200" className="pointer-events-none absolute -top-10 -right-10 h-64 w-64 text-white opacity-[0.06]">
          <path d="M120 20a80 80 0 1 0 0 160 66 66 0 1 1 0-160z" fill="currentColor" />
        </svg>
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-md">
            <p className="text-xs tracking-[0.18em] text-[#DDE8DC] uppercase">{t("Puasa Daud today")}</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl">{t(heading)}</h2>
            <span className="mt-4 block h-px w-10 bg-[#C6A45A]" />
            <p className="mt-4 text-sm leading-6 text-[#E7F0E8]">{t(sub)}</p>
            {upcoming[0] ? (
              <p className="mt-3 text-sm">
                {t("Next fasting:")} <span className="text-[#E0C37A]">{formatMediumDate(upcoming[0])}</span>
                {upcoming[1] ? <span className="text-[#DDE8DC]"> · {formatMediumDate(upcoming[1])}</span> : null}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col items-center gap-2 text-[#F7F4EB]">
            <ProgressRing value={monthStats?.completionRate ?? null} size={120} stroke={10} label={t("Completion this month")} />
            <p className="text-xs text-[#DDE8DC]">{t("This month")}</p>
          </div>
        </div>
        <div className="relative mt-6 flex flex-wrap items-center gap-3">
          {hasSchedule ? (
            daudRecord ? (
              <Button variant="inverse" onClick={() => openToday()}>
                {t("Edit today's record")}
              </Button>
            ) : (
              <>
                <Button variant="inverse" onClick={() => openToday("completed")}>
                  <CheckCircle2 size={16} aria-hidden="true" /> {t("Record fasting")}
                </Button>
                {plan === "fasting" ? (
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2.5 text-sm hover:bg-white/10"
                    onClick={() => openToday("missed")}
                  >
                    <XCircle size={16} aria-hidden="true" /> {t("Mark missed")}
                  </button>
                ) : null}
              </>
            )
          ) : (
            <Link to="/settings#schedule" className={buttonClass("inverse")}>
              {t("Set up Puasa Daud")}
            </Link>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={<Flame size={18} />} label={t("Current streak")} value={String(streaks.current)} unit={t("fasts")} />
        <Tile icon={<Trophy size={18} />} label={t("Longest streak")} value={String(streaks.longest)} unit={t("fasts")} />
        <Tile icon={<CheckCircle2 size={18} />} label={t("Total completed")} value={String(completedCount(data.records))} unit={t("days")} />
        <Tile
          icon={<CalendarDays size={18} />}
          label={t("This year")}
          value={yearStats ? formatPercent(yearStats.completionRate) : "—"}
          unit={yearStats ? t("{done}/{total} planned", { done: yearStats.completedOnPlan, total: yearStats.scheduledToDate }) : ""}
        />
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-ink">{t("This week")}</h2>
          <Link to="/calendar" className={buttonClass("ghost", "px-3 py-2")}>
            {t("Calendar")}
          </Link>
        </div>
        <ul className="grid grid-cols-7 gap-2 text-center">
          {week.map((day) => (
            <li key={day.date}>
              <Link
                to={`/calendar?date=${day.date}`}
                aria-label={formatLongDate(day.date)}
                className={cx("flex flex-col items-center gap-2 rounded-2xl py-2.5 hover:bg-muted-surface", day.date === today && "bg-muted-surface")}
              >
                <span className="text-[11px] text-muted">{t(day.label)}</span>
                <span className={cx("h-8 w-8 rounded-full", HEAT_TONE[day.tone])} />
                <span className={cx("text-xs", day.date === today ? "font-semibold text-ink" : "text-muted")}>{Number(day.date.slice(-2))}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="font-display text-2xl text-ink">{t("Last 26 weeks")}</h2>
        <p className="mt-1 mb-4 text-sm text-muted">{t("Each square is a day. Hover for details.")}</p>
        <Heatmap schedules={data.schedules} records={data.records} today={today} />
        <HeatmapLegend />
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-2xl text-ink">{t("Sunnah and special days")}</h2>
          {todaySpecial.length > 0 ? (
            <p className="mt-2 text-sm text-ink">
              {t("Today:")} <span className="text-accent">{todaySpecial.map((item) => t(item.label)).join(" · ")}</span>
            </p>
          ) : null}
          <ul className="mt-3 divide-y divide-line">
            {specialAhead.map((entry) => (
              <li key={entry.date} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm">
                <Link to={`/calendar?date=${entry.date}`} className="text-ink hover:underline">
                  {entry.days.map((item) => t(item.label)).join(" · ")}
                </Link>
                <span className="text-muted">
                  {formatMediumDate(entry.date)}
                  {data.settings.calendarDisplay === "hijri" ? ` · ${formatHijri(entry.date, offset)}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-5 text-muted">
            {t("Hijri dates are calculated (Umm al-Qura). Check your local sighting and adjust the offset in Settings.")}
          </p>
        </Card>

        <Card>
          <h2 className="font-display text-2xl text-ink">{t("Qada tracker")}</h2>
          {qada.owed === 0 ? (
            <p className="mt-2 text-sm text-muted">
              {t("Set how many missed Ramadan days you still owe in")}{" "}
              <Link to="/settings#qada" className="underline">
                {t("Settings")}
              </Link>
              {t(". Completed Qada records reduce the count.")}
            </p>
          ) : (
            <>
              <p className="mt-3 font-display text-5xl text-ink">{qada.remaining}</p>
              <p className="text-sm text-muted">
                {t("days remaining · {completed} of {owed} made up", { completed: qada.completed, owed: qada.owed })}
              </p>
              <div
                className="mt-4 h-2 overflow-hidden rounded-full bg-muted-surface"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={qada.owed}
                aria-valuenow={Math.min(qada.completed, qada.owed)}
                aria-label={t("Qada progress")}
              >
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (qada.completed / qada.owed) * 100)}%` }} />
              </div>
            </>
          )}
          <Button
            variant="secondary"
            className="mt-4"
            onClick={() => setDraft({ date: today, categoryId: "qada", status: "completed", notes: "" })}
          >
            {t("Record a Qada day")}
          </Button>
        </Card>
      </div>

      {goal ? (
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl text-ink">{t("Monthly goal")}</h2>
            <span className="text-sm text-muted">
              {t("{done} of {goal} fasts", { done: goal.completed, goal: goal.goal })}
            </span>
          </div>
          <div
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted-surface"
            role="progressbar"
            aria-label={t("Monthly goal progress")}
            aria-valuemin={0}
            aria-valuemax={goal.goal}
            aria-valuenow={Math.min(goal.completed, goal.goal)}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (goal.completed / goal.goal) * 100)}%` }} />
          </div>
          <p className="mt-3 text-sm text-muted">
            {goal.completed >= goal.goal
              ? t("Goal reached this month. Alhamdulillah.")
              : !goal.reachable
                ? t("This month's goal can no longer be reached. Keep going and aim for next month.")
                : goal.behind
                  ? t("A little behind pace: about {count} would be on track by today.", { count: Math.ceil(goal.expectedByNow) })
                  : t("On track. {left} to go in {days} days.", { left: goal.goal - goal.completed, days: goal.daysLeft })}
          </p>
        </Card>
      ) : null}

      <Link
        to="/ramadan"
        className="flex items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-5 hover:bg-muted-surface"
      >
        <span>
          <span className="block font-display text-2xl text-ink">{t("Ramadan tracker")}</span>
          <span className="text-sm text-muted">{t("Log each day of Ramadan as fasted, missed or exempt.")}</span>
        </span>
        <span aria-hidden="true" className="text-accent">→</span>
      </Link>

      <Card>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-ink">{t("Recent activity")}</h2>
          <Link to="/records" className={buttonClass("ghost", "px-3 py-2")}>
            {t("All records")}
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">{t("No fasting records yet. A planned day is saved only when you record it.")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((record) => (
              <li key={record.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <Link to={`/calendar?date=${record.date}`} className="text-sm font-medium text-ink hover:underline">
                    {formatMediumDate(record.date)}
                  </Link>
                  <p className="text-sm text-muted">{categoryName(data.categories, record.categoryId)}</p>
                </div>
                <span className={cx("rounded-full px-3 py-1 text-xs font-medium", STATUS_BADGE[record.status])}>
                  {t(STATUS_LABEL[record.status])}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Disclaimer className="px-1" />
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

function Tile({ icon, label, value, unit }: { icon: React.ReactNode; label: string; value: string; unit: string }) {
  return (
    <div className="rounded-3xl border border-line bg-surface p-4">
      <div className="flex items-center gap-2 text-accent">
        {icon}
        <span className="text-xs tracking-wide text-muted">{label}</span>
      </div>
      <p className="mt-3 font-display text-4xl text-ink">{value}</p>
      <p className="text-xs text-muted">{unit}</p>
    </div>
  );
}
