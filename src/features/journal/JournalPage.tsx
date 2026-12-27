import { useState } from "react";
import { useT } from "../../i18n/useT.ts";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "../../components/common/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { EmptyState } from "../../components/ui/EmptyState.tsx";
import { Field, controlClass } from "../../components/ui/Field.tsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.tsx";
import { journalFromEntry, useAppData } from "../../context/app-data.ts";
import type { JournalDraft } from "../../context/app-data.ts";
import { ENERGY_LEVELS, MOODS } from "../../services/journalOptions.ts";
import { formatMediumDate, todayISO } from "../../lib/dates.ts";
import { LIMITS } from "../../lib/limits.ts";

export function JournalPage() {
  const data = useAppData();
  const t = useT();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<JournalDraft | null>(null);

  const needle = query.trim().toLowerCase();
  const entries = [...data.journals]
    .filter(
      (entry) =>
        !needle ||
        `${entry.title} ${entry.content} ${entry.mood} ${entry.energy}`.toLowerCase().includes(needle),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Journal")}
        title={t("Personal reflections")}
        description={t("Private, and stored only on this device.")}
        action={
          <Button onClick={() => setDraft({ date: todayISO(), title: "", content: "", mood: "", energy: "" })}>
            <Plus size={16} aria-hidden="true" /> {t("New entry")}
          </Button>
        }
      />
      <div className="relative sm:max-w-md">
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 text-muted" />
        <input
          type="search"
          aria-label={t("Search journal")}
          placeholder={t("Search entries")}
          className={`${controlClass} pl-9`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title={data.journals.length === 0 ? t("No entries yet") : t("No matches")}
          body={
            data.journals.length === 0
              ? t("Write a short reflection about a fast, how you felt, or what you learned.")
              : t("Try a different search.")
          }
        />
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Card>
                <button type="button" className="w-full text-left" onClick={() => setDraft(journalFromEntry(entry))}>
                  <span className="block text-xs text-muted">
                    {formatMediumDate(entry.date)}
                    {entry.mood ? ` · ${t(entry.mood)}` : ""}
                    {entry.energy ? ` · ${t("Energy: {level}", { level: t(entry.energy) })}` : ""}
                  </span>
                  <span className="mt-1 block font-display text-xl text-ink">{entry.title}</span>
                  <span className="mt-2 line-clamp-3 block text-sm leading-6 whitespace-pre-line text-muted">
                    {entry.content}
                  </span>
                </button>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {draft ? (
        <JournalForm
          key={draft.id ?? "new"}
          draft={draft}
          onClose={() => setDraft(null)}
          onSave={data.saveJournal}
          onDelete={data.deleteJournal}
        />
      ) : null}
    </div>
  );
}

function JournalForm({
  draft,
  onClose,
  onSave,
  onDelete,
}: {
  draft: JournalDraft;
  onClose: () => void;
  onSave: (draft: JournalDraft) => string | null;
  onDelete: (id: string) => void;
}) {
  const t = useT();
  const [form, setForm] = useState(draft);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const set = <K extends keyof JournalDraft>(key: K, value: JournalDraft[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <>
      <Modal open title={draft.id ? t("Edit entry") : t("New entry")} onClose={onClose}>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const message = onSave(form);
            if (message) setError(message);
            else onClose();
          }}
        >
          <Field label={t("Date")}>
            <input className={controlClass} type="date" required value={form.date} onChange={(e) => set("date", e.target.value)} />
          </Field>
          <Field label={t("Title")}>
            <input className={controlClass} maxLength={LIMITS.title} value={form.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label={t("Reflection")} hint={`${form.content.trim().length}/${LIMITS.journal}`}>
            <textarea
              className={`${controlClass} min-h-40 resize-y`}
              maxLength={LIMITS.journal}
              value={form.content}
              onChange={(e) => set("content", e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("Mood")}>
              <select className={controlClass} value={form.mood} onChange={(e) => set("mood", e.target.value)}>
                <option value="">—</option>
                {MOODS.map((item) => (
                  <option key={item} value={item}>
                    {t(item)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Energy")}>
              <select className={controlClass} value={form.energy} onChange={(e) => set("energy", e.target.value)}>
                <option value="">—</option>
                {ENERGY_LEVELS.map((item) => (
                  <option key={item} value={item}>
                    {t(item)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {error ? <p role="alert" className="text-sm text-[#8C2F2F]">{t(error)}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {draft.id ? (
              <Button variant="ghost" onClick={() => setConfirming(true)}>
                {t("Delete")}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose}>
                {t("Cancel")}
              </Button>
              <Button type="submit">{t("Save entry")}</Button>
            </div>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={confirming}
        title={t("Delete this entry?")}
        body={t("The journal entry will be removed from this device.")}
        confirmLabel={t("Delete entry")}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          if (draft.id) onDelete(draft.id);
          setConfirming(false);
          onClose();
        }}
      />
    </>
  );
}
