// Renders the Ratepage logo (same shapes as public/logo.svg) to PNG files, with no dependencies.
// Run: node scripts/make-icons.mjs
// Outputs in public/: logo-512.png, logo-192.png (emails, manifests) and apple-touch-icon.png (180, full square).
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');

/* ---- shapes in the 64x64 logo coordinate system (identical to logo.svg) ---- */
const bez = (p0, p1, p2, p3, n = 80) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return [u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0],
          u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]];
});
const ARC = bez([24, 32], [24, 24], [30, 20], [39, 21]);   // "M24 32c0-8 6-12 15-11"
const STEM = [[24, 20], [24, 46]];                          // "M24 20v26"
const HALF = 6.5 / 2;                                       // stroke-width 6.5

function distToPolyline(px, py, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)));
  }
  return best;
}
function inRoundRect(x, y, r) {            // 0..64 square, corner radius r
  const cx = Math.min(Math.max(x, r), 64 - r), cy = Math.min(Math.max(y, r), 64 - r);
  return Math.hypot(x - cx, y - cy) <= r;
}
const lerp = (a, b, t) => a + (b - a) * t;
const C1 = [0x7A, 0x5C, 0xFF], C2 = [0x45, 0x27, 0xD6];

/** colour of the logo at (x, y) in 0..64 space: [r, g, b, a] with a in 0..1 */
function sample(x, y, fullSquare) {
  if (!fullSquare && !inRoundRect(x, y, 18)) return [0, 0, 0, 0];
  const t = Math.min(1, Math.max(0, (x + y) / 128));
  let c = [lerp(C1[0], C2[0], t), lerp(C1[1], C2[1], t), lerp(C1[2], C2[2], t)];
  if (distToPolyline(x, y, STEM) <= HALF || distToPolyline(x, y, ARC) <= HALF) c = [255, 255, 255];
  if (Math.hypot(x - 43.5, y - 43.5) <= 5.5) c = [0xFF, 0xD8, 0x4D];
  return [...c, 1];
}

/* ---- rasteriser with 4x4 supersampling ---- */
function render(size, fullSquare) {
  const SS = 4, buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const [cr, cg, cb, ca] = sample(((px + (sx + .5) / SS) / size) * 64, ((py + (sy + .5) / SS) / size) * 64, fullSquare);
          r += cr * ca; g += cg * ca; b += cb * ca; a += ca;
        }
      }
      const n = SS * SS, o = (py * size + px) * 4;
      buf[o] = a ? Math.round(r / a) : 0; buf[o + 1] = a ? Math.round(g / a) : 0; buf[o + 2] = a ? Math.round(b / a) : 0;
      buf[o + 3] = Math.round((a / n) * 255);
    }
  }
  return buf;
}

/* ---- minimal PNG encoder ---- */
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = buf => { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

for (const [file, size, full] of [['logo-512.png', 512, false], ['logo-192.png', 192, false], ['apple-touch-icon.png', 180, true]]) {
  writeFileSync(path.join(OUT, file), png(size, render(size, full)));
  console.log('wrote', file, `${size}x${size}`);
}
