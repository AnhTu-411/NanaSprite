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
  "M0 0h3v1h-3zM8 0h4v1h-4zM64 0h7v1h-7zM106 0h3v1h-3zM113 0h3v1h-3zM0 1h3v1h-3zM8 1h4v1h-4zM64 1h7v1h-7zM106 1h3v1h-3zM113 1h3v1h-3zM0 2h4v1h-4zM8 2h4v1h-4zM62 2h11v1h-11zM106 2h3v1h-3zM113 2h3v1h-3zM0 3h5v1h-5zM8 3h4v1h-4zM62 3h3v1h-3zM70 3h3v1h-3zM113 3h3v1h-3zM0 4h6v1h-6zM8 4h4v1h-4zM16 4h8v1h-8zM30 4h10v1h-10zM47 4h8v1h-8zM62 4h3v1h-3zM70 4h3v1h-3zM78 4h8v1h-8zM93 4h8v1h-8zM106 4h3v1h-3zM111 4h12v1h-12zM131 4h5v1h-5zM0 5h7v1h-7zM8 5h4v1h-4zM16 5h8v1h-8zM30 5h10v1h-10zM47 5h8v1h-8zM62 5h3v1h-3zM78 5h8v1h-8zM93 5h8v1h-8zM106 5h3v1h-3zM111 5h12v1h-12zM129 5h9v1h-9zM0 6h12v1h-12zM14 6h12v1h-12zM30 6h12v1h-12zM45 6h12v1h-12zM62 6h9v1h-9zM76 6h12v1h-12zM91 6h12v1h-12zM106 6h3v1h-3zM111 6h12v1h-12zM129 6h9v1h-9zM0 7h12v1h-12zM14 7h3v1h-3zM23 7h3v1h-3zM30 7h3v1h-3zM39 7h3v1h-3zM45 7h3v1h-3zM54 7h3v1h-3zM64 7h7v1h-7zM76 7h4v1h-4zM85 7h3v1h-3zM91 7h3v1h-3zM100 7h3v1h-3zM106 7h3v1h-3zM113 7h3v1h-3zM128 7h3v1h-3zM136 7h3v1h-3zM0 8h12v1h-12zM14 8h3v1h-3zM23 8h3v1h-3zM30 8h3v1h-3zM39 8h3v1h-3zM45 8h3v1h-3zM54 8h3v1h-3zM64 8h9v1h-9zM76 8h4v1h-4zM85 8h3v1h-3zM91 8h3v1h-3zM100 8h3v1h-3zM106 8h3v1h-3zM113 8h3v1h-3zM128 8h3v1h-3zM136 8h3v1h-3zM0 9h12v1h-12zM14 9h3v1h-3zM23 9h3v1h-3zM30 9h3v1h-3zM39 9h3v1h-3zM45 9h3v1h-3zM54 9h3v1h-3zM70 9h3v1h-3zM76 9h4v1h-4zM85 9h3v1h-3zM91 9h3v1h-3zM100 9h3v1h-3zM106 9h3v1h-3zM113 9h3v1h-3zM128 9h3v1h-3zM136 9h3v1h-3zM0 10h4v1h-4zM5 10h7v1h-7zM14 10h3v1h-3zM23 10h3v1h-3zM30 10h3v1h-3zM39 10h3v1h-3zM45 10h3v1h-3zM54 10h3v1h-3zM62 10h3v1h-3zM70 10h3v1h-3zM76 10h4v1h-4zM85 10h3v1h-3zM91 10h3v1h-3zM106 10h3v1h-3zM113 10h3v1h-3zM122 10h3v1h-3zM128 10h11v1h-11zM0 11h4v1h-4zM6 11h6v1h-6zM14 11h3v1h-3zM23 11h3v1h-3zM30 11h3v1h-3zM39 11h3v1h-3zM45 11h3v1h-3zM54 11h3v1h-3zM62 11h3v1h-3zM70 11h3v1h-3zM76 11h4v1h-4zM85 11h3v1h-3zM91 11h3v1h-3zM106 11h3v1h-3zM113 11h3v1h-3zM122 11h3v1h-3zM128 11h9v1h-9zM0 12h4v1h-4zM7 12h5v1h-5zM14 12h14v1h-14zM30 12h3v1h-3zM39 12h3v1h-3zM45 12h14v1h-14zM62 12h11v1h-11zM76 12h12v1h-12zM91 12h3v1h-3zM106 12h3v1h-3zM113 12h12v1h-12zM128 12h3v1h-3zM0 13h4v1h-4zM8 13h4v1h-4zM14 13h14v1h-14zM30 13h3v1h-3zM39 13h3v1h-3zM45 13h14v1h-14zM62 13h11v1h-11zM76 13h12v1h-12zM91 13h3v1h-3zM106 13h3v1h-3zM113 13h12v1h-12zM128 13h3v1h-3zM0 14h4v1h-4zM9 14h3v1h-3zM16 14h8v1h-8zM25 14h3v1h-3zM30 14h3v1h-3zM39 14h3v1h-3zM47 14h8v1h-8zM56 14h3v1h-3zM64 14h7v1h-7zM76 14h10v1h-10zM91 14h3v1h-3zM106 14h3v1h-3zM115 14h8v1h-8zM128 14h11v1h-11zM0 15h4v1h-4zM9 15h3v1h-3zM16 15h8v1h-8zM25 15h3v1h-3zM30 15h3v1h-3zM39 15h3v1h-3zM47 15h8v1h-8zM56 15h3v1h-3zM64 15h7v1h-7zM76 15h3v1h-3zM91 15h3v1h-3zM106 15h3v1h-3zM115 15h8v1h-8zM130 15h8v1h-8zM76 16h3v1h-3zM76 17h3v1h-3zM76 18h3v1h-3zM76 19h3v1h-3z";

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
      viewBox="0 0 140 20"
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
        className={showTagline ? "h-9 w-9 shrink-0" : "h-7 w-7 shrink-0"}
      />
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
