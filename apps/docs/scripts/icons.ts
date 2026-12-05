// Draws the favicons and the social card (og.png) in public/ from the mark in
// src/components/brand/mark.ts. Run it with `bun run icons` after changing the logo.
// Local development serves the muted variant straight from that module, so it has no file here.
import { deflateSync } from "node:zlib";
import { logoShapes, logoSvg, TILE, type Shape } from "../src/components/brand/mark";

const publicDir = new URL("../public/", import.meta.url);

/** Samples per pixel along each axis, for anti-aliased edges. */
const SUPERSAMPLE = 8;

function covers(shape: Shape, x: number, y: number): boolean {
  if (shape.kind === "capsule") {
    // Within r of the nearest point on the segment.
    const { x1, y1, x2, y2, r } = shape;
    const length2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    const t = length2
      ? Math.min(Math.max(((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / length2, 0), 1)
      : 0;
    return (x - (x1 + t * (x2 - x1))) ** 2 + (y - (y1 + t * (y2 - y1))) ** 2 <= r * r;
  }
  const halfW = shape.width / 2;
  const halfH = shape.height / 2;
  const dx = Math.abs(x - (shape.x + halfW));
  const dy = Math.abs(y - (shape.y + halfH));
  if (dx > halfW || dy > halfH) return false;
  const cornerX = Math.max(dx - (halfW - shape.radius), 0);
  const cornerY = Math.max(dy - (halfH - shape.radius), 0);
  return cornerX * cornerX + cornerY * cornerY <= shape.radius * shape.radius;
}

/** The box a shape stays inside. */
function bounds(shape: Shape) {
  if (shape.kind === "rect") return shape;
  const { x1, y1, x2, y2, r } = shape;
  const x = Math.min(x1, x2) - r;
  const y = Math.min(y1, y2) - r;
  return { x, y, width: Math.max(x1, x2) + r - x, height: Math.max(y1, y2) + r - y };
}

/** Which part of the logo's coordinate space the image shows: its top-left corner and scale. */
interface View {
  x: number;
  y: number;
  unitsPerPixel: number;
}

/** RGBA pixels, painted shape by shape with source-over. By default the tile fills the width. */
function rasterize(
  shapes: Shape[],
  width: number,
  height: number,
  view: View = { x: 0, y: 0, unitsPerPixel: TILE / width },
): Uint8Array {
  const pixels = new Uint8Array(width * height * 4);
  const scale = view.unitsPerPixel;
  const samples = SUPERSAMPLE * SUPERSAMPLE;
  const boxes = shapes.map((shape) => ({ shape, box: bounds(shape) }));
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      // Only shapes that reach into this pixel can cover its samples.
      const left = view.x + px * scale;
      const top = view.y + py * scale;
      const hits = boxes
        .filter(
          ({ box }) =>
            box.x < left + scale &&
            box.x + box.width > left &&
            box.y < top + scale &&
            box.y + box.height > top,
        )
        .map(({ shape }) => shape);
      // Premultiplied sums over the samples.
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const x = view.x + (px + (sx + 0.5) / SUPERSAMPLE) * scale;
          const y = view.y + (py + (sy + 0.5) / SUPERSAMPLE) * scale;
          let sr = 0;
          let sg = 0;
          let sb = 0;
          let sa = 0;
          for (const shape of hits) {
            if (!covers(shape, x, y)) continue;
            const [cr, cg, cb, ca] = shape.fill;
            sr = cr * ca + sr * (1 - ca);
            sg = cg * ca + sg * (1 - ca);
            sb = cb * ca + sb * (1 - ca);
            sa = ca + sa * (1 - ca);
          }
          r += sr;
          g += sg;
          b += sb;
          a += sa;
        }
      }
      const i = (py * width + px) * 4;
      pixels[i] = a ? Math.round(r / a) : 0;
      pixels[i + 1] = a ? Math.round(g / a) : 0;
      pixels[i + 2] = a ? Math.round(b / a) : 0;
      pixels[i + 3] = Math.round((a / samples) * 255);
    }
  }
  return pixels;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function png(pixels: Uint8Array, width: number, height: number): Uint8Array {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA, no interlace
  // Each row starts with filter type 0 (none).
  const stride = width * 4;
  const rows = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    rows.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  return Buffer.concat([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", new Uint8Array()),
  ]);
}

/** An .ico holding one PNG per size. */
function ico(images: { size: number; data: Uint8Array }[]): Uint8Array {
  const header = new Uint8Array(6 + images.length * 16);
  const view = new DataView(header.buffer);
  view.setUint16(2, 1, true); // icon
  view.setUint16(4, images.length, true);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const entry = 6 + index * 16;
    view.setUint8(entry, size % 256);
    view.setUint8(entry + 1, size % 256);
    view.setUint16(entry + 4, 1, true); // colour planes
    view.setUint16(entry + 6, 32, true); // bits per pixel
    view.setUint32(entry + 8, data.length, true);
    view.setUint32(entry + 12, offset, true);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

const pngOf = (shapes: Shape[], size: number) => png(rasterize(shapes, size, size), size, size);

await Bun.write(new URL("favicon.svg", publicDir), `${logoSvg("brand")}\n`);
await Bun.write(
  new URL("favicon.ico", publicDir),
  ico([16, 32, 48].map((size) => ({ size, data: pngOf(logoShapes("brand"), size) }))),
);
// iOS rounds the corners itself and turns transparency black, so this one fills the square.
await Bun.write(
  new URL("apple-touch-icon.png", publicDir),
  pngOf(logoShapes("brand", { bleed: true }), 180),
);

// The social card for link previews: the mark large in the middle, on the tile's colour
// stretched to fill the card.
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const [tile, ...mark] = logoShapes("brand", { bleed: true });
if (tile?.kind !== "rect") throw new Error("logoShapes() starts with the tile");
const boxes = mark.map(bounds);
const markTop = Math.min(...boxes.map((box) => box.y));
const markBottom = Math.max(...boxes.map((box) => box.y + box.height));
const markLeft = Math.min(...boxes.map((box) => box.x));
const markRight = Math.max(...boxes.map((box) => box.x + box.width));
/** The mark takes 55% of the card's height, centred on its own box rather than the tile. */
const ogScale = (markBottom - markTop) / (OG_HEIGHT * 0.55);
const ogView: View = {
  x: (markLeft + markRight) / 2 - (OG_WIDTH / 2) * ogScale,
  y: (markTop + markBottom) / 2 - (OG_HEIGHT / 2) * ogScale,
  unitsPerPixel: ogScale,
};
const card: Shape = {
  ...tile,
  x: ogView.x,
  y: ogView.y,
  width: OG_WIDTH * ogScale,
  height: OG_HEIGHT * ogScale,
};
await Bun.write(
  new URL("og.png", publicDir),
  png(rasterize([card, ...mark], OG_WIDTH, OG_HEIGHT, ogView), OG_WIDTH, OG_HEIGHT),
);
console.log("Wrote favicon.svg, favicon.ico, apple-touch-icon.png and og.png");
