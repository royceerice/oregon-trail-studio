// Offline checks for map-marker.mjs: generated texture, sprite and DataTable rows parse back
// with the expected pixels, sizes, references and offsets.
// Usage: node work/map-marker-test.mjs [cacheDir] [pak]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readPackage, exportProps, simplify, dataTableRows, nameHash} from '../map-asset.mjs';
import {MARKER_ASSETS, compileMarkers, readMarkerTexture} from '../map-marker.mjs';
import {MARKERS} from '../native-map.mjs';

const cache = process.argv[2] || 'cache/extracted';
const pak = process.argv[3] || 'work/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak';
const need = [...MARKER_ASSETS, MARKERS].filter(r => !fs.existsSync(path.join(cache, r + '.uexp')));
if (need.length) execFileSync('tools/repak.exe', ['unpack', '-q', '-f', '-o', cache, ...need.flatMap(r => ['-i', r + '.uasset', '-i', r + '.uexp']), pak]);

// Stock texture satisfies the layout assumptions the generator relies on.
const stockT = path.join(cache, MARKER_ASSETS[1]);
const stock = readMarkerTexture(fs.readFileSync(stockT + '.uasset'), fs.readFileSync(stockT + '.uexp'));
assert.deepEqual([stock.w, stock.h], [568, 385]);

const w = 37, h = 52, rgba = Buffer.alloc(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; rgba.set([x * 6, y * 4, 200, x === 0 ? 0 : 255], o); }
const project = {trail: [{id: 'ash', name: 'Ash Ford'}, {id: 'mill', name: 'Mill'}], nativeMap: {towns: {ash: {art: {width: w, height: h, pixels: rgba.toString('base64')}}}}};
const ids = new Map([['ash', 'ZZStudioTowntest000002'], ['mill', 'ZZStudioTowntest000003']]);
const out = compileMarkers(project, cache, ids, MARKERS);
const files = new Map(out.files.map(([r, b]) => [r, b]));
assert.equal(out.rows.get('ash'), 'StudioZZStudioTowntest000002');
assert(!out.rows.has('mill'));
const get = rel => [files.get(rel + '.uasset'), files.get(rel + '.uexp')];
const hashes = pkg => pkg.names.forEach((n, i) => assert.equal(pkg.nameHashes[i] >>> 0, nameHash(n), 'hash ' + n));

const T = 'TheOregonTrail/Content/Studio/Map/T_StudioMarker_ZZStudioTowntest000002';
const tex = readMarkerTexture(...get(T));
assert.deepEqual([tex.w, tex.h, ...tex.mip], [w, h, w, h]);
for (let i = 0; i < rgba.length; i += 4) assert.deepEqual([tex.bgra[i + 2], tex.bgra[i + 1], tex.bgra[i], tex.bgra[i + 3]], [...rgba.subarray(i, i + 4)]);
const tp = readPackage(...get(T)); hashes(tp);
assert.deepEqual(simplify(exportProps(tp, tp.exports[0]).props).ImportedSize, {x: w, y: h});
assert(tp.names.includes('/Game/Studio/Map/T_StudioMarker_ZZStudioTowntest000002') && !tp.names.some(n => n.includes('FortKearny')));

const S = 'TheOregonTrail/Content/Studio/Map/S_StudioMarker_ZZStudioTowntest000002';
const sp = readPackage(...get(S)); hashes(sp);
assert(!sp.names.some(n => n.includes('FortKearny')));
const sprite = simplify(exportProps(sp, sp.exports.find(e => sp.className(e) === 'PaperSprite')).props);
assert.deepEqual(sprite.BakedSourceDimension, {x: w, y: h});
assert.equal(sprite.BakedSourceTexture, '/Game/Studio/Map/T_StudioMarker_ZZStudioTowntest000002.T_StudioMarker_ZZStudioTowntest000002');
assert.deepEqual(sprite.BakedRenderData[2], {x: -w / 2, y: Math.ceil(h / 2) - h, z: 0, w: 1});

const dt = readPackage(...get(MARKERS)); hashes(dt);
const stockRows = dataTableRows(readPackage(path.join(cache, MARKERS + '.uasset'), path.join(cache, MARKERS + '.uexp'))).rows;
const rows = dataTableRows(dt).rows;
assert.equal(rows.length, stockRows.length + 1);
stockRows.forEach((r, i) => assert.deepEqual(simplify(rows[i].props), simplify(r.props), 'stock row ' + r.name));
const added = rows.at(-1), base = stockRows.find(r => r.name === 'Leg1_FortKearny');
assert.equal(added.name, 'StudioZZStudioTowntest000002');
const a = simplify(added.props), b = simplify(base.props);
const img = Object.keys(a).find(k => k.startsWith('Image'));
assert.equal(a[img], '/Game/Studio/Map/S_StudioMarker_ZZStudioTowntest000002.S_StudioMarker_ZZStudioTowntest000002');
assert.deepEqual({...a, [img]: 0}, {...b, [img]: 0});
console.log('marker test passed', out.files.length, 'files');
