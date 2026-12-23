// The pictures of the car chase, all looking to the left, the way the trail runs. Four screen points to a pixel.
import {paint} from '../pixels.mjs';
const LINE = '#1c1420', TIRE = '#241c26', HUB = '#b9b4a8', GLASS = '#8fc3cf', SHINE = '#d4eef0', LAMP = '#ffe9a0', TAIL = '#e0402c';
const wheel = (p, x, y, r = 5) => { p.disc(x, y, r, TIRE); p.disc(x, y, r - 2.6, HUB); p.dot(x, y, TIRE); };
const car = (w, h, draw) => paint(w, h, draw).outline(LINE);

// The open red car: two in front, one of them with a hat, and luggage behind.
export const hero = () => car(68, 28, p => {
  const R = '#c8322b', D = '#8f1f22', L = '#e8624c', W = '#efe6d2';
  p.box(3, 14, 62, 6, R); p.box(2, 16, 64, 4, R); p.box(4, 13, 22, 1, L); p.box(46, 13, 18, 1, L); p.box(3, 20, 62, 2, D);   // body
  p.box(4, 17, 58, 1, W); p.box(1, 18, 3, 3, HUB); p.box(64, 18, 3, 3, HUB); p.box(2, 15, 2, 2, LAMP); p.box(65, 15, 1, 2, TAIL); // trim, bumpers, lights
  for (let i = 0; i < 6; i++) { p.dot(25 - Math.floor(i / 2), 12 - i, SHINE); p.dot(26 - Math.floor(i / 2), 12 - i, GLASS); }     // windscreen
  p.box(29, 11, 5, 4, '#4f7f63'); p.box(30, 6, 4, 5, '#d9a27a'); p.box(28, 5, 8, 1, '#e9dfc4'); p.box(30, 3, 4, 2, '#e9dfc4'); p.box(30, 7, 2, 1, LINE); // the one with the hat
  p.box(38, 11, 6, 4, '#7a4f9a'); p.box(39, 6, 4, 5, '#b67f58'); p.box(39, 4, 5, 3, '#2b1d1a'); p.box(43, 7, 2, 4, '#2b1d1a'); p.box(39, 8, 2, 1, LINE);  // and the other
  p.box(47, 9, 9, 4, '#8a6236'); p.box(47, 11, 9, 1, '#5e4022'); p.box(57, 10, 5, 3, '#a9763f');
  wheel(p, 14, 21); wheel(p, 53, 21);
});
export const police = on => car(68, 28, p => {
  const B = '#20242e', W = '#ece8dc';
  p.box(2, 14, 64, 7, B); p.box(22, 14, 24, 7, W); p.box(3, 13, 62, 1, '#3b4252'); p.box(2, 20, 64, 2, '#14161d');
  p.box(22, 7, 26, 6, W); for (let i = 0; i < 6; i++) { p.box(21 - i, 8 + i, 2, 1, GLASS); p.box(47 + i, 8 + i, 2, 1, GLASS); }
  p.box(23, 8, 10, 5, GLASS); p.box(36, 8, 10, 5, GLASS); p.box(24, 8, 3, 2, SHINE); p.box(27, 9, 4, 4, '#4a3a34');
  p.box(29, 16, 10, 3, '#d8b34a'); p.box(1, 17, 3, 3, HUB); p.box(64, 17, 3, 3, HUB); p.box(2, 15, 2, 2, LAMP); p.box(64, 15, 2, 2, TAIL);
  p.box(29, 4, 5, 3, on ? '#ff5a48' : '#7a2620'); p.box(36, 4, 5, 3, on ? '#28407a' : '#6fa4ff'); wheel(p, 14, 21); wheel(p, 53, 21);
});
// Everybody else on the road.
export const sedan = (C, D, L) => car(62, 25, p => {
  p.box(2, 12, 58, 6, C); p.box(3, 11, 56, 1, L); p.box(2, 17, 58, 2, D); p.box(19, 5, 24, 6, C); p.box(20, 4, 22, 1, L);
  for (let i = 0; i < 5; i++) { p.box(18 - i, 6 + i, 2, 1, GLASS); p.box(42 + i, 6 + i, 2, 1, GLASS); }
  p.box(20, 6, 10, 5, GLASS); p.box(32, 6, 9, 5, GLASS); p.box(21, 6, 3, 2, SHINE); p.box(1, 13, 2, 2, LAMP); p.box(59, 13, 2, 2, TAIL); p.box(1, 16, 60, 1, HUB); wheel(p, 13, 18); wheel(p, 48, 18);
});
export const pickup = () => car(66, 27, p => {
  const C = '#3f7f86', D = '#2a5960', L = '#69a9ab';
  p.box(2, 13, 62, 7, C); p.box(3, 12, 32, 1, L); p.box(2, 19, 62, 2, D); p.box(17, 5, 18, 7, C); p.box(17, 4, 17, 1, L); for (let i = 0; i < 6; i++) p.box(16 - i, 6 + i, 2, 1, GLASS);
  p.box(18, 6, 13, 6, GLASS); p.box(19, 6, 3, 2, SHINE); p.box(24, 8, 4, 4, '#5a3d2e'); p.box(36, 10, 28, 3, D); p.box(38, 6, 9, 5, '#caa564'); p.box(48, 7, 8, 4, '#b98f4c'); p.box(38, 8, 9, 1, '#9a7638');
  p.box(1, 14, 2, 2, LAMP); p.box(63, 14, 2, 2, TAIL); wheel(p, 14, 20); wheel(p, 52, 20);
});
export const camper = () => car(78, 36, p => {
  const C = '#ded3b4', D = '#b3a581', S = '#c96f35';
  p.box(6, 3, 68, 26, C); p.box(4, 14, 3, 15, C); p.box(8, 2, 64, 1, '#f2ead2'); p.box(4, 18, 70, 3, S); p.box(4, 22, 70, 1, '#7d9a5c'); p.box(4, 27, 70, 2, D);
  for (let i = 0; i < 8; i++) p.box(5 + Math.floor(i / 3), 13 - i, 3, 1, GLASS); p.box(13, 7, 9, 8, GLASS); p.box(28, 7, 12, 7, GLASS); p.box(50, 7, 15, 7, GLASS); p.box(29, 7, 4, 3, SHINE); p.box(51, 7, 4, 3, SHINE); p.box(28, 7, 12, 2, S); p.box(50, 7, 15, 2, S);
  p.box(43, 8, 5, 19, D); p.box(3, 23, 2, 2, LAMP); p.box(73, 23, 2, 2, TAIL); wheel(p, 17, 29); wheel(p, 60, 29);
});
export const truck = () => car(112, 42, p => {
  const C = '#35588c', D = '#223a60', L = '#5f86bb';
  p.box(36, 3, 73, 28, '#d9d6cc'); p.box(36, 2, 73, 1, '#f3f0e6'); p.box(36, 28, 73, 3, '#9b978b'); for (let x = 44; x < 108; x += 8) p.box(x, 4, 1, 24, '#c2beb1');
  p.box(48, 11, 46, 9, '#b8452f'); p.box(51, 14, 40, 3, '#efe3c0');
  p.box(3, 19, 30, 13, C); p.box(3, 18, 12, 1, L); p.box(13, 6, 20, 13, C); p.box(13, 5, 20, 1, L); p.box(3, 30, 32, 3, D); p.box(13, 8, 2, 9, GLASS); p.box(17, 8, 10, 8, GLASS); p.box(18, 8, 3, 3, SHINE); p.box(1, 27, 3, 4, HUB); p.box(2, 22, 2, 3, LAMP); p.box(31, 1, 2, 7, HUB); p.box(108, 24, 2, 3, TAIL);
  wheel(p, 12, 34, 6); wheel(p, 40, 34, 6); wheel(p, 84, 34, 6); wheel(p, 98, 34, 6);
});

// ---- the country ------------------------------------------------------------------------------------
// The sky of an early evening in bands, with a low sun.
export const sky = () => paint(480, 112, p => {
  const bands = ['#2d2a4f', '#453463', '#63406f', '#874d74', '#ab5c70', '#cd7367', '#e58f62', '#f2ae69', '#f8cb80'], h = p.height / bands.length;
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const b = y / h, i = Math.floor(b), mix = b - i > .75 && (x + y) % 2 === 0 || b - i > .9; p.dot(x, y, bands[Math.min(bands.length - 1, i + +mix)]); }
  for (let i = 0; i < 40; i++) p.dot(p.rand() * 480, p.rand() * 30, '#d9d0e8');
  p.disc(120, 92, 15, '#fbe3a4'); p.disc(120, 92, 12, '#fff3cc');
});
// Flat mountains far away. It is twice as wide as the screen and repeats itself, so it can run on for ever.
export const hills = () => paint(960, 60, p => {
  const top = (x, list) => { x %= 480; let y = 60; for (const [a, b, h, edge] of list) if (x >= a - edge && x <= b + edge) y = Math.min(y, x < a ? 60 - h + (a - x) * (h / edge) : x > b ? 60 - h + (x - b) * (h / edge) : 60 - h); return Math.round(y + (x * 7 % 5 > 3 ? 1 : 0)); };
  const far = [[30, 95, 42, 16], [150, 175, 30, 10], [230, 330, 50, 18], [400, 430, 34, 12]], near = [[-10, 25, 16, 30], [100, 160, 20, 26], [205, 250, 13, 30], [330, 390, 26, 24], [455, 490, 16, 30]];
  for (let x = 0; x < 960; x++) {
    for (let y = top(x, far); y < 60; y++) p.dot(x, y, (60 - y) % 13 === 0 ? '#7f4660' : x % 480 % 23 < 3 ? '#87506a' : '#955870');
    for (let y = top(x, near); y < 60; y++) p.dot(x, y, y === top(x, near) ? '#c07a5c' : (x + y * 3) % 17 === 0 ? '#8d4c42' : '#a45c4b');
  }
});
// The road with its sand on both sides: four lanes, and the marks repeat every 120 pixels.
export const TILE = 120;
export const road = () => paint(480 + TILE, 164, p => {
  p.box(0, 0, p.width, 164, '#d39a5f'); p.box(0, 0, p.width, 2, '#b97e4c'); p.box(0, 26, p.width, 112, '#54505c'); p.box(0, 25, p.width, 1, '#8d6a4e'); p.box(0, 138, p.width, 2, '#8d6a4e');
  const spots = Array.from({length: 46}, () => [p.rand() * TILE, p.rand() * 164, p.rand()]);
  for (let t = 0; t < p.width; t += TILE) {
    for (const [x, y, k] of spots) { const onRoad = y > 28 && y < 134; if (onRoad ? k < .6 : true) p.box(t + x, y, k < .4 ? 3 : 1, 1, onRoad ? '#605c69' : k < .5 ? '#b97e4c' : '#e6b478'); }
    for (const x of [0, 40, 80]) for (const lane of [1, 2, 3]) p.box(t + x + 6, 26 + lane * 28 - 1, 18, 2, '#d8d2bf');
  }
  p.box(0, 29, p.width, 1, '#d9ab3e'); p.box(0, 134, p.width, 1, '#d9ab3e');
});
export const cactus = () => paint(26, 40, p => {
  const G = '#4d7a4a', D = '#355a3a', L = '#6f9c5c';
  p.box(10, 3, 6, 37, G); p.box(10, 4, 1, 36, L); p.box(15, 4, 1, 36, D); p.box(2, 12, 4, 12, G); p.box(2, 21, 9, 4, G); p.box(20, 9, 4, 11, G); p.box(15, 17, 9, 4, G); p.box(2, 13, 1, 10, L); p.box(23, 10, 1, 10, D);
}).outline(LINE);
export const sign = () => paint(44, 40, p => { p.box(8, 14, 3, 26, '#6d4a2c'); p.box(33, 14, 3, 26, '#6d4a2c'); p.box(1, 2, 42, 15, '#3d7a58'); p.box(2, 3, 40, 13, '#e9e4d2'); p.box(3, 4, 38, 11, '#3d7a58'); p.box(7, 7, 14, 2, '#e9e4d2'); p.box(7, 11, 24, 2, '#e9e4d2'); p.box(33, 6, 5, 7, '#e9e4d2'); }).outline(LINE);
// An arrow for the two buttons that steer with the mouse.
export const arrow = up => paint(24, 24, p => { for (let i = 0; i < 9; i++) p.box(11 - i, up ? 4 + i : 19 - i, 2 + 2 * i, 1, '#f4ead0'); p.box(8, up ? 13 : 5, 8, 6, '#f4ead0'); });
export const smoke = () => paint(24, 20, p => { p.disc(8, 12, 6, '#efe3d0'); p.disc(15, 9, 5, '#e2d2bb'); p.disc(18, 14, 4, '#d8c4a8'); p.disc(6, 9, 3, '#ffffff'); });
