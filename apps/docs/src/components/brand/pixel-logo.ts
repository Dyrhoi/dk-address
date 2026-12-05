/**
 * The dk-address mark: Denmark drawn in pixels on a rounded tile. `#` is land, `.` is sea;
 * Bornholm doesn't fit at this size. Edit the grid here, then run `bun run icons` in
 * apps/docs to redraw the favicons in public/.
 */
const DENMARK = `
...#..
..##..
###...
###...
##..##
##.###
.##.#.
`
  .trim()
  .split("\n");

export const TILE = 32;
const TILE_RADIUS = 7;
const PITCH = 4;
const CELL = 3;
const CELL_RADIUS = 0.75;
/** The grid sits in the middle of the tile. */
const ORIGIN_X = (TILE - (DENMARK[0]!.length * PITCH - (PITCH - CELL))) / 2;
const ORIGIN_Y = (TILE - (DENMARK.length * PITCH - (PITCH - CELL))) / 2;

/** `brand` on the live site; `muted` in local development, to tell the tabs apart. */
export type LogoVariant = "brand" | "muted";

/** An sRGB colour with alpha, 0–255 and 0–1. */
export type Rgba = readonly [r: number, g: number, b: number, a: number];

export interface LogoRect {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  fill: Rgba;
}

// White, like the light theme's --color-fd-primary-foreground.
const LAND: Rgba = [255, 255, 255, 1];
const SEA: Rgba = [255, 255, 255, 0.2];
const tiles: Record<LogoVariant, Rgba> = {
  // The light theme's --color-fd-primary, hsl(252, 72%, 56%).
  brand: [94, 62, 224, 1],
  // A neutral near-black, like the dark theme's surfaces.
  muted: [44, 44, 48, 1],
};

/**
 * The mark as rounded rectangles, painted in order: the tile, then a pixel per cell.
 * `bleed` fills the square edge to edge, for icons the platform rounds itself (Apple touch icons).
 */
export function logoRects(variant: LogoVariant, { bleed = false } = {}): LogoRect[] {
  const tile: LogoRect = {
    x: 0,
    y: 0,
    width: TILE,
    height: TILE,
    radius: bleed ? 0 : TILE_RADIUS,
    fill: tiles[variant],
  };
  const cells = DENMARK.flatMap((line, row) =>
    [...line].map((cell, col) => ({
      x: ORIGIN_X + col * PITCH,
      y: ORIGIN_Y + row * PITCH,
      width: CELL,
      height: CELL,
      radius: CELL_RADIUS,
      fill: cell === "#" ? LAND : SEA,
    })),
  );
  return [tile, ...cells];
}

export function cssColor([r, g, b, a]: Rgba): string {
  return a === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${a})`;
}

/** The mark as a standalone SVG document, for favicons. */
export function logoSvg(variant: LogoVariant, options?: { bleed?: boolean }): string {
  const rects = logoRects(variant, options)
    .map(
      (rect) =>
        `<rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="${rect.height}" rx="${rect.radius}" fill="${cssColor(rect.fill)}"/>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TILE} ${TILE}">${rects}</svg>`;
}
