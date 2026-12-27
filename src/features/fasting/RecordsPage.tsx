import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "../../components/common/PageHeader.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { EmptyState } from "../../components/ui/EmptyState.tsx";
import { controlClass } from "../../components/ui/Field.tsx";
import { useAppData } from "../../context/app-data.ts";
import { useT } from "../../i18n/useT.ts";
import type { RecordDraft } from "../../context/app-data.ts";
import { categoryName } from "../../services/categories.ts";
import { formatMediumDate, todayISO } from "../../lib/dates.ts";
import { STATUS_LABEL } from "../../lib/status.ts";
import { RecordDialog } from "./RecordDialog.tsx";

export function RecordsPage() {
  const data = useAppData();
  const t = useT();
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<RecordDraft | null>(null);

  const rows = useMemo(
    () =>
      data.records
        .filter((record) => category === "all" || record.categoryId === category)
        .filter((record) => status === "all" || record.status === status)
        .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt)),
    [data.records, category, status],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Records")}
        title={t("Fasting records")}
        description={t("What actually happened. Editing a record never changes your Puasa Daud schedule.")}
        action={
          <Button
            onClick={() =>
              setDraft({ date: todayISO(), categoryId: "puasa_daud", status: "completed", notes: "" })
            }
          >
            <Plus size={16} aria-hidden="true" /> {t("Add record")}
          </Button>
        }
      />
      <div className="grid gap-3 sm:max-w-md sm:grid-cols-2">
        <select
          aria-label={t("Filter by category")}
          className={controlClass}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">{t("All categories")}</option>
          {data.categories.map((item) => (
            <option key={item.id} value={item.id}>
              {t(item.name)}
            </option>
          ))}
        </select>
        <select
          aria-label={t("Filter by status")}
          className={controlClass}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">{t("All statuses")}</option>
          <option value="completed">{t("Completed")}</option>
          <option value="missed">{t("Missed")}</option>
          <option value="exempt">{t("Exempt")}</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={data.records.length === 0 ? t("No records yet") : t("No matching records")}
          body={
            data.records.length === 0
              ? t("Add a record when you complete or miss a fast. Planned days are not saved until you do.")
              : t("Try a different filter.")
          }
        />
      ) : (
        <Card className="p-0 sm:p-0">
          <ul className="divide-y divide-line">
            {rows.map((record) => (
              <li key={record.id}>
                <button
                  type="button"
                  className="flex w-full flex-wrap items-baseline justify-between gap-2 px-5 py-4 text-left hover:bg-muted-surface"
                  onClick={() =>
                    setDraft({
                      id: record.id,
                      date: record.date,
                      categoryId: record.categoryId,
                      status: record.status,
                      notes: record.notes,
                    })
                  }
                >
                  <span>
                    <span className="block text-sm font-medium text-ink">{formatMediumDate(record.date)}</span>
                    <span className="text-sm text-muted">
                      {t(categoryName(data.categories, record.categoryId))} ·{" "}
                      {t(STATUS_LABEL[record.status])}
                    </span>
                  </span>
                  {record.notes ? <span className="max-w-sm text-sm text-muted">{record.notes}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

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
