import { Check, X } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import type { BlogCoverName } from "@/lib/blog";

/**
 * Covers drawn in code, for a post's `cover` frontmatter. Each fills BlogCover's 16:10 frame,
 * in the theme's colours, in the homepage illustrations' style.
 */
export const blogCovers: Record<BlogCoverName, ComponentType> = {
  rewire: RewireCover,
  build: BuildCover,
};

/**
 * The drawing's canvas: 640 by 400, the cover's 16:10, scaled to fill it. About 0.8 of a pixel per
 * unit when the featured post sits next to its cover, so 14 units of text come out near 11px.
 */
function CoverSvg({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 640 400"
      aria-hidden="true"
      className="absolute inset-0 size-full select-none"
      fontFamily="inherit"
    >
      {children}
    </svg>
  );
}

/*
 * City blocks of uneven sizes behind a drawing, the streets the gaps between them: a faint street
 * plan, fading out towards the cover's edges. In the canvas's own units, so it scales with the
 * drawing.
 */
const columns = [0, 64, 150, 236, 300, 392, 470, 556, 640];
const rows = [0, 58, 128, 196, 262, 332, 400];
const STREET = 12;

const blocks = rows.slice(0, -1).flatMap((top, row) =>
  columns.slice(0, -1).map((left, column) => ({
    key: `${row}-${column}`,
    x: left + STREET / 2,
    y: top + STREET / 2,
    width: columns[column + 1]! - left - STREET,
    height: rows[row + 1]! - top - STREET,
  })),
);

function StreetBlocks() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
      style={{ maskImage: "radial-gradient(ellipse at center, black 35%, transparent 85%)" }}
    >
      {blocks.map((block) => (
        <rect
          key={block.key}
          x={block.x}
          y={block.y}
          width={block.width}
          height={block.height}
          rx="4"
          fill="none"
          className="stroke-fd-muted-foreground/18"
        />
      ))}
      {/* One street across the grain, drawn in the card's colour over the blocks. */}
      <path
        d="M-20 352 L660 92"
        fill="none"
        strokeWidth={STREET + 2}
        strokeLinecap="round"
        className="stroke-fd-card"
      />
    </svg>
  );
}

/*
 * The DAWA post's cover: the address field's line to DAWA is cut, and a new one runs to KDS
 * Adressevælger. Drawn like the routing diagram on the homepage: pills with a host and what it
 * is.
 */
const field = { x: 40, y: 176, width: 250, height: 52 };
const out = { x: field.x + field.width, y: field.y + field.height / 2 };
const pill = { x: 372, width: 236, height: 68 };
const dawaY = 128;
const kdsY = 276;
/** Where the curves bend: halfway between the field and the pills. */
const bendX = (out.x + pill.x) / 2;

/** From the field out to a pill, the curve the routing diagram uses. */
const route = (y: number) => `M${out.x} ${out.y} C${bendX} ${out.y} ${bendX} ${y} ${pill.x} ${y}`;

/** The cut, halfway along the old line. */
const cut = { x: bendX, y: (out.y + dawaY) / 2 };

function RewireCover() {
  return (
    <>
      <StreetBlocks />
      <CoverSvg>
        {/* The field, filled in. */}
        <text
          x={field.x + 2}
          y={field.y - 12}
          fontSize="15"
          fontWeight="500"
          className="fill-fd-foreground"
        >
          Adresse
        </text>
        <rect
          x={field.x}
          y={field.y}
          width={field.width}
          height={field.height}
          rx="10"
          strokeWidth="2"
          className="fill-fd-background stroke-fd-primary"
        />
        <text x={field.x + 16} y={field.y + 32} fontSize="16" className="fill-fd-foreground">
          Vesterbrogade 28, 1. th
        </text>
        <Check
          x={field.x + field.width - 32}
          y={field.y + 17}
          width="18"
          height="18"
          strokeWidth={2.5}
          className="text-fd-primary"
        />

        {/* The old line, cut where it used to reach DAWA. */}
        <path
          d={route(dawaY)}
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="4 6"
          className="stroke-fd-muted-foreground/60"
        />
        <circle
          cx={cut.x}
          cy={cut.y}
          r="12"
          strokeWidth="1.5"
          className="fill-fd-card stroke-fd-border"
        />
        <X
          x={cut.x - 7}
          y={cut.y - 7}
          width="14"
          height="14"
          strokeWidth={2.5}
          className="text-fd-muted-foreground"
        />

        {/* The new one, to KDS. */}
        <path d={route(kdsY)} fill="none" strokeWidth="2.5" className="stroke-fd-primary" />
        <circle cx={out.x} cy={out.y} r="4" className="fill-fd-primary" />

        {/* DAWA: closed, faded. */}
        <g opacity="0.75">
          <rect
            x={pill.x}
            y={dawaY - pill.height / 2}
            width={pill.width}
            height={pill.height}
            rx="12"
            strokeWidth="1.5"
            strokeDasharray="5 5"
            className="fill-fd-background stroke-fd-muted-foreground/60"
          />
          <text
            x={pill.x + 18}
            y={dawaY - 6}
            fontSize="14"
            className="fill-fd-muted-foreground font-mono"
          >
            api.dataforsyningen.dk
          </text>
          <circle cx={pill.x + 22} cy={dawaY + 15} r="4" className="fill-red-500" />
          <text x={pill.x + 33} y={dawaY + 20} fontSize="14" className="fill-fd-muted-foreground">
            DAWA, lukket 1. okt. 2026
          </text>
        </g>

        {/* KDS: where the field gets its addresses now. */}
        <rect
          x={pill.x}
          y={kdsY - pill.height / 2}
          width={pill.width}
          height={pill.height}
          rx="12"
          strokeWidth="2"
          className="fill-fd-accent stroke-fd-primary"
        />
        <text
          x={pill.x + 18}
          y={kdsY - 6}
          fontSize="14"
          className="fill-fd-accent-foreground font-mono"
        >
          adressevaelger.dk
        </text>
        <circle cx={pill.x + 22} cy={kdsY + 15} r="4" className="fill-emerald-500" />
        <text
          x={pill.x + 33}
          y={kdsY + 20}
          fontSize="14"
          fontWeight="500"
          className="fill-fd-accent-foreground"
        >
          KDS Adressevælger
        </text>
      </CoverSvg>
    </>
  );
}

/*
 * The React post's cover: the first version of the field in code, and the field it renders, with
 * suggestions from KDS while you type. A line runs from the code's `<input>` to the field.
 */
const MONO = 12;
/** A monospace character's width at MONO. */
const CHAR = MONO * 0.6;

const editor = { x: 32, y: 72, width: 268, height: 248, header: 38 };
const codeX = editor.x + 16;
const LINE = 22;
const firstLine = editor.y + editor.header + 26;

type Token = string | { keyword: string } | { string: string };
/** A line of code, or bars, in characters, for code the drawing leaves out. */
type CodeLine = { indent: number } & ({ tokens: Token[] } | { bars: number[] });

const code: CodeLine[] = [
  { indent: 0, tokens: [{ keyword: "function" }, " AddressField() {"] },
  { indent: 2, bars: [5, 6, 3, 14] },
  { indent: 2, tokens: ["useEffect(() => {"] },
  { indent: 4, tokens: ["fetch(", { string: '"adressevaelger.dk/…"' }, ")"] },
  { indent: 4, bars: [4, 15] },
  { indent: 2, tokens: ["}, [text]);"] },
  { indent: 2, tokens: [{ keyword: "return" }, " <input value={text} />;"] },
  { indent: 0, tokens: ["}"] },
];
/** The line with `<input>`, where the line to the field starts. */
const inputLine = code.findIndex(
  (line) => "tokens" in line && line.tokens.some((token) => token === " <input value={text} />;"),
);

const input = { x: 352, y: 118, width: 256, height: 48 };
const list = { x: input.x, y: input.y + input.height + 10, width: input.width, row: 34 };
const suggestions = ["1620 København V", "1800 Frederiksberg C", "3250 Gilleleje"];

const from = { x: editor.x + editor.width, y: firstLine + inputLine * LINE - 4 };
const to = { x: input.x, y: input.y + input.height / 2 };
const bend = (from.x + to.x) / 2;

function CodeToken({ token }: { token: Token }) {
  if (typeof token === "string") return <tspan>{token}</tspan>;
  if ("keyword" in token) return <tspan className="fill-fd-primary">{token.keyword}</tspan>;
  return <tspan className="fill-fd-muted-foreground">{token.string}</tspan>;
}

function BuildCover() {
  return (
    <>
      <StreetBlocks />
      <CoverSvg>
        {/* The editor, with the first version of AddressField.tsx. */}
        <rect
          x={editor.x}
          y={editor.y}
          width={editor.width}
          height={editor.height}
          rx="12"
          strokeWidth="1.5"
          className="fill-fd-background stroke-fd-border"
        />
        <text
          x={codeX}
          y={editor.y + 24}
          fontSize={MONO}
          className="fill-fd-muted-foreground font-mono"
        >
          AddressField.tsx
        </text>
        <line
          x1={editor.x}
          x2={editor.x + editor.width}
          y1={editor.y + editor.header}
          y2={editor.y + editor.header}
          strokeWidth="1.5"
          className="stroke-fd-border"
        />
        {code.map((line, index) => {
          const x = codeX + line.indent * CHAR;
          const y = firstLine + index * LINE;
          if ("tokens" in line) {
            return (
              <text
                key={index}
                x={x}
                y={y}
                fontSize={MONO}
                className="fill-fd-foreground font-mono"
              >
                {line.tokens.map((token, at) => (
                  <CodeToken key={at} token={token} />
                ))}
              </text>
            );
          }
          let left = x;
          return (
            <g key={index}>
              {line.bars.map((length, at) => {
                const bar = (
                  <rect
                    key={at}
                    x={left}
                    y={y - 8}
                    width={length * CHAR}
                    height="7"
                    rx="3.5"
                    className="fill-fd-muted-foreground/25"
                  />
                );
                left += (length + 1) * CHAR;
                return bar;
              })}
            </g>
          );
        })}

        {/* From the code's <input> to the field it renders. */}
        <path
          d={`M${from.x} ${from.y} C${bend} ${from.y} ${bend} ${to.y} ${to.x} ${to.y}`}
          fill="none"
          strokeWidth="2.5"
          className="stroke-fd-primary"
        />
        <circle cx={from.x} cy={from.y} r="4" className="fill-fd-primary" />

        {/* The field, focused, with "Vesterbrog" typed. */}
        <text
          x={input.x + 2}
          y={input.y - 12}
          fontSize="15"
          fontWeight="500"
          className="fill-fd-foreground"
        >
          Adresse
        </text>
        <rect
          x={input.x}
          y={input.y}
          width={input.width}
          height={input.height}
          rx="10"
          strokeWidth="6"
          className="fill-none stroke-fd-ring/20"
        />
        <rect
          x={input.x}
          y={input.y}
          width={input.width}
          height={input.height}
          rx="10"
          strokeWidth="1.5"
          className="fill-fd-background stroke-fd-ring/70"
        />
        <text x={input.x + 16} y={input.y + 30} fontSize="16" className="fill-fd-foreground">
          Vesterbrog
          <tspan dx="1" fontWeight="300" className="fill-fd-primary">
            |
          </tspan>
        </text>

        {/* Its suggestions, the first highlighted. */}
        <rect
          x={list.x}
          y={list.y}
          width={list.width}
          height={suggestions.length * list.row + 8}
          rx="10"
          strokeWidth="1.5"
          className="fill-fd-popover stroke-fd-border"
        />
        {suggestions.map((place, index) => {
          const top = list.y + 4 + index * list.row;
          const highlighted = index === 0;
          return (
            <g key={place}>
              {highlighted && (
                <rect
                  x={list.x + 4}
                  y={top}
                  width={list.width - 8}
                  height={list.row - 2}
                  rx="6"
                  className="fill-fd-accent"
                />
              )}
              <text
                x={list.x + 14}
                y={top + 21}
                fontSize="13"
                className={highlighted ? "fill-fd-accent-foreground" : "fill-fd-foreground"}
              >
                Vesterbrogade
              </text>
              <text
                x={list.x + list.width - 14}
                y={top + 21}
                fontSize="12"
                textAnchor="end"
                className="fill-fd-muted-foreground"
              >
                {place}
              </text>
            </g>
          );
        })}
      </CoverSvg>
    </>
  );
}
