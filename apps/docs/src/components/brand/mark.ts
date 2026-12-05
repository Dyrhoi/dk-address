/**
 * The dk-address mark: Denmark in two strokes, Jutland bending north-east to Skagen and Zealand
 * as a dot. The favicons put it on a near-black tile; the nav shows it bare, in the primary colour.
 * It's drawn on a 32-unit tile where 2 units are a pixel at 16 px, so the stem's edges land on
 * whole pixels in the smallest favicon. Edit it here, then run `bun run icons` in apps/docs to
 * redraw the favicons and the social card in public/.
 */
export const TILE = 32;
const TILE_RADIUS = 7;

/** A line with round ends, `r` from its centre line to its edge. With no length, it's a dot. */
export interface Capsule {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  r: number;
}

/** Jutland, up the west coast and bending north-east to Skagen, then Zealand. */
export const MARK: readonly Capsule[] = [
  { x1: 9, y1: 23, x2: 9, y2: 15, r: 3 },
  { x1: 9, y1: 15, x2: 16, y2: 8, r: 3 },
  { x1: 21, y1: 21, x2: 21, y2: 21, r: 5 },
];

/** A square around the mark, for showing it without the tile. */
export const MARK_VIEW_BOX = "4 4 24 24";

/** `brand` on the live site; `muted` in local development, to tell the tabs apart. */
export type LogoVariant = "brand" | "muted";

/** An sRGB colour with alpha, 0–255 and 0–1. */
export type Rgba = readonly [r: number, g: number, b: number, a: number];

/** What the favicons are painted from, in order: the tile, then the mark. */
export type Shape =
  | {
      kind: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      radius: number;
      fill: Rgba;
    }
  | (Capsule & { kind: "capsule"; fill: Rgba });

// Near-black, like the dark theme's surfaces.
const TILE_FILL: Rgba = [24, 24, 27, 1];
const markFills: Record<LogoVariant, Rgba> = {
  // Between the light and dark themes' primary: bright enough to carry on the near-black tile.
  brand: [121, 90, 246, 1],
  // Grey, so a local tab never passes for the live site.
  muted: [113, 113, 122, 1],
};

/** `bleed` fills the square edge to edge, for icons the platform rounds itself (Apple touch icons). */
export function logoShapes(variant: LogoVariant, { bleed = false } = {}): Shape[] {
  return [
    {
      kind: "rect",
      x: 0,
      y: 0,
      width: TILE,
      height: TILE,
      radius: bleed ? 0 : TILE_RADIUS,
      fill: TILE_FILL,
    },
    ...MARK.map((capsule) => ({ kind: "capsule" as const, ...capsule, fill: markFills[variant] })),
  ];
}

export function cssColor([r, g, b, a]: Rgba): string {
  return a === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${a})`;
}

/** A capsule as SVG: a dot, or a line with round caps. */
export function capsuleSvg({ x1, y1, x2, y2, r }: Capsule, paint: string): string {
  return x1 === x2 && y1 === y2
    ? `<circle cx="${x1}" cy="${y1}" r="${r}" fill="${paint}"/>`
    : `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${paint}" stroke-width="${2 * r}" stroke-linecap="round"/>`;
}

/** The mark on its tile as a standalone SVG document, for favicons. */
export function logoSvg(variant: LogoVariant, options?: { bleed?: boolean }): string {
  const shapes = logoShapes(variant, options)
    .map((shape) =>
      shape.kind === "rect"
        ? `<rect x="${shape.x}" y="${shape.y}" width="${shape.width}" height="${shape.height}" rx="${shape.radius}" fill="${cssColor(shape.fill)}"/>`
        : capsuleSvg(shape, cssColor(shape.fill)),
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TILE} ${TILE}">${shapes}</svg>`;
}
