import { useEffect, useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "../../lib/cx.ts";
import { useT } from "../../i18n/useT.ts";

export function Modal({
  open,
  title,
  onClose,
  children,
  className,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const t = useT();
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E3328]/45 p-3 sm:items-center sm:p-6"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          "max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-canvas p-5 shadow-xl sm:p-6",
          className,
        )}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-2xl text-ink">
            {t(title)}
          </h2>
          <button
            type="button"
            className="rounded-full p-2 text-muted hover:bg-muted-surface hover:text-ink"
            onClick={onClose}
            aria-label={t("Close")}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="text-sm leading-6 text-muted">{t(body)}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" className="rounded-full px-4 py-2.5 text-sm text-ink hover:bg-muted-surface" onClick={onClose}>
          {t("Cancel")}
        </button>
        <button
          type="button"
          className="rounded-full bg-[#8C2F2F] px-4 py-2.5 text-sm font-medium text-white"
          onClick={onConfirm}
        >
          {t(confirmLabel)}
        </button>
      </div>
    </Modal>
  );
}
