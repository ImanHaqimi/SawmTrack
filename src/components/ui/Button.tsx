import type { ButtonHTMLAttributes } from "react";
import { cx } from "../../lib/cx.ts";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "inverse";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-fg hover:opacity-90",
  secondary: "border border-line bg-surface text-ink hover:bg-muted-surface",
  ghost: "text-ink hover:bg-muted-surface",
  danger: "bg-[#8C2F2F] text-white hover:opacity-90",
  inverse: "bg-[#F7F4EB] text-[#174C3C] hover:opacity-90",
};

export function buttonClass(variant: ButtonVariant = "primary", className?: string): string {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant],
    className,
  );
}

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
