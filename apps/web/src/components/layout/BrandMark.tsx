const WORDMARK_PATH =
  "M0 0h2v1h-2zM5 0h2v1h-2zM33 0h5v1h-5zM58 0h2v1h-2zM65 0h2v1h-2zM0 1h3v1h-3zM5 1h2v1h-2zM32 1h2v1h-2zM37 1h2v1h-2zM65 1h2v1h-2zM0 2h4v1h-4zM5 2h2v1h-2zM9 2h5v1h-5zM16 2h6v1h-6zM25 2h5v1h-5zM32 2h2v1h-2zM40 2h6v1h-6zM49 2h2v1h-2zM52 2h3v1h-3zM57 2h3v1h-3zM63 2h6v1h-6zM71 2h5v1h-5zM0 3h2v1h-2zM3 3h4v1h-4zM13 3h2v1h-2zM16 3h2v1h-2zM21 3h2v1h-2zM29 3h2v1h-2zM33 3h5v1h-5zM40 3h2v1h-2zM45 3h2v1h-2zM49 3h3v1h-3zM58 3h2v1h-2zM65 3h2v1h-2zM70 3h2v1h-2zM75 3h2v1h-2zM0 4h2v1h-2zM4 4h3v1h-3zM9 4h6v1h-6zM16 4h2v1h-2zM21 4h2v1h-2zM25 4h6v1h-6zM37 4h2v1h-2zM40 4h2v1h-2zM45 4h2v1h-2zM49 4h2v1h-2zM58 4h2v1h-2zM65 4h2v1h-2zM70 4h7v1h-7zM0 5h2v1h-2zM5 5h2v1h-2zM8 5h2v1h-2zM13 5h2v1h-2zM16 5h2v1h-2zM21 5h2v1h-2zM24 5h2v1h-2zM29 5h2v1h-2zM32 5h2v1h-2zM37 5h2v1h-2zM40 5h6v1h-6zM49 5h2v1h-2zM58 5h2v1h-2zM65 5h2v1h-2zM70 5h2v1h-2zM0 6h2v1h-2zM5 6h2v1h-2zM9 6h6v1h-6zM16 6h2v1h-2zM21 6h2v1h-2zM25 6h6v1h-6zM33 6h5v1h-5zM40 6h2v1h-2zM49 6h2v1h-2zM56 6h6v1h-6zM65 6h2v1h-2zM71 6h5v1h-5zM40 7h2v1h-2z";

export function BrandMark({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <img
      src="/brand/nanasprite-mascot.png"
      alt=""
      aria-hidden="true"
      decoding="async"
      className={`object-contain ${className}`}
    />
  );
}

export function BrandWordmark({
  className = "h-4 w-auto",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 77 8"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <path d={WORDMARK_PATH} />
    </svg>
  );
}

export function BrandLogo({
  showTagline = false,
  inverted = false,
}: {
  showTagline?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark
        className={showTagline ? "h-14 w-14 shrink-0" : "h-12 w-12 shrink-0"}
      />
      <span className="flex flex-col">
        <BrandWordmark
          className={`${showTagline ? "h-[18px]" : "h-[16px]"} w-auto ${
            inverted ? "text-[#FFF0CB]" : "text-[var(--ink-primary)]"
          }`}
        />
        {showTagline && (
          <span
            className={`font-mono-num mt-1.5 text-[9px] font-medium uppercase tracking-[0.22em] ${
              inverted ? "text-[#FFC86A]" : "text-[var(--accent-text)]"
            }`}
          >
            Asset Marketplace
          </span>
        )}
      </span>
      <span className="sr-only">NanaSprite</span>
    </span>
  );
}
