import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "../../components/common/PageHeader.tsx";
import { Disclaimer } from "../../components/common/Disclaimer.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card, Stat } from "../../components/ui/Card.tsx";
import { useAppData } from "../../context/app-data.ts";
import { useT } from "../../i18n/useT.ts";
import { ramadanMonth, relevantRamadanYear } from "../../services/ramadan.ts";
import { formatMediumDate, todayISO } from "../../lib/dates.ts";
import { STATUS_BADGE, STATUS_LABEL } from "../../lib/status.ts";
import { cx } from "../../lib/cx.ts";
import type { RecordStatus } from "../../types/domain.ts";

const CATEGORY = "ramadan";
const CYCLE: Array<RecordStatus | null> = [null, "completed", "missed", "exempt"];

export function RamadanPage() {
  const data = useAppData();
  const t = useT();
  const offset = data.settings.hijriOffset;
  const [today] = useState(() => todayISO());
  const [year, setYear] = useState(() => relevantRamadanYear(today, offset) ?? 1447);
  const [message, setMessage] = useState<string | null>(null);
  const month = useMemo(() => ramadanMonth(year, offset), [year, offset]);

  const byDate = new Map(data.records.filter((record) => record.categoryId === CATEGORY).map((record) => [record.date, record]));
  const counts = { completed: 0, missed: 0, exempt: 0 };
  for (const date of month?.dates ?? []) {
    const status = byDate.get(date)?.status;
    if (status) counts[status] += 1;
  }
  const makeUp = counts.missed + counts.exempt;

  const cycle = (date: string) => {
    const current = byDate.get(date);
    const index = CYCLE.indexOf(current?.status ?? null);
    const next = CYCLE[(index + 1) % CYCLE.length] ?? null;
    if (next === null) {
      if (current) data.deleteRecord(current.id);
    } else {
      data.saveRecord({ id: current?.id, date, categoryId: CATEGORY, status: next, notes: current?.notes ?? "" });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Ramadan")}
        title={t("Ramadan {year} AH", { year })}
        description={t("Tap a day to cycle: fasted, missed, exempt, then clear. Dates follow your Hijri setting and adjustment.")}
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="px-3" aria-label={t("Previous Ramadan")} onClick={() => setYear(year - 1)}>
              <ChevronLeft size={18} />
            </Button>
            <Button variant="secondary" className="px-3" aria-label={t("Next Ramadan")} onClick={() => setYear(year + 1)}>
              <ChevronRight size={18} />
            </Button>
          </div>
        }
      />

      {!month ? (
        <Card>
          <p className="text-sm text-muted">{t("Could not work out the dates for this Ramadan.")}</p>
        </Card>
      ) : (
        <>
          <Card>
            <p className="text-xs tracking-[0.16em] text-accent uppercase">
              {formatMediumDate(month.dates[0] ?? month.start)} – {formatMediumDate(month.dates.at(-1) ?? month.start)}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Stat label={t("Fasted")} value={String(counts.completed)} detail={t("of {count} days", { count: month.dates.length })} />
              <Stat label={t("Missed")} value={String(counts.missed)} />
              <Stat label={t("Exempt")} value={String(counts.exempt)} />
              <Stat label={t("To make up")} value={String(makeUp)} detail={t("Missed + exempt")} />
            </div>
          </Card>

          <Card>
            <ul className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-10">
              {month.dates.map((date, index) => {
                const status = byDate.get(date)?.status;
                const isFuture = date > today;
                return (
                  <li key={date}>
                    <button
                      type="button"
                      onClick={() => cycle(date)}
                      aria-label={t("Ramadan day {day}, {date}: {status}", { day: index + 1, date: formatMediumDate(date), status: status ? t(STATUS_LABEL[status]) : t("not recorded") })}
                      className={cx(
                        "flex w-full flex-col items-center rounded-2xl border border-line px-1 py-2.5 text-center",
                        status ? STATUS_BADGE[status] : "bg-surface text-ink hover:bg-muted-surface",
                        isFuture && !status && "opacity-60",
                        date === today && "ring-2 ring-[#C6A45A]",
                      )}
                    >
                      <span className="font-display text-xl">{index + 1}</span>
                      <span className="text-[10px] opacity-80">{date.slice(8)}/{date.slice(5, 7)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <ul className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
              {(["completed", "missed", "exempt"] as const).map((status) => (
                <li key={status} className="flex items-center gap-1.5">
                  <span className={cx("h-3 w-3 rounded-full", STATUS_BADGE[status])} /> {t(STATUS_LABEL[status])}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="font-display text-2xl text-ink">{t("Make-up days")}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              {t("Days you missed or were exempt from are usually made up later. Add them to your Qada tracker when you are ready. Each press adds the current number once, so use it only when your totals here are final.")}
            </p>
            <Button
              className="mt-4"
              variant="secondary"
              disabled={makeUp === 0}
              onClick={() => {
                data.setSettings({ qadaOwed: Math.min(1000, data.settings.qadaOwed + makeUp) });
                setMessage(t("Added {added} days to your Qada total (now {total}).", { added: makeUp, total: Math.min(1000, data.settings.qadaOwed + makeUp) }));
              }}
            >
              {t("Add {count} to days owed", { count: makeUp })}
            </Button>
            {message ? (
              <p role="status" className="mt-3 text-sm text-primary">
                {message}
              </p>
            ) : null}
          </Card>
        </>
      )}
      <Disclaimer />
    </div>
  );
}
