const MASCOT_GRID = [
  ".Y............",
  ".OY.........Y.",
  ".OOY......YYO.",
  ".YYYYYYYYYYOO.",
  ".YYYYYYYYYYYY.",
  ".YCDYYYYYYCDY.",
  "YYDDYYYYYYDDYY",
  "YYDDYYYYYYDDYY",
  "YYYYCCDDCCYYYO",
  ".YYCCCDCCDCYO.",
  ".YYCCCCDDCCOO.",
  "...YYCCCCOO...",
  ".....YYYY.....",
] as const;

const PIXEL_COLORS: Record<string, string> = {
  Y: "#FFC86A",
  O: "#F19B55",
  C: "#FFF0CB",
  D: "#242039",
};

const MASCOT_RECTS: Array<{ x: number; y: number; w: number; fill: string }> =
  [];

MASCOT_GRID.forEach((row, y) => {
  let x = 0;
  while (x < row.length) {
    const ch = row[x];
    const fill = ch ? PIXEL_COLORS[ch] : undefined;
    if (fill) {
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end++;
      }
      MASCOT_RECTS.push({ x, y, w: end - x, fill });
      x = end;
    } else {
      x++;
    }
  }
});

const WORDMARK_PATH =
  "M0 0h3v1h-3zM9 0h3v1h-3zM63 0h7v1h-7zM105 0h3v1h-3zM112 0h3v1h-3zM0 1h3v1h-3zM9 1h3v1h-3zM63 1h7v1h-7zM105 1h3v1h-3zM112 1h3v1h-3zM0 2h5v1h-5zM9 2h3v1h-3zM61 2h11v1h-11zM105 2h3v1h-3zM112 2h3v1h-3zM0 3h5v1h-5zM9 3h3v1h-3zM61 3h3v1h-3zM69 3h3v1h-3zM112 3h3v1h-3zM0 4h8v1h-8zM9 4h3v1h-3zM16 4h8v1h-8zM30 4h10v1h-10zM47 4h7v1h-7zM61 4h3v1h-3zM69 4h3v1h-3zM77 4h8v1h-8zM92 4h8v1h-8zM105 4h3v1h-3zM110 4h12v1h-12zM128 4h8v1h-8zM0 5h3v1h-3zM4 5h4v1h-4zM9 5h3v1h-3zM16 5h8v1h-8zM30 5h10v1h-10zM47 5h7v1h-7zM61 5h3v1h-3zM77 5h8v1h-8zM92 5h8v1h-8zM105 5h3v1h-3zM110 5h12v1h-12zM128 5h8v1h-8zM0 6h3v1h-3zM4 6h4v1h-4zM9 6h3v1h-3zM14 6h12v1h-12zM30 6h12v1h-12zM45 6h11v1h-11zM61 6h9v1h-9zM75 6h12v1h-12zM90 6h12v1h-12zM105 6h3v1h-3zM110 6h12v1h-12zM126 6h12v1h-12zM0 7h3v1h-3zM4 7h4v1h-4zM9 7h3v1h-3zM14 7h3v1h-3zM23 7h3v1h-3zM30 7h4v1h-4zM39 7h3v1h-3zM45 7h3v1h-3zM53 7h3v1h-3zM63 7h7v1h-7zM75 7h4v1h-4zM84 7h3v1h-3zM90 7h3v1h-3zM99 7h3v1h-3zM105 7h3v1h-3zM112 7h3v1h-3zM126 7h4v1h-4zM135 7h3v1h-3zM0 8h3v1h-3zM4 8h4v1h-4zM9 8h3v1h-3zM14 8h3v1h-3zM23 8h3v1h-3zM30 8h4v1h-4zM39 8h3v1h-3zM45 8h3v1h-3zM53 8h3v1h-3zM63 8h9v1h-9zM75 8h4v1h-4zM84 8h3v1h-3zM90 8h3v1h-3zM99 8h3v1h-3zM105 8h3v1h-3zM112 8h3v1h-3zM126 8h8v1h-8zM135 8h3v1h-3zM0 9h3v1h-3zM4 9h4v1h-4zM9 9h3v1h-3zM14 9h3v1h-3zM23 9h3v1h-3zM30 9h4v1h-4zM39 9h3v1h-3zM45 9h3v1h-3zM53 9h3v1h-3zM63 9h9v1h-9zM75 9h4v1h-4zM84 9h3v1h-3zM90 9h3v1h-3zM99 9h3v1h-3zM105 9h3v1h-3zM112 9h3v1h-3zM126 9h8v1h-8zM135 9h3v1h-3zM0 10h3v1h-3zM4 10h8v1h-8zM14 10h3v1h-3zM23 10h3v1h-3zM30 10h4v1h-4zM39 10h3v1h-3zM45 10h3v1h-3zM53 10h3v1h-3zM61 10h3v1h-3zM69 10h3v1h-3zM75 10h4v1h-4zM84 10h3v1h-3zM90 10h3v1h-3zM105 10h3v1h-3zM112 10h3v1h-3zM121 10h3v1h-3zM126 10h8v1h-8zM135 10h3v1h-3zM0 11h3v1h-3zM4 11h8v1h-8zM14 11h3v1h-3zM23 11h3v1h-3zM30 11h4v1h-4zM39 11h3v1h-3zM45 11h3v1h-3zM53 11h3v1h-3zM61 11h3v1h-3zM69 11h3v1h-3zM75 11h4v1h-4zM84 11h3v1h-3zM90 11h3v1h-3zM105 11h3v1h-3zM112 11h3v1h-3zM121 11h3v1h-3zM126 11h8v1h-8zM135 11h3v1h-3zM0 12h3v1h-3zM6 12h6v1h-6zM14 12h14v1h-14zM30 12h4v1h-4zM39 12h3v1h-3zM45 12h13v1h-13zM61 12h11v1h-11zM75 12h12v1h-12zM90 12h3v1h-3zM105 12h3v1h-3zM112 12h12v1h-12zM126 12h12v1h-12zM0 13h3v1h-3zM6 13h6v1h-6zM14 13h14v1h-14zM30 13h4v1h-4zM39 13h3v1h-3zM45 13h13v1h-13zM61 13h11v1h-11zM75 13h12v1h-12zM90 13h3v1h-3zM105 13h3v1h-3zM112 13h12v1h-12zM126 13h12v1h-12zM0 14h3v1h-3zM9 14h3v1h-3zM16 14h8v1h-8zM25 14h3v1h-3zM30 14h4v1h-4zM39 14h3v1h-3zM47 14h7v1h-7zM55 14h3v1h-3zM63 14h7v1h-7zM75 14h10v1h-10zM90 14h3v1h-3zM105 14h3v1h-3zM114 14h8v1h-8zM128 14h8v1h-8zM0 15h3v1h-3zM9 15h3v1h-3zM16 15h8v1h-8zM25 15h3v1h-3zM30 15h4v1h-4zM39 15h3v1h-3zM47 15h7v1h-7zM55 15h3v1h-3zM63 15h7v1h-7zM75 15h10v1h-10zM90 15h3v1h-3zM105 15h3v1h-3zM114 15h8v1h-8zM128 15h8v1h-8zM75 16h4v1h-4zM75 17h4v1h-4zM75 18h4v1h-4zM75 19h4v1h-4z";

export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 14 13"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {MASCOT_RECTS.map((rect, idx) => (
        <rect
          key={idx}
          x={rect.x}
          y={rect.y}
          width={rect.w}
          height={1}
          fill={rect.fill}
        />
      ))}
    </svg>
  );
}

export function BrandWordmark({
  className = "h-5 w-auto",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 138 20"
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
      <BrandMark className={showTagline ? "h-9 w-9 shrink-0" : "h-7 w-7 shrink-0"} />
      <span className="flex flex-col">
        <BrandWordmark
          className={`${showTagline ? "h-[20px]" : "h-[17px]"} w-auto ${
            inverted ? "text-[#FFF0CB]" : "text-[var(--ink-primary)]"
          }`}
        />
        {showTagline && (
          <span
            className={`font-mono-num mt-1 text-[9px] font-medium uppercase tracking-[0.22em] ${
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
