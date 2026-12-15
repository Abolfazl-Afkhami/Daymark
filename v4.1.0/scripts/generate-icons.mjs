/**
 * Pure Node.js generator for crisp Daymark v4.1.0 cross-platform Tauri icons:
 *   - 32x32.png, 128x128.png, 128x128@2x.png (256x256), icon.png (512x512)
 *   - icon.ico (Windows multi-size: 16, 32, 48, 64, 128, 256)
 *   - icon.icns (macOS Apple Icon Image: ic07=128, ic08=256, ic09=512)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = path.resolve(__dirname, '../src-tauri/icons');

// CRC32 table for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Signed distance to a rounded box centered at (0,0) with half-extents (bx, by) and radius r
function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// Signed distance to a segment from (ax,ay) to (bx,by)
function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

// Render Daymark v4 emblem: deep cobalt-indigo rounded squircle with luminous sundial/D arc & progress mark
function renderDaymarkIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const aa = 1.6 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1; // [-1, 1]
      const v = ((y + 0.5) / size) * 2 - 1;

      const dBg = sdRoundedBox(u, v, 0.88, 0.88, 0.42);
      const bgAlpha = 1 - smoothstep(-aa, aa, dBg);
      if (bgAlpha <= 0) continue;

      // Rich diagonal cobalt-to-indigo gradient with top highlight glow
      const tGrad = clamp((u * 0.45 + v * 0.55 + 1) * 0.5, 0, 1);
      const glow = Math.exp(-((u + 0.3) * (u + 0.3) + (v + 0.45) * (v + 0.45)) * 2.2);
      let r = 28 + tGrad * 24 + glow * 45;
      let g = 68 + tGrad * 18 + glow * 62;
      let b = 215 + tGrad * 25 + glow * 35;

      // Subtle inner border sheen
      const innerEdge = Math.abs(dBg + 0.035);
      const rim = (1 - smoothstep(0, 0.03, innerEdge)) * 0.22;
      r += rim * 180;
      g += rim * 200;
      b += rim * 255;

      // Geometric "D" + Focus Dial mark
      // Vertical stem of D at x = -0.26, y from -0.44 to 0.44
      const dStem = sdSegment(u, v, -0.26, -0.42, -0.26, 0.42) - 0.115;

      // Curved arc of D (semicircle centered at (-0.18, 0) with radius 0.42, right side)
      const cx = -0.18;
      const dx = u - cx;
      const dy = v;
      const distC = Math.hypot(dx, dy);
      let dArc;
      if (dx >= 0) {
        dArc = Math.abs(distC - 0.42) - 0.115;
      } else {
        const dTop = sdSegment(u, v, -0.26, -0.42, cx, -0.42) - 0.115;
        const dBot = sdSegment(u, v, -0.26, 0.42, cx, 0.42) - 0.115;
        dArc = Math.min(dTop, dBot);
      }

      const dLetter = Math.min(dStem, dArc);
      const letterAlpha = 1 - smoothstep(-aa, aa, dLetter);

      // Luminous emerald/cyan focus dot accent at center-right of D cavity
      const dDot = Math.hypot(u - 0.02, v) - 0.115;
      const dotAlpha = 1 - smoothstep(-aa, aa, dDot);

      // Composite pure white letter
      r = r * (1 - letterAlpha) + 255 * letterAlpha;
      g = g * (1 - letterAlpha) + 255 * letterAlpha;
      b = b * (1 - letterAlpha) + 255 * letterAlpha;

      // Composite vibrant emerald-mint dot (#34D399)
      r = r * (1 - dotAlpha) + 52 * dotAlpha;
      g = g * (1 - dotAlpha) + 211 * dotAlpha;
      b = b * (1 - dotAlpha) + 153 * dotAlpha;

      const idx = (y * size + x) * 4;
      buf[idx] = clamp(Math.round(r), 0, 255);
      buf[idx + 1] = clamp(Math.round(g), 0, 255);
      buf[idx + 2] = clamp(Math.round(b), 0, 255);
      buf[idx + 3] = clamp(Math.round(bgAlpha * 255), 0, 255);
    }
  }

  return encodePng(size, size, buf);
}

function buildIco(pngEntries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = ICO
  header.writeUInt16LE(pngEntries.length, 4);

  const dirEntries = [];
  let offset = 6 + pngEntries.length * 16;

  for (const { size, png } of pngEntries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += png.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngEntries.map((e) => e.png)]);
}

function buildIcns(entries) {
  const chunks = entries.map(({ type, png }) => {
    const hdr = Buffer.alloc(8);
    hdr.write(type, 0, 4, 'ascii');
    hdr.writeUInt32BE(8 + png.length, 4);
    return Buffer.concat([hdr, png]);
  });
  const totalLen = 8 + chunks.reduce((s, c) => s + c.length, 0);
  const fileHdr = Buffer.alloc(8);
  fileHdr.write('icns', 0, 4, 'ascii');
  fileHdr.writeUInt32BE(totalLen, 4);
  return Buffer.concat([fileHdr, ...chunks]);
}

fs.mkdirSync(ICONS_DIR, { recursive: true });

const png16 = renderDaymarkIcon(16);
const png32 = renderDaymarkIcon(32);
const png48 = renderDaymarkIcon(48);
const png64 = renderDaymarkIcon(64);
const png128 = renderDaymarkIcon(128);
const png256 = renderDaymarkIcon(256);
const png512 = renderDaymarkIcon(512);

fs.writeFileSync(path.join(ICONS_DIR, '32x32.png'), png32);
fs.writeFileSync(path.join(ICONS_DIR, '128x128.png'), png128);
fs.writeFileSync(path.join(ICONS_DIR, '128x128@2x.png'), png256);
fs.writeFileSync(path.join(ICONS_DIR, 'icon.png'), png512);

const icoBuf = buildIco([
  { size: 16, png: png16 },
  { size: 32, png: png32 },
  { size: 48, png: png48 },
  { size: 64, png: png64 },
  { size: 128, png: png128 },
  { size: 256, png: png256 },
]);
fs.writeFileSync(path.join(ICONS_DIR, 'icon.ico'), icoBuf);

const icnsBuf = buildIcns([
  { type: 'ic07', png: png128 },
  { type: 'ic08', png: png256 },
  { type: 'ic09', png: png512 },
]);
fs.writeFileSync(path.join(ICONS_DIR, 'icon.icns'), icnsBuf);

console.log('Generated all cross-platform icons in:', ICONS_DIR);
