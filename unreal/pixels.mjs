// Small pictures for the minigames, drawn here pixel by pixel: nothing is taken from the game. A picture is drawn small
// and shown four times as large. paint(width, height, draw) -> PNG bytes.
import zlib from 'node:zlib';
const crcTable = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
export function png(width, height, rgba) {
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height); for (let y = 0; y < height; y++) rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
export function paint(width, height, draw) {
  const px = Buffer.alloc(width * height * 4), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= width || y >= height) return; const o = (y * width + x) * 4; if (!c) px.fill(0, o, o + 4); else { px.set(rgb(c), o); px[o + 3] = 255; } };
  const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };
  const disc = (cx, cy, r, c) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + .5) dot(x, y, c); };
  // Text art: one letter per pixel, colors by letter; a space or a dot stays clear.
  const art = (x, y, rows, colors) => rows.forEach((row, j) => [...row].forEach((k, i) => { if (colors[k]) dot(x + i, y + j, colors[k]); }));
  let seed = 20231; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  draw({dot, box, disc, art, rand, width, height});
  // A dark line round everything drawn: asked for by return value of draw.
  return {width, height, px, png: () => png(width, height, px), outline(color) { const was = Buffer.from(px), on = (x, y) => x >= 0 && y >= 0 && x < width && y < height && was[(y * width + x) * 4 + 3]; for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) dot(x, y, color); return this; }};
}
