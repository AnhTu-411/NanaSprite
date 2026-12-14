// Wordmark pixel grids: '#' = filled pixel, '.' = empty space.
// Edit any letter's rows or `gapAfter` (spacing to next letter) freely;
// viewBox width and height adjust automatically.
interface WordmarkLetter {
  label: string;
  gapAfter: number;
  grid: readonly string[];
}

const WORDMARK_LETTERS: readonly WordmarkLetter[] = [
  {
    label: "N",
    gapAfter: 2,
    grid: [
      "###.....####",
      "###.....####",
      "###.....####",
      "####....####",
      "#####...####",
      "######..####",
      "#######.####",
      "############",
      "############",
      "####.#######",
      "####..######",
      "####...#####",
      "####....####",
      "####.....###",
      "####.....###",
      "####.....###",
      "............",
      "............",
      "............",
      "............",
    ],
  },
  {
    label: "a (1)",
    gapAfter: 2,
    grid: [
      "..............",
      "..............",
      "..............",
      "..............",
      "..########....",
      "..########....",
      "############..",
      "###......###..",
      "###......###..",
      "###......###..",
      "###......###..",
      "###......###..",
      "##############",
      "##############",
      "..########.###",
      "..########.###",
      "..............",
      "..............",
      "..............",
      "..............",
    ],
  },
  {
    label: "n",
    gapAfter: 3,
    grid: [
      "............",
      "............",
      "............",
      "............",
      "##########..",
      "##########..",
      "############",
      "###......###",
      "###......###",
      "###......###",
      "###......###",
      "###......###",
      "###......###",
      "###......###",
      "###......###",
      "###......###",
      "............",
      "............",
      "............",
      "............",
    ],
  },
  {
    label: "a (2)",
    gapAfter: 3,
    grid: [
      "..............",
      "..............",
      "..............",
      "..............",
      "..########....",
      "..########....",
      "############..",
      "###......###..",
      "###......###..",
      "###......###..",
      "###......###..",
      "###......###..",
      "##############",
      "##############",
      "..########.###",
      "..########.###",
      "..............",
      "..............",
      "..............",
      "..............",
    ],
  },
  {
    label: "S",
    gapAfter: 3,
    grid: [
      "..#######..",
      "..#######..",
      "###########",
      "###.....###",
      "###.....###",
      "###........",
      "#########..",
      "..#######..",
      "..#########",
      "........###",
      "###.....###",
      "###.....###",
      "###########",
      "###########",
      "..#######..",
      "..#######..",
      "...........",
      "...........",
      "...........",
      "...........",
    ],
  },
  {
    label: "p",
    gapAfter: 3,
    grid: [
      "............",
      "............",
      "............",
      "............",
      "..########..",
      "..########..",
      "############",
      "####.....###",
      "####.....###",
      "####.....###",
      "####.....###",
      "####.....###",
      "############",
      "############",
      "##########..",
      "###.........",
      "###.........",
      "###.........",
      "###.........",
      "###.........",
    ],
  },
  {
    label: "r",
    gapAfter: 3,
    grid: [
      "............",
      "............",
      "............",
      "............",
      "..########..",
      "..########..",
      "############",
      "###......###",
      "###......###",
      "###......###",
      "###.........",
      "###.........",
      "###.........",
      "###.........",
      "###.........",
      "###.........",
      "............",
      "............",
      "............",
      "............",
    ],
  },
  {
    label: "i",
    gapAfter: 2,
    grid: [
      "###",
      "###",
      "###",
      "...",
      "###",
      "###",
      "###",
      "###",
      "###",
      "###",
      "###",
      "###",
      "###",
      "###",
      "###",
      "###",
      "...",
      "...",
      "...",
      "...",
    ],
  },
  {
    label: "t",
    gapAfter: 3,
    grid: [
      "..###.........",
      "..###.........",
      "..###.........",
      "..###.........",
      "############..",
      "############..",
      "############..",
      "..###.........",
      "..###.........",
      "..###.........",
      "..###......###",
      "..###......###",
      "..############",
      "..############",
      "....########..",
      "....########..",
      "..............",
      "..............",
      "..............",
      "..............",
    ],
  },
  {
    label: "e",
    gapAfter: 0,
    grid: [
      "...........",
      "...........",
      "...........",
      "...#####...",
      ".#########.",
      ".##########",
      "###.....###",
      "###.....###",
      "###########",
      "###########",
      "##########.",
      "###........",
      "###......##",
      "###########",
      "###########",
      "..########.",
      "...........",
      "...........",
      "...........",
      "...........",
    ],
  },
];

const WORDMARK_RECTS: Array<{ x: number; y: number; w: number }> = [];
let wordmarkCursorX = 0;
let wordmarkHeight = 0;

for (const letter of WORDMARK_LETTERS) {
  const letterWidth = Math.max(0, ...letter.grid.map((r) => r.length));
  if (letter.grid.length > wordmarkHeight) {
    wordmarkHeight = letter.grid.length;
  }

  letter.grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] === "#") {
        let end = x + 1;
        while (end < row.length && row[end] === "#") {
          end++;
        }
        WORDMARK_RECTS.push({ x: wordmarkCursorX + x, y, w: end - x });
        x = end;
      } else {
        x++;
      }
    }
  });

  wordmarkCursorX += letterWidth + letter.gapAfter;
}

const WORDMARK_WIDTH = wordmarkCursorX;
const WORDMARK_HEIGHT = wordmarkHeight;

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
  className = "h-5 w-auto",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${WORDMARK_WIDTH} ${WORDMARK_HEIGHT}`}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {WORDMARK_RECTS.map((rect, idx) => (
        <rect key={idx} x={rect.x} y={rect.y} width={rect.w} height={1} />
      ))}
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
          className={`${showTagline ? "h-[22px]" : "h-[20px]"} w-auto ${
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
