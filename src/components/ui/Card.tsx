import type { ReactNode } from "react";
import { cx } from "../../lib/cx.ts";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-3xl border border-line bg-surface p-5 sm:p-6", className)}>
      {children}
    </section>
  );
}

export function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div>
      <p className="text-xs font-medium tracking-[0.16em] text-muted uppercase">{label}</p>
      <p className="mt-2 font-display text-4xl text-ink">{value}</p>
      {detail ? <p className="mt-1 text-sm text-muted">{detail}</p> : null}
    </div>
  );
}
