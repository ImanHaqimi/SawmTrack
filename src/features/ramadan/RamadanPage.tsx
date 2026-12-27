import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "../../components/common/PageHeader.tsx";
import { Disclaimer } from "../../components/common/Disclaimer.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card, Stat } from "../../components/ui/Card.tsx";
import { useAppData } from "../../context/app-data.ts";
import { ramadanMonth, relevantRamadanYear } from "../../services/ramadan.ts";
import { formatMediumDate, todayISO } from "../../lib/dates.ts";
import { STATUS_BADGE, STATUS_LABEL } from "../../lib/status.ts";
import { cx } from "../../lib/cx.ts";
import type { RecordStatus } from "../../types/domain.ts";

const CATEGORY = "ramadan";
const CYCLE: Array<RecordStatus | null> = [null, "completed", "missed", "exempt"];

export function RamadanPage() {
  const data = useAppData();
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
        eyebrow="Ramadan"
        title={`Ramadan ${year} AH`}
        description="Tap a day to cycle: fasted, missed, exempt, then clear. Dates follow your Hijri setting and adjustment."
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="px-3" aria-label="Previous Ramadan" onClick={() => setYear(year - 1)}>
              <ChevronLeft size={18} />
            </Button>
            <Button variant="secondary" className="px-3" aria-label="Next Ramadan" onClick={() => setYear(year + 1)}>
              <ChevronRight size={18} />
            </Button>
          </div>
        }
      />

      {!month ? (
        <Card>
          <p className="text-sm text-muted">Could not work out the dates for this Ramadan.</p>
        </Card>
      ) : (
        <>
          <Card>
            <p className="text-xs tracking-[0.16em] text-accent uppercase">
              {formatMediumDate(month.dates[0] ?? month.start)} – {formatMediumDate(month.dates.at(-1) ?? month.start)}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Stat label="Fasted" value={String(counts.completed)} detail={`of ${month.dates.length} days`} />
              <Stat label="Missed" value={String(counts.missed)} />
              <Stat label="Exempt" value={String(counts.exempt)} />
              <Stat label="To make up" value={String(makeUp)} detail="Missed + exempt" />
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
                      aria-label={`Ramadan day ${index + 1}, ${formatMediumDate(date)}: ${status ? STATUS_LABEL[status] : "not recorded"}`}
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
                  <span className={cx("h-3 w-3 rounded-full", STATUS_BADGE[status])} /> {STATUS_LABEL[status]}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h2 className="font-display text-2xl text-ink">Make-up days</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Days you missed or were exempt from are usually made up later. Add them to your Qada tracker when you are
              ready. Each press adds the current number once, so use it only when your totals here are final.
            </p>
            <Button
              className="mt-4"
              variant="secondary"
              disabled={makeUp === 0}
              onClick={() => {
                data.setSettings({ qadaOwed: Math.min(1000, data.settings.qadaOwed + makeUp) });
                setMessage(`Added ${makeUp} days to your Qada total (now ${Math.min(1000, data.settings.qadaOwed + makeUp)}).`);
              }}
            >
              Add {makeUp} to days owed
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
