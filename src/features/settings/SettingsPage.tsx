import { useState } from "react";
import { useT } from "../../i18n/useT.ts";
import { PageHeader } from "../../components/common/PageHeader.tsx";
import { Disclaimer } from "../../components/common/Disclaimer.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { Choice, Field, controlClass } from "../../components/ui/Field.tsx";
import { ConfirmDialog } from "../../components/ui/Modal.tsx";
import { useAppData } from "../../context/app-data.ts";
import { downloadBackup } from "../../repositories/backup.ts";
import { downloadCsv, recordsToCsv } from "../../repositories/csv.ts";
import { parseBackup } from "../../repositories/normalize.ts";
import { activeSchedule } from "../../services/schedules.ts";
import { buildFastingIcs, downloadIcs, fastingDatesToExport } from "../../services/calendarExport.ts";
import { formatMediumDate, todayISO } from "../../lib/dates.ts";
import { LIMITS } from "../../lib/limits.ts";
import type { DayType, ThemePreference } from "../../types/domain.ts";

const THEMES: Array<{ value: ThemePreference; label: string }> = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function SettingsPage() {
  const data = useAppData();
  const t = useT();
  const active = activeSchedule(data.schedules);
  const [name, setName] = useState(data.profile.displayName);
  const [startDate, setStartDate] = useState(active?.startDate ?? todayISO());
  const [startType, setStartType] = useState<DayType>(active?.startDayType ?? "fasting");
  const [pauseOn, setPauseOn] = useState(todayISO());
  const [reminderHour, setReminderHour] = useState(21);
  const [reminderDays, setReminderDays] = useState(90);
  const [reminderMessage, setReminderMessage] = useState<string | null>(null);
  const [scheduleMessage, setScheduleMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseBackup> | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const customCategories = data.categories.filter((category) => !category.builtIn);

  const report = (message: string | null, success: string) =>
    setScheduleMessage(message ? { ok: false, text: message } : { ok: true, text: success });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Settings")} title={t("Settings")} description={t("Preferences, schedule and your data.")} />

      <Card>
        <h2 className="font-display text-2xl text-ink">{t("Profile")}</h2>
        <form
          className="mt-4 flex max-w-md flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            data.setDisplayName(name);
          }}
        >
          <div className="min-w-48 flex-1">
            <Field label={t("Display name (optional)")}>
              <input className={controlClass} maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          </div>
          <Button type="submit">{t("Save")}</Button>
        </form>
      </Card>

      <Card>
        <h2 id="schedule" className="font-display text-2xl text-ink">
          {t("Puasa Daud schedule")}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {active
            ? active.startDayType === "fasting"
              ? t("Active since {date}, starting on a fasting day.", { date: formatMediumDate(active.startDate) })
              : t("Active since {date}, starting on a rest day.", { date: formatMediumDate(active.startDate) })
            : t("No active schedule.")}{" "}
          {t("Changing the schedule ends the current one the day before the new start. Saved records are never edited.")}
        </p>
        <form
          className="mt-4 grid max-w-md gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            report(data.createSchedule(startDate, startType), t("Schedule saved."));
          }}
        >
          <Field label={t("Start date")}>
            <input className={controlClass} type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("Start day type")}>
            <Choice pressed={startType === "fasting"} onClick={() => setStartType("fasting")}>
              {t("Fasting day")}
            </Choice>
            <Choice pressed={startType === "rest"} onClick={() => setStartType("rest")}>
              {t("Rest day")}
            </Choice>
          </div>
          <Button type="submit">{active ? t("Replace schedule") : t("Create schedule")}</Button>
        </form>
        {active ? (
          <form
            className="mt-6 flex max-w-md flex-wrap items-end gap-3 border-t border-line pt-5"
            onSubmit={(event) => {
              event.preventDefault();
              report(data.pauseSchedule(pauseOn), t("Schedule paused."));
            }}
          >
            <div className="min-w-48 flex-1">
              <Field label={t("Pause from")} hint={t("The schedule ends the day before.")}>
                <input className={controlClass} type="date" required value={pauseOn} onChange={(e) => setPauseOn(e.target.value)} />
              </Field>
            </div>
            <Button variant="secondary" type="submit">
              {t("Pause schedule")}
            </Button>
          </form>
        ) : null}
        {scheduleMessage ? (
          <p role="status" className={`mt-4 text-sm ${scheduleMessage.ok ? "text-primary" : "text-[#8C2F2F]"}`}>
            {t(scheduleMessage.text)}
          </p>
        ) : null}
      </Card>

      <Card>
        <h2 id="reminders" className="font-display text-2xl text-ink">
          {t("Phone reminders")}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          {t("Download your planned fasting days as a calendar file. Import it into Google Calendar, Apple Calendar or Outlook and your phone will remind you the evening before. Re-export and re-import after you change your schedule.")}
        </p>
        <div className="mt-4 grid max-w-md gap-4 sm:grid-cols-2">
          <Field label={t("Remind me at")}>
            <select className={controlClass} value={reminderHour} onChange={(e) => setReminderHour(Number(e.target.value))}>
              {[18, 19, 20, 21, 22].map((hour) => (
                <option key={hour} value={hour}>
                  {t("{hour}:00 the evening before", { hour })}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Include")}>
            <select className={controlClass} value={reminderDays} onChange={(e) => setReminderDays(Number(e.target.value))}>
              <option value={30}>{t("Next 30 days")}</option>
              <option value={90}>{t("Next 90 days")}</option>
              <option value={180}>{t("Next 180 days")}</option>
              <option value={365}>{t("Next year")}</option>
            </select>
          </Field>
        </div>
        <Button
          className="mt-4"
          disabled={!active}
          onClick={() => {
            const from = todayISO();
            const count = fastingDatesToExport(data.schedules, from, reminderDays).length;
            if (count === 0) {
              setReminderMessage(t("No planned fasting days in that period."));
              return;
            }
            downloadIcs(
              buildFastingIcs(data.schedules, {
                from,
                days: reminderDays,
                reminderHourBefore: reminderHour,
                now: new Date().toISOString(),
              }),
              `sawmtrack-reminders-${from}.ics`,
            );
            setReminderMessage(t("Downloaded {count} fasting days with reminders.", { count }));
          }}
        >
          {t("Download calendar reminders (.ics)")}
        </Button>
        {!active ? <p className="mt-2 text-xs text-muted">{t("Create a schedule first.")}</p> : null}
        {reminderMessage ? (
          <p role="status" className="mt-3 text-sm text-primary">
            {reminderMessage}
          </p>
        ) : null}
      </Card>

      <Card>
        <h2 className="font-display text-2xl text-ink">{t("Appearance and language")}</h2>
        <div className="mt-4 grid max-w-md grid-cols-3 gap-2" role="group" aria-label={t("Theme")}>
          {THEMES.map((theme) => (
            <Choice key={theme.value} pressed={data.settings.theme === theme.value} onClick={() => data.setSettings({ theme: theme.value })}>
              {t(theme.label)}
            </Choice>
          ))}
        </div>
        <div className="mt-4 grid max-w-md gap-4 sm:grid-cols-2">
          <Field label={t("Calendar")} hint={t("Hijri dates are calculated (Umm al-Qura), not a sighting.")}>
            <select
              className={controlClass}
              value={data.settings.calendarDisplay}
              onChange={(e) => data.setSettings({ calendarDisplay: e.target.value === "hijri" ? "hijri" : "gregorian" })}
            >
              <option value="gregorian">{t("Gregorian only")}</option>
              <option value="hijri">{t("Gregorian + Hijri")}</option>
            </select>
          </Field>
          <Field label={t("Hijri date adjustment")} hint={t("Match your local moon sighting.")}>
            <select
              className={controlClass}
              value={data.settings.hijriOffset}
              onChange={(e) => data.setSettings({ hijriOffset: Number(e.target.value) })}
            >
              {[-2, -1, 0, 1, 2].map((value) => (
                <option key={value} value={value}>
                  {value === 0
                    ? t("No adjustment")
                    : t(Math.abs(value) === 1 ? "{sign}{value} day" : "{sign}{value} days", { sign: value > 0 ? "+" : "", value })}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Language")}>
            <select
              className={controlClass}
              value={data.settings.language}
              onChange={(e) => data.setSettings({ language: e.target.value === "ms" ? "ms" : "en" })}
            >
              <option value="en">English</option>
              <option value="ms">Bahasa Melayu</option>
            </select>
          </Field>
        </div>
      </Card>

      <Card>
        <h2 id="goal" className="font-display text-2xl text-ink">
          {t("Monthly goal")}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          {t("Set how many fasting days you would like to complete each month (all categories). Use 0 for no goal.")}
        </p>
        <div className="mt-4 max-w-xs">
          <Field label={t("Fasts per month")}>
            <input
              className={controlClass}
              type="number"
              min={0}
              max={31}
              inputMode="numeric"
              value={data.settings.monthlyGoal}
              onChange={(e) => {
                const value = Math.floor(Number(e.target.value));
                data.setSettings({ monthlyGoal: Number.isFinite(value) ? Math.min(31, Math.max(0, value)) : 0 });
              }}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <h2 id="qada" className="font-display text-2xl text-ink">
          {t("Qada (make-up fasts)")}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          {t("Enter how many missed Ramadan days you still owe. Each completed record in the Qada category reduces the remaining count.")}
        </p>
        <div className="mt-4 max-w-xs">
          <Field label={t("Days owed")}>
            <input
              className={controlClass}
              type="number"
              min={0}
              max={1000}
              inputMode="numeric"
              value={data.settings.qadaOwed}
              onChange={(e) => {
                const value = Math.floor(Number(e.target.value));
                data.setSettings({ qadaOwed: Number.isFinite(value) ? Math.min(1000, Math.max(0, value)) : 0 });
              }}
            />
          </Field>
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-2xl text-ink">{t("Fasting categories")}</h2>
        <form
          className="mt-4 flex max-w-md flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const message = data.addCategory(categoryName);
            setCategoryError(message);
            if (!message) setCategoryName("");
          }}
        >
          <div className="min-w-48 flex-1">
            <Field label={t("Add custom category")}>
              <input className={controlClass} maxLength={LIMITS.category} value={categoryName} onChange={(e) => setCategoryName(e.target.value)} />
            </Field>
          </div>
          <Button type="submit">{t("Add")}</Button>
        </form>
        {categoryError ? <p role="alert" className="mt-2 text-sm text-[#8C2F2F]">{t(categoryError)}</p> : null}
        {customCategories.length > 0 ? (
          <ul className="mt-4 max-w-md divide-y divide-line">
            {customCategories.map((category) => (
              <li key={category.id} className="flex items-center justify-between py-2 text-sm text-ink">
                {category.name}
                <Button variant="ghost" onClick={() => setCategoryError(data.deleteCategory(category.id))}>
                  {t("Remove")}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <Card>
        <h2 className="font-display text-2xl text-ink">{t("Your data")}</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          {t("Everything is stored on this device only. Export a backup before clearing browser data.")}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() =>
              downloadBackup({
                profile: data.profile,
                settings: data.settings,
                schedules: data.schedules,
                records: data.records,
                categories: data.categories,
                journals: data.journals,
              })
            }
          >
            {t("Export backup (JSON)")}
          </Button>
          <Button
            variant="secondary"
            onClick={() => downloadCsv(recordsToCsv(data.records, data.categories), `sawmtrack-records-${todayISO()}.csv`)}
          >
            {t("Export records (CSV)")}
          </Button>
          <label className="inline-flex cursor-pointer items-center rounded-full border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-muted-surface focus-within:outline-2">
            {t("Import backup")}
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                if (file.size > 10_000_000) {
                  setBackupMessage({ ok: false, text: t("That file is too large to be a backup.") });
                  return;
                }
                file
                  .text()
                  .then((text) => {
                    const result = parseBackup(JSON.parse(text) as unknown);
                    if (!result.ok) setBackupMessage({ ok: false, text: t(result.error) });
                    else setPendingImport(result);
                  })
                  .catch(() => setBackupMessage({ ok: false, text: t("That file could not be read as JSON.") }));
              }}
            />
          </label>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            {t("Delete all data")}
          </Button>
        </div>
        {backupMessage ? (
          <p role="status" className={`mt-4 text-sm ${backupMessage.ok ? "text-primary" : "text-[#8C2F2F]"}`}>
            {t(backupMessage.text)}
          </p>
        ) : null}
      </Card>
      <Disclaimer />

      <ConfirmDialog
        open={pendingImport !== null}
        title={t("Replace your data with this backup?")}
        body={t("Records, schedules and journal entries currently on this device will be replaced.")}
        confirmLabel={t("Replace data")}
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport?.ok) {
            data.importSnapshot(pendingImport.snapshot);
            setBackupMessage({ ok: true, text: t("Backup imported.") });
          }
          setPendingImport(null);
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        title={t("Delete all data?")}
        body={t("All records, schedules, journal entries and custom categories on this device will be permanently deleted. Export a backup first if you may need it.")}
        confirmLabel={t("Delete everything")}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          data.resetAll();
          setConfirmReset(false);
          setBackupMessage({ ok: true, text: t("All data deleted.") });
        }}
      />
    </div>
  );
}
