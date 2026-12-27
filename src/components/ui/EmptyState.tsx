import type { ReactNode } from "react";
import { useT } from "../../i18n/useT.ts";

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const t = useT();
  return (
    <div className="rounded-3xl border border-dashed border-line px-6 py-12 text-center">
      <h2 className="font-display text-2xl text-ink">{t(title)}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{t(body)}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
