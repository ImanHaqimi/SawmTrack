import { useState } from "react";
import type { FastingCategory } from "../../types/domain.ts";
import { LIMITS } from "../../lib/limits.ts";
import { Button } from "../../components/ui/Button.tsx";
import { Choice, Field, controlClass } from "../../components/ui/Field.tsx";
import { ConfirmDialog, Modal } from "../../components/ui/Modal.tsx";
import type { RecordDraft } from "../../context/app-data.ts";

export function RecordDialog({
  draft,
  categories,
  onClose,
  onSubmit,
  onDelete,
}: {
  draft: RecordDraft | null;
  categories: FastingCategory[];
  onClose: () => void;
  onSubmit: (draft: RecordDraft) => string | null;
  onDelete?: (id: string) => void;
}) {
  if (!draft) return null;
  return (
    <RecordForm
      key={`${draft.id ?? "new"}-${draft.date}-${draft.categoryId}`}
      draft={draft}
      categories={categories}
      onClose={onClose}
      onSubmit={onSubmit}
      onDelete={onDelete}
    />
  );
}

function RecordForm({
  draft,
  categories,
  onClose,
  onSubmit,
  onDelete,
}: {
  draft: RecordDraft;
  categories: FastingCategory[];
  onClose: () => void;
  onSubmit: (draft: RecordDraft) => string | null;
  onDelete?: (id: string) => void;
}) {
  const [date, setDate] = useState(draft.date);
  const [categoryId, setCategoryId] = useState(draft.categoryId);
  const [status, setStatus] = useState(draft.status);
  const [notes, setNotes] = useState(draft.notes);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Modal open title={draft.id ? "Edit fasting record" : "Record fasting"} onClose={onClose}>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const message = onSubmit({ id: draft.id, date, categoryId, status, notes });
            if (message) setError(message);
            else onClose();
          }}
        >
          <Field label="Date">
            <input className={controlClass} type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </Field>
          <Field label="Category" hint="A planned day is not recorded until you save what happened.">
            <select className={controlClass} value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Choice pressed={status === "completed"} onClick={() => setStatus("completed")}>
              Completed
            </Choice>
            <Choice pressed={status === "missed"} onClick={() => setStatus("missed")}>
              Missed
            </Choice>
            <Choice pressed={status === "exempt"} onClick={() => setStatus("exempt")}>
              Exempt
            </Choice>
          </div>
          {status === "exempt" ? (
            <p className="text-xs leading-5 text-muted">
              Exempt days (travel, illness, or another valid reason) are not counted as missed and do not break your streak.
            </p>
          ) : null}
          <Field label="Notes" hint={`${notes.trim().length}/${LIMITS.notes}`}>
            <textarea
              className={`${controlClass} min-h-24 resize-y`}
              value={notes}
              maxLength={LIMITS.notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>
          {error ? <p className="text-sm text-[#8C2F2F]">{error}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {draft.id && onDelete ? (
              <Button variant="ghost" onClick={() => setConfirming(true)}>
                Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">Save record</Button>
            </div>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={confirming}
        title="Delete this record?"
        body="The fasting record and its notes will be removed from this device. The Puasa Daud schedule will not change."
        confirmLabel="Delete record"
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          if (draft.id && onDelete) onDelete(draft.id);
          setConfirming(false);
          onClose();
        }}
      />
    </>
  );
}
