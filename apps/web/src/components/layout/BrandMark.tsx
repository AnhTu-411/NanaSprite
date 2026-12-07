export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="var(--ink-primary)" />
      <path
        d="M8 22V10h4.2l7.6 8.4V10H24v12h-4.2L12.2 13.6V22H8Z"
        fill="var(--bg-canvas)"
      />
      <rect x="20" y="8" width="4" height="4" rx="1" fill="var(--accent)" />
    </svg>
  );
}
