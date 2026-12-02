import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(import.meta.dirname, '..', 'public');
fs.mkdirSync(publicDir, { recursive: true });

// CRC32 table for valid PNG chunk encoding
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, pixelFn) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      const idx = rowStart + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function mix(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function insideRoundedRect(nx, ny, halfW, halfH, r) {
  const dx = Math.max(Math.abs(nx) - (halfW - r), 0);
  const dy = Math.max(Math.abs(ny) - (halfH - r), 0);
  return Math.hypot(dx, dy) <= r;
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return Math.hypot(px - cx, py - cy);
}

function drawIconPixel(x, y, width, height) {
  const u = (x + 0.5) / width;
  const v = (y + 0.5) / height;

  // Deep azure-to-indigo iOS glass gradient background
  const diag = Math.min(1, Math.max(0, 0.55 * u + 0.45 * v));
  let r = mix(17, 10, diag);
  let g = mix(122, 74, diag);
  let b = mix(255, 210, diag);

  // Subtle top-left glass specular highlight
  const specDist = Math.hypot(u - 0.28, v - 0.22);
  if (specDist < 0.55) {
    const glow = Math.pow(1 - specDist / 0.55, 2) * 0.32;
    r = mix(r, 255, glow);
    g = mix(g, 255, glow);
    b = mix(b, 255, glow);
  }

  // Translucent card sheet in center
  const cx = u - 0.5;
  const cy = v - 0.5;
  if (insideRoundedRect(cx, cy, 0.30, 0.32, 0.08)) {
    r = mix(r, 255, 0.18);
    g = mix(g, 255, 0.18);
    b = mix(b, 255, 0.18);
  }

  // Minimalist Yen / ledger emblem ("¥" formed with clean crisp strokes)
  const stroke = 0.032;
  const dLeftArm = distanceToSegment(u, v, 0.36, 0.31, 0.50, 0.48);
  const dRightArm = distanceToSegment(u, v, 0.64, 0.31, 0.50, 0.48);
  const dStem = distanceToSegment(u, v, 0.50, 0.48, 0.50, 0.70);
  const dBarTop = distanceToSegment(u, v, 0.37, 0.53, 0.63, 0.53);
  const dBarBot = distanceToSegment(u, v, 0.37, 0.61, 0.63, 0.61);

  const minDist = Math.min(dLeftArm, dRightArm, dStem, dBarTop, dBarBot);
  if (minDist < stroke) {
    const alpha = Math.min(1, (stroke - minDist) / 0.012);
    r = mix(r, 255, alpha);
    g = mix(g, 255, alpha);
    b = mix(b, 255, alpha);
  }

  return [r, g, b, 255];
}

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#117AFF" />
      <stop offset="100%" stop-color="#0A4AD2" />
    </linearGradient>
    <radialGradient id="glow" cx="28%" cy="22%" r="55%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)" />
  <rect width="512" height="512" rx="112" fill="url(#glow)" />
  <rect x="102" y="92" width="308" height="328" rx="44" fill="#FFFFFF" fill-opacity="0.18" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="4" />
  <g stroke="#FFFFFF" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M184 158 L256 246 L328 158" />
    <path d="M256 246 L256 360" />
    <path d="M188 272 L324 272" />
    <path d="M188 314 L324 314" />
  </g>
</svg>
`;

fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgContent, 'utf8');
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), encodePng(180, 180, drawIconPixel));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), encodePng(192, 192, drawIconPixel));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), encodePng(512, 512, drawIconPixel));

console.log('Generated favicon.svg, apple-touch-icon.png, pwa-192x192.png, pwa-512x512.png in public/');
