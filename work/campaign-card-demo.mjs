// Procedural demo card art for the Silver Creek Road lab campaign (work/campaign-demo.json sets
// campaign.cardArt to "demo"; work/native-campaign-lab.mjs swaps in this image). Returns the same
// {width, height, pixels} shape the editor would store: base64 RGBA, row-major.
// The journey info screen shows a portrait crop of the square card with the shopkeeper and party
// portraits over the bottom-left, so keep the subject near the centre.
export function demoCardArt(size = 420) {
  const W = size, H = size, px = Buffer.alloc(W * H * 4);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const set = (x, y, c, a = 1) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    for (let i = 0; i < 3; i++) px[o + i] = Math.round(px[o + i] * (1 - a) + c[i] * a);
    px[o + 3] = 255;
  };
  // Hash noise for a painted texture.
  const noise = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return (h & 1023) / 1023; };
  const ridge = (x, seed, base, amp) => base + amp * (Math.sin(x / W * 7 + seed) * .5 + Math.sin(x / W * 17 + seed * 3) * .3 + Math.sin(x / W * 41 + seed * 7) * .12);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y / H;
    let c = t < .55 ? mix([38, 44, 92], [242, 150, 92], Math.pow(t / .55, 1.4)) : [242, 150, 92];
    // Sun low over the pass.
    const d = Math.hypot(x - W * .62, y - H * .43);
    if (d < W * .07) c = mix(c, [255, 236, 170], 1);
    else if (d < W * .2) c = mix(c, [255, 208, 140], Math.pow(1 - (d - W * .07) / (W * .13), 2) * .6);
    // Three mountain ranges, far to near, with silver snowcaps.
    const ranges = [[1.3, .42, .12, [120, 102, 140]], [2.9, .5, .14, [84, 74, 108]], [5.1, .6, .1, [52, 60, 74]]];
    for (const [seed, base, amp, col] of ranges) {
      const top = ridge(x, seed, base, amp) * H;
      if (y >= top) {
        c = [...col];
        if (y < top + H * .035 && seed < 4) c = mix(c, [226, 230, 240], 1 - (y - top) / (H * .035));
      }
    }
    // Meadow.
    const ground = H * .7 + Math.sin(x / W * 5) * H * .02;
    if (y >= ground) c = mix([86, 120, 62], [48, 82, 44], (y - ground) / (H - ground));
    // Silver Creek winding to the foreground.
    const cx = W * (.62 + .22 * Math.sin((y - H * .7) / H * 9)) , width = 2 + (y - H * .7) / H * 60;
    if (y >= ground && Math.abs(x - cx) < width) c = mix([150, 190, 214], [214, 232, 244], Math.max(0, 1 - Math.abs(x - cx) / width));
    const n = (noise(x, y) - .5) * 14;
    set(x, y, c.map(v => Math.max(0, Math.min(255, v + n))));
  }
  // Wagon silhouette on the near bank: cover, box, wheels, oxen.
  const ink = [34, 28, 30], cover = [238, 230, 210];
  const ellipse = (cx, cy, rx, ry, c, fill = true) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (fill ? e <= 1 : e <= 1 && e >= .55) set(x, y, c);
    }
  };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };
  const s = W / 420 * .8, wx = Math.round(W * .5), wy = Math.round(H * .72);
  ellipse(wx, wy - 26 * s, 44 * s, 30 * s, cover);
  rect(wx - 40 * s | 0, wy - 26 * s | 0, wx + 40 * s | 0, wy - 4 * s | 0, cover);
  rect(wx - 46 * s | 0, wy - 6 * s | 0, wx + 46 * s | 0, wy + 6 * s | 0, [96, 60, 36]);
  for (const dx of [-30, 30]) ellipse(wx + dx * s, wy + 12 * s, 13 * s, 13 * s, ink, false);
  for (const dx of [70, 104]) { ellipse(wx + dx * s, wy - 2 * s, 18 * s, 10 * s, ink); rect(wx + (dx - 12) * s | 0, wy + 4 * s | 0, wx + (dx - 9) * s | 0, wy + 16 * s | 0, ink); rect(wx + (dx + 9) * s | 0, wy + 4 * s | 0, wx + (dx + 12) * s | 0, wy + 16 * s | 0, ink); }
  return {width: W, height: H, pixels: px.toString('base64')};
}

// Procedural demo town marker (a tent with a pennant on transparent ground) for map-marker.mjs.
export function demoMarkerArt(size = 96) {
  const W = size, H = size, px = Buffer.alloc(W * H * 4);
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    if (v > .78 && v < .9 && Math.abs(u - .5) < .42) put(x, y, [92, 120, 60]);                      // grass
    if (v > .3 && v <= .8 && Math.abs(u - .5) < (v - .3) * .8) put(x, y, Math.abs(u - .5) < .05 ? [70, 44, 30] : [232, 214, 170]); // tent and door
    if (Math.abs(u - .5) < .015 && v > .1 && v <= .3) put(x, y, [60, 40, 30]);                     // pole
    if (v > .1 && v < .2 && u > .5 && u < .5 + (.2 - v) * 2.4) put(x, y, [196, 48, 40]);            // pennant
  }
  return {width: W, height: H, pixels: px.toString('base64')};
}
