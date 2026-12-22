// Isolated lab build of a native branch with its native leg map.
//   node work/native-map-lab.mjs [project.json] [--map map-options.json]
// Compiles the branch exactly like native-branch.mjs (lab ID ledger, no commit), then runs
// compileNativeMap, packs work/map-trial-*/StudioMap_P.pak, verifies the pack, and writes
// map-expect.json (for work/test-map.ps1 -Expect) and map-preview.png next to it.
// It never writes to the live game, the profile, or the project file.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {compileBranch} from '../native-branch.mjs';
import {compileNativeMap, BACKGROUND, pixelFromCanvas, paintRoads} from '../native-map.mjs';
import {readPackage} from '../map-asset.mjs';
import {demoMapOptions, mapExpect} from './lab-expect.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const args = process.argv.slice(2);
const mapArg = args.indexOf('--map');
const options = mapArg >= 0 ? JSON.parse(fs.readFileSync(args.splice(mapArg, 2)[1])) : null;
const project = JSON.parse(fs.readFileSync(args[0] || 'workspace/profiles/Default/studio-projects/ash-ford-independent.json'));

// Demo map options (in memory only): see lab-expect.mjs.
project.nativeMap = options ?? demoMapOptions();

const trial = fs.mkdtempSync('work/map-trial-');
const stage = path.join(trial, 'stage');
const branch = compileBranch(project, stage, 'cache/extracted', 'work/native-lab/', false);
const lab = 'work/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak';
const map = compileNativeMap(project, stage, 'cache/extracted', branch.ids, {pak: lab});
const pack = path.join(trial, 'StudioMap_P.pak');
execFileSync('tools/repak.exe', ['pack', '--version', 'V11', stage, pack]);
const check = path.join(trial, 'unpacked');
execFileSync('tools/repak.exe', ['unpack', '-q', '--output', check, pack]);
for (const rel of [branch.dbfile, branch.csv, ...map.files]) assert(fs.readFileSync(path.join(check, rel)).equals(fs.readFileSync(path.join(stage, rel))), 'pack mismatch ' + rel);
fs.rmSync(check, {recursive: true});

const expect = mapExpect(project, branch, map, pack);
fs.writeFileSync(path.join(trial, 'map-expect.json'), JSON.stringify(expect, null, 2));

// Preview: painted background with every pin and the wagon rest points marked.
const bg = readPackage(path.join(stage, BACKGROUND + '.uasset'), path.join(stage, BACKGROUND + '.uexp'));
const u = Buffer.from(bg.u), start = u.indexOf('PF_B8G8R8A8\0') + 12 + 4 + 4 + 4 + 4 + 4 + 4 + 8;
const px = u.subarray(start, start + 1024 * 668 * 4);
for (const o of map.order) {
  const p = pixelFromCanvas(o.pos);
  paintRoads(px, [{a: p, b: p}], {edge: [20, 20, 20], fill: o.label ? [210, 40, 40] : [40, 90, 210]});
}
const raw = Buffer.alloc((1024 * 4 + 1) * 668);
for (let y = 0; y < 668; y++) for (let x = 0; x < 1024; x++) {
  const s = (y * 1024 + x) * 4, d = y * (1024 * 4 + 1) + 1 + x * 4;
  raw[d] = px[s + 2]; raw[d + 1] = px[s + 1]; raw[d + 2] = px[s]; raw[d + 3] = 255;
}
const table = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const tb = Buffer.from(t); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([tb, d]))); return Buffer.concat([l, tb, d, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(1024); ih.writeUInt32BE(668, 4); ih[8] = 8; ih[9] = 6;
fs.writeFileSync(path.join(trial, 'map-preview.png'), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));

console.log(JSON.stringify({trial, pack, files: map.files, nodes: map.order.map(o => o.index + ':' + (o.label || o.loc) + '@' + o.node + (o.visual ? ' [' + o.visual + ']' : '')), roads: map.roads.map(r => r.route + ' ' + r.start + '->' + r.end), warnings: map.warnings}, null, 1));
