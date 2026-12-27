import type { ReactNode } from "react";
import { useT } from "../../i18n/useT.ts";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="text-xs font-medium tracking-[0.16em] text-accent uppercase">{t(eyebrow)}</p>
        ) : null}
        <h1 className="font-display text-3xl text-ink sm:text-4xl">{t(title)}</h1>
        {description ? <p className="mt-2 text-sm leading-6 text-muted">{t(description)}</p> : null}
      </div>
      {action}
    </div>
  );
}
