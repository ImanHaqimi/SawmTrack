import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "../../components/common/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { useAppData } from "../../context/app-data.ts";
import { useT } from "../../i18n/useT.ts";
import type { RecordDraft } from "../../context/app-data.ts";
import { RecordDialog } from "../fasting/RecordDialog.tsx";
import { categoryName } from "../../services/categories.ts";
import { dayTone, hasOtherFast } from "../../services/dayStatus.ts";
import { plannedDayType } from "../../services/schedules.ts";
import { formatHijri } from "../../services/hijri.ts";
import { specialDaysFor } from "../../services/sunnah.ts";
import type { DayTone } from "../../services/dayStatus.ts";
import {
  MONTH_LABELS,
  WEEKDAY_LABELS,
  formatLongDate,
  monthGrid,
  parseDateOnly,
  shiftMonth,
  todayISO,
} from "../../lib/dates.ts";
import { cx } from "../../lib/cx.ts";
import { STATUS_LABEL } from "../../lib/status.ts";

const TONE_CLASS: Record<DayTone, string> = {
  completed: "bg-[#E5F4EA] text-[#145C38] dark:bg-[#1A3A2C] dark:text-[#B7E2C8]",
  missed: "bg-[#F8E8E4] text-[#8C2F2F] dark:bg-[#3A2222] dark:text-[#F0C2C2]",
  exempt: "bg-[#E8EDF4] text-[#33496B] dark:bg-[#222C3A] dark:text-[#BCCBE4]",
  other: "bg-[#F8F1DE] text-[#6E5816] dark:bg-[#3A3220] dark:text-[#E7D7A8]",
  scheduled: "bg-[#E7F2E4] text-[#174C3C] dark:bg-[#24382E] dark:text-[#D5E6D8]",
  rest: "bg-[#F1EFE8] text-[#5C6B63] dark:bg-[#1C2622] dark:text-[#A8B5AE]",
  plain: "bg-surface text-ink",
};

const LEGEND: Array<{ tone: DayTone; label: string }> = [
  { tone: "completed", label: "Completed fasting" },
  { tone: "missed", label: "Missed planned fasting" },
  { tone: "exempt", label: "Exempt" },
  { tone: "scheduled", label: "Scheduled fasting" },
  { tone: "rest", label: "Rest day" },
  { tone: "other", label: "Other fasting category" },
];

export function CalendarPage() {
  const data = useAppData();
  const t = useT();
  const today = todayISO();
  const initial = parseDateOnly(new URLSearchParams(window.location.search).get("date") ?? "") ?? parseDateOnly(today);
  const [cursor, setCursor] = useState({ year: initial?.year ?? 2026, month: initial?.month ?? 1 });
  const [selected, setSelected] = useState(initial ? `${initial.year}-${String(initial.month).padStart(2, "0")}-${String(initial.day).padStart(2, "0")}` : today);
  const [draft, setDraft] = useState<RecordDraft | null>(null);
  const cells = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor.year, cursor.month]);
  const selectedRecords = data.records.filter((record) => record.date === selected);
  const plan = plannedDayType(data.schedules, selected);
  const journals = data.journals.filter((entry) => entry.date === selected);

  const openDraft = (recordId?: string) => {
    const existing = selectedRecords.find((record) => record.id === recordId);
    if (existing) {
      setDraft({ id: existing.id, date: selected, categoryId: existing.categoryId, status: existing.status, notes: existing.notes });
      return;
    }
    // New record: prefer the first category with no record on this day, so a second fast can be added.
    const used = new Set(selectedRecords.map((record) => record.categoryId));
    const free = data.categories.find((category) => !used.has(category.id));
    setDraft({
      date: selected,
      categoryId: used.has("puasa_daud") ? (free?.id ?? "puasa_daud") : "puasa_daud",
      status: "completed",
      notes: "",
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Calendar")}
        title={t("{month} {year}", { month: t(MONTH_LABELS[cursor.month - 1] ?? ""), year: cursor.year })}
        description={t("Green is a completed fast, red is a missed planned fast, and light green is still only a plan.")}
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="px-3" aria-label={t("Previous month")} onClick={() => setCursor(shiftMonth(cursor.year, cursor.month, -1))}>
              <ChevronLeft size={18} />
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                const parsed = parseDateOnly(today);
                if (!parsed) return;
                setCursor({ year: parsed.year, month: parsed.month });
                setSelected(today);
              }}
            >
              {t("Today")}
            </Button>
            <Button variant="secondary" className="px-3" aria-label={t("Next month")} onClick={() => setCursor(shiftMonth(cursor.year, cursor.month, 1))}>
              <ChevronRight size={18} />
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="p-3 sm:p-5">
          <ul className="mb-4 flex flex-wrap gap-3">
            {LEGEND.map((item) => (
              <li key={item.tone} className="flex items-center gap-2 text-xs text-muted">
                <span className={cx("h-3 w-3 rounded-full", TONE_CLASS[item.tone])} />
                {t(item.label)}
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] tracking-wide text-muted uppercase">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="py-2">{t(label)}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, index) => {
              if (!cell.date) return <div key={`empty-${index}`} className="min-h-12" />;
              const dayRecords = data.records.filter((record) => record.date === cell.date);
              const tone = dayTone(plannedDayType(data.schedules, cell.date), dayRecords);
              const day = Number(cell.date.slice(-2));
              const isSelected = cell.date === selected;
              const isToday = cell.date === today;
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setSelected(cell.date!)}
                  aria-pressed={isSelected}
                  aria-label={formatLongDate(cell.date)}
                  className={cx(
                    "relative min-h-12 rounded-2xl text-sm font-medium sm:min-h-16",
                    TONE_CLASS[tone],
                    isSelected && "ring-2 ring-[#174C3C] ring-offset-2 ring-offset-canvas",
                    isToday && !isSelected && "ring-2 ring-[#C6A45A]",
                  )}
                >
                  {day}
                  {hasOtherFast(dayRecords) && tone !== "other" ? (
                    <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#C6A45A]" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </Card>

        <Card>
          <p className="text-xs tracking-[0.16em] text-accent uppercase">{t("Selected day")}</p>
          <h2 className="mt-2 font-display text-2xl text-ink">{formatLongDate(selected)}</h2>
          {data.settings.calendarDisplay === "hijri" ? (
            <p className="mt-1 text-sm text-accent">{formatHijri(selected, data.settings.hijriOffset)}</p>
          ) : null}
          {specialDaysFor(selected, data.settings.hijriOffset).length > 0 ? (
            <p className="mt-2 text-sm text-accent">
              {specialDaysFor(selected, data.settings.hijriOffset).map((item) => t(item.label)).join(" · ")}
            </p>
          ) : null}
          <p className="mt-3 text-sm text-ink">
            {t("Plan: {plan}", { plan: t(plan === "fasting" ? "Fasting" : plan === "rest" ? "Rest" : "No Puasa Daud schedule") })}
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            {plan === "fasting"
              ? t("Missing this day does not move the days that follow.")
              : t("You can still record another fasting category.")}
          </p>
          <ul className="mt-4 space-y-3">
            {selectedRecords.length === 0 ? <li className="text-sm text-muted">{t("No record for this date.")}</li> : null}
            {selectedRecords.map((record) => (
              <li key={record.id}>
                <button type="button" className="w-full rounded-2xl bg-muted-surface px-3 py-3 text-left" onClick={() => openDraft(record.id)}>
                  <span className="block text-sm font-medium text-ink">{t(categoryName(data.categories, record.categoryId))}</span>
                  <span className="text-sm text-muted">{t(STATUS_LABEL[record.status])}</span>
                  {record.notes ? <span className="mt-1 block text-sm text-muted">{record.notes}</span> : null}
                </button>
              </li>
            ))}
          </ul>
          {journals.length > 0 ? (
            <p className="mt-4 text-sm text-muted">
              {t("Journal: {titles}", { titles: journals.map((entry) => entry.title).join(", ") })}
            </p>
          ) : null}
          <Button className="mt-5 w-full" onClick={() => openDraft()}>
            {t("Add record")}
          </Button>
        </Card>
      </div>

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
