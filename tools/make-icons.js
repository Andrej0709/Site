// Renders the site's "C" mark (same shapes as files/favicon.svg) to PNG/ICO files
// with no dependencies. Run: node tools/make-icons.js
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const OUT = new URL('../files/', import.meta.url);
const BG = [12, 12, 12], FG = [245, 245, 245], ACC = [124, 199, 255];

const roundRect = (x, y, x0, y0, w, h, r) => {
  const cx = Math.max(x0 + r, Math.min(x, x0 + w - r)), cy = Math.max(y0 + r, Math.min(y, y0 + h - r));
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r && x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h;
};
const segDist = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
// Arc "M39.6 42.6 A15 15 0 1 1 39.6 21.4": centre (28.99, 32), r 15, gap on the right between the end points.
const CX = 39.6 - Math.sqrt(225 - 10.6 ** 2), CY = 32, R = 15, HALF = 8.5 / 2;
const endA = Math.atan2(42.6 - CY, 39.6 - CX);
function arcHit(x, y) {
  const a = Math.atan2(y - CY, x - CX);
  if (Math.abs(a) >= endA) return Math.abs(Math.hypot(x - CX, y - CY) - R) <= HALF;
  return Math.hypot(x - 39.6, y - 42.6) <= HALF || Math.hypot(x - 39.6, y - 21.4) <= HALF;
}

function color(x, y, square) {
  if (!square && !roundRect(x, y, 0, 0, 64, 64, 14)) return null;
  if (roundRect(x, y, 45, 9, 10, 10, 3)) return ACC;
  if (segDist(x, y, 50, 18, 50, 50) <= 2) return ACC;
  if (arcHit(x, y)) return FG;
  return BG;
}

function render(size, square = false) {
  const px = Buffer.alloc(size * size * 4), S = 6;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
      const c = color(((i + (sx + 0.5) / S) / size) * 64, ((j + (sy + 0.5) / S) / size) * 64, square);
      if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
    }
    const o = (j * size + i) * 4;
    if (a) { px[o] = r / a; px[o + 1] = g / a; px[o + 2] = b / a; px[o + 3] = (a / (S * S)) * 255; }
  }
  return png(size, px);
}

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const v of buf) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function png(size, px) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function ico(images) { // [ [size, pngBuffer], ... ]
  const head = Buffer.alloc(6 + 16 * images.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let off = head.length;
  images.forEach(([s, buf], k) => {
    const e = 6 + 16 * k; head[e] = s % 256; head[e + 1] = s % 256; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(buf.length, e + 8); head.writeUInt32LE(off, e + 12); off += buf.length;
  });
  return Buffer.concat([head, ...images.map((x) => x[1])]);
}

writeFileSync(new URL('favicon.ico', OUT), ico([16, 32, 48].map((s) => [s, render(s)])));
writeFileSync(new URL('favicon-96.png', OUT), render(96));
writeFileSync(new URL('icon-192.png', OUT), render(192));
writeFileSync(new URL('icon-512.png', OUT), render(512));
writeFileSync(new URL('apple-touch-icon.png', OUT), render(180, true)); // iOS rounds the corners itself
console.log('icons written');
