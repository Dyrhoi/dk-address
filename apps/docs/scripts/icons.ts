// Draws the favicons in public/ from the pixel logo in src/components/brand/pixel-logo.ts.
// Run it with `bun run icons` after changing the logo. Local development serves the muted
// variant straight from that module, so it has no file here.
import { deflateSync } from "node:zlib";
import { logoRects, logoSvg, TILE, type LogoRect } from "../src/components/brand/pixel-logo";

const publicDir = new URL("../public/", import.meta.url);

/** Samples per pixel along each axis, for anti-aliased edges. */
const SUPERSAMPLE = 8;

function covers(rect: LogoRect, x: number, y: number): boolean {
  const halfW = rect.width / 2;
  const halfH = rect.height / 2;
  const dx = Math.abs(x - (rect.x + halfW));
  const dy = Math.abs(y - (rect.y + halfH));
  if (dx > halfW || dy > halfH) return false;
  const cornerX = Math.max(dx - (halfW - rect.radius), 0);
  const cornerY = Math.max(dy - (halfH - rect.radius), 0);
  return cornerX * cornerX + cornerY * cornerY <= rect.radius * rect.radius;
}

/** RGBA pixels, `size` square, painted rect by rect with source-over. */
function rasterize(rects: LogoRect[], size: number): Uint8Array {
  const pixels = new Uint8Array(size * size * 4);
  const scale = TILE / size;
  const samples = SUPERSAMPLE * SUPERSAMPLE;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      // Premultiplied sums over the samples.
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const x = (px + (sx + 0.5) / SUPERSAMPLE) * scale;
          const y = (py + (sy + 0.5) / SUPERSAMPLE) * scale;
          let sr = 0;
          let sg = 0;
          let sb = 0;
          let sa = 0;
          for (const rect of rects) {
            if (!covers(rect, x, y)) continue;
            const [cr, cg, cb, ca] = rect.fill;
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
      const i = (py * size + px) * 4;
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

function png(pixels: Uint8Array, size: number): Uint8Array {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, size);
  view.setUint32(4, size);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA, no interlace
  // Each row starts with filter type 0 (none).
  const rows = new Uint8Array(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    rows.set(pixels.subarray(y * size * 4, (y + 1) * size * 4), y * (size * 4 + 1) + 1);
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

const pngOf = (rects: LogoRect[], size: number) => png(rasterize(rects, size), size);

await Bun.write(new URL("favicon.svg", publicDir), `${logoSvg("brand")}\n`);
await Bun.write(
  new URL("favicon.ico", publicDir),
  ico([16, 32, 48].map((size) => ({ size, data: pngOf(logoRects("brand"), size) }))),
);
// iOS rounds the corners itself and turns transparency black, so this one fills the square.
await Bun.write(
  new URL("apple-touch-icon.png", publicDir),
  pngOf(logoRects("brand", { bleed: true }), 180),
);
console.log("Wrote favicon.svg, favicon.ico and apple-touch-icon.png");
