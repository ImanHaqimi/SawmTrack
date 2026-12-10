export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="12" fill="#174C3C" />
      <path
        d="M20.2 9.2a8.2 8.2 0 1 0 0 17.6 6.7 6.7 0 1 1 0-17.6Z"
        fill="#F7F4EB"
      />
      <circle cx="24.4" cy="12.4" r="1.35" fill="#C6A45A" />
    </svg>
  );
}
