import type { ReactNode } from "react";

export const controlClass =
  "w-full rounded-2xl border border-line bg-surface px-3 py-2.5 text-sm text-ink";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs leading-5 text-muted">{hint}</span> : null}
    </label>
  );
}

export function Choice({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={
        pressed
          ? "rounded-2xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-fg"
          : "rounded-2xl border border-line bg-surface px-3 py-2.5 text-sm text-ink hover:bg-muted-surface"
      }
    >
      {children}
    </button>
  );
}
