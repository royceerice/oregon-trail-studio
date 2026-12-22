// Custom map marker art for native branch towns.
//
// The leg map draws each pin in WBP_Map_Node.SetLocationImage: it looks up
// DT_LegLocationVisuals[LegLocations.VisualLink], LoadAsset_Blocking()s the row's Image soft path
// (a PaperSprite), and Draw() sizes the pin image to SizeUV * SourceSize from GetSpriteAtlasData
// and binds the sprite's baked texture to a material. Stock pins are one uncompressed
// B8G8R8A8 texture each with a full-frame sprite, so a custom marker is three generated files:
//   /Game/Studio/Map/T_StudioMarker_<key>  Texture2D, user pixels (one inline mip)
//   /Game/Studio/Map/S_StudioMarker_<key>  PaperSprite using that texture
//   a new DT_LegLocationVisuals row Studio<key> (copy of the base row with the new Image)
// The branch's LegLocations VisualLink is then pointed at the new row by native-map.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {readPackage, readProps, writePackage, renameName, addName, putName, dataTableRows} from './map-asset.mjs';

const content = 'TheOregonTrail/Content/';
const ATLAS = content + 'UI/Map/Map_Atlas_01/';
export const MARKER_ASSETS = [ATLAS + 'S_Map_Location_FortKearny', ATLAS + 'T_Map_Location_FortKearny'];
export const MARKER_LIMITS = {min: 16, max: 512};
const STUDIO_DIR = 'Studio/Map/';

const propsOf = (pkg, data, o = 0) => Object.fromEntries(readProps(pkg, data, o, data.length).props.map(p => [p.name, p]));

// Locate the single-mip platform data inside a cooked Texture2D export.
function textureLayout(pkg, u) {
  const end = readProps(pkg, u, 0, u.length).end;
  let p = end + 4;                         // UObject guid flag
  p += 2 + 2;                              // strip flags (UTexture, UTexture2D)
  assert.equal(u.readInt32LE(p), 1, 'Texture is not cooked'); p += 4;
  assert.equal(pkg.fname(u, p), 'PF_B8G8R8A8', 'Marker template is not B8G8R8A8'); p += 8;
  const skipAt = p; p += 8;
  const sizeAt = p; p += 8;                // SizeX, SizeY
  p += 4;                                  // packed slices/flags
  const n = u.readInt32LE(p); p += 4 + n;  // PixelFormat FString
  p += 4;                                  // FirstMipToSerialize
  assert.equal(u.readInt32LE(p), 1, 'Marker template must have one mip'); p += 4;
  p += 4;                                  // mip bCooked
  const flags = u.readUInt32LE(p); assert(flags & 0x40, 'Marker template mip is not inline'); p += 4;
  const bulkAt = p; const bytes = u.readInt32LE(p); p += 4 + 4 + 8;
  const dataAt = p; p += bytes;
  const mipSizeAt = p; p += 12;            // SizeX, SizeY, SizeZ
  return {skipAt, sizeAt, bulkAt, dataAt, bytes, mipSizeAt, rest: p};
}

// Validate {width,height,pixels} (pixels: base64 RGBA, row-major) and return the raw buffer.
export function markerArt(art) {
  assert(art && typeof art === 'object', 'Marker art must be an object');
  const w = art.width, h = art.height;
  assert(Number.isInteger(w) && Number.isInteger(h) && w >= MARKER_LIMITS.min && h >= MARKER_LIMITS.min && w <= MARKER_LIMITS.max && h <= MARKER_LIMITS.max,
    `Marker images must be ${MARKER_LIMITS.min}-${MARKER_LIMITS.max} pixels on each side.`);
  const rgba = Buffer.from(String(art.pixels || ''), 'base64');
  assert.equal(rgba.length, w * h * 4, 'Marker image data does not match its size.');
  return {w, h, rgba};
}

function guidFor(text) { return crypto.createHash('md5').update(text).digest(); }

function buildTexture(cache, name, w, h, rgba) {
  const base = path.join(cache, ATLAS + 'T_Map_Location_FortKearny');
  const pkg = readPackage(base + '.uasset', base + '.uexp');
  renameName(pkg, '/Game/UI/Map/Map_Atlas_01/T_Map_Location_FortKearny', '/Game/' + STUDIO_DIR + name);
  renameName(pkg, 'T_Map_Location_FortKearny', name);
  const e = pkg.exports[0];
  const u = pkg.data(e), L = textureLayout(pkg, u);
  const head = Buffer.from(u.subarray(0, L.dataAt));
  const pixels = Buffer.alloc(w * h * 4);
  for (let i = 0; i < pixels.length; i += 4) { pixels[i] = rgba[i + 2]; pixels[i + 1] = rgba[i + 1]; pixels[i + 2] = rgba[i]; pixels[i + 3] = rgba[i + 3]; }
  const tail = Buffer.from(u.subarray(L.dataAt + L.bytes));
  const props = propsOf(pkg, head);
  head.writeInt32LE(w, props.ImportedSize.valueOffset); head.writeInt32LE(h, props.ImportedSize.valueOffset + 4);
  guidFor(name).copy(head, props.LightingGuid.valueOffset);
  head.writeInt32LE(w, L.sizeAt); head.writeInt32LE(h, L.sizeAt + 4);
  head.writeInt32LE(pixels.length, L.bulkAt); head.writeInt32LE(pixels.length, L.bulkAt + 4);
  tail.writeInt32LE(w, 0); tail.writeInt32LE(h, 4);
  e.data = Buffer.concat([head, pixels, tail]);
  // Inline bulk offset and the platform-data skip offset are absolute file positions.
  const headerSize = writePackage(pkg).uasset.length;
  const exportAt = headerSize; // single export, first in .uexp
  e.data.writeBigInt64LE(BigInt(exportAt + L.dataAt), L.bulkAt + 8);
  // The skip offset points just past the platform data, i.e. at the trailing pixel-format "None".
  const noneAt = e.data.length - 8;
  assert.equal(pkg.fname(e.data, noneAt), 'None', 'Unexpected texture trailer');
  e.data.writeBigInt64LE(BigInt(exportAt + noneAt), L.skipAt);
  return writePackage(pkg);
}

function buildSprite(cache, name, texName, w, h) {
  const base = path.join(cache, ATLAS + 'S_Map_Location_FortKearny');
  const pkg = readPackage(base + '.uasset', base + '.uexp');
  renameName(pkg, '/Game/UI/Map/Map_Atlas_01/S_Map_Location_FortKearny', '/Game/' + STUDIO_DIR + name);
  renameName(pkg, 'S_Map_Location_FortKearny', name);
  renameName(pkg, '/Game/UI/Map/Map_Atlas_01/T_Map_Location_FortKearny', '/Game/' + STUDIO_DIR + texName);
  renameName(pkg, 'T_Map_Location_FortKearny', texName);
  const sprite = pkg.exports.find(x => pkg.className(x) === 'PaperSprite');
  const body = pkg.exports.find(x => pkg.className(x) === 'BodySetup');
  const s = Buffer.from(pkg.data(sprite)), sp = propsOf(pkg, s);
  s.writeFloatLE(w, sp.BakedSourceDimension.valueOffset); s.writeFloatLE(h, sp.BakedSourceDimension.valueOffset + 4);
  const hx = w / 2, top = Math.ceil(h / 2), bottom = top - h;
  const verts = [[hx, top, 1, 0], [-hx, top, 0, 0], [-hx, bottom, 0, 1], [hx, bottom, 1, 1], [hx, top, 1, 0], [-hx, bottom, 0, 1]];
  assert.equal(sp.BakedRenderData.value.length, 6, 'Unexpected sprite geometry');
  sp.BakedRenderData.value.forEach((v, j) => verts[j].forEach((f, k) => s.writeFloatLE(f, v.offset + 4 * k)));
  sprite.data = s;
  const b = Buffer.from(pkg.data(body));
  const box = propsOf(pkg, b).AggGeom.value.find(p => p.name === 'BoxElems').value[0].value;
  b.writeFloatLE(w, box.find(p => p.name === 'X').valueOffset); b.writeFloatLE(h, box.find(p => p.name === 'Z').valueOffset);
  body.data = b;
  return writePackage(pkg);
}

// Append rows to DT_LegLocationVisuals: copies of `base` with Image -> the new sprite.
// rows: [{row, sprite}] (sprite = object name under /Game/Studio/Map/).
export function addMarkerRows(cache, markersRel, rows, base = 'Leg1_FortKearny') {
  const pkg = readPackage(path.join(cache, markersRel + '.uasset'), path.join(cache, markersRel + '.uexp'));
  const e = pkg.exports.find(x => pkg.className(x) === 'DataTable');
  const {rows: all} = dataTableRows(pkg);
  const u = pkg.data(e);
  const at = x => x - e.offset;
  const tmpl = all.find(r => r.name === base);
  assert(tmpl, 'Marker base row missing: ' + base);
  const next = all[all.indexOf(tmpl) + 1];
  const tStart = at(tmpl.offset) - 8;
  const tEnd = next ? at(next.offset) - 8 : readProps(pkg, u, at(tmpl.offset), u.length).end;
  const lastEnd = readProps(pkg, u, at(all.at(-1).offset), u.length).end;
  const image = tmpl.props.find(p => p.name.startsWith('Image'));
  assert.equal(image.type, 'SoftObjectProperty');
  const imageAt = at(image.valueOffset) - tStart;
  const names = new Set(all.map(r => r.name));
  const added = rows.map(({row, sprite}) => {
    assert(!names.has(row), 'Marker row already exists: ' + row);
    assert(!/_\d+$/.test(row) && !/_\d+$/.test(sprite), 'Marker names must not end in _<number>');
    const r = Buffer.from(u.subarray(tStart, tEnd));
    putName(pkg, r, 0, row);
    putName(pkg, r, imageAt, `/Game/${STUDIO_DIR}${sprite}.${sprite}`);
    assert.equal(r.readInt32LE(imageAt + 8), 0, 'Marker base row has a sub-path');
    return r;
  });
  const countAt = at(all[0].offset) - 8 - 4;
  assert.equal(u.readInt32LE(countAt), all.length);
  const data = Buffer.concat([u.subarray(0, lastEnd), ...added, u.subarray(lastEnd)]);
  data.writeInt32LE(all.length + added.length, countAt);
  e.data = data;
  return writePackage(pkg);
}

// Generate marker packages for every town with nativeMap.towns[id].art.
// Returns {files: [[rel, Buffer]], rows: Map(townId -> row name)}.
// tableDir: where DT_LegLocationVisuals is read from (default: the stock cache). Combined packs pass
// the stage when an earlier compile already added rows there, so every compile's rows end up in one table.
export function compileMarkers(project, cache, ids, markersRel, tableDir = cache) {
  const files = [], rows = new Map(), dtRows = [];
  for (const t of project.trail || []) {
    const art = project.nativeMap?.towns?.[t.id]?.art;
    if (!art) continue;
    const {w, h, rgba} = markerArt(art);
    const key = ids.get(t.id);
    assert(key && /^[A-Za-z0-9]+$/.test(key), 'Marker needs a native town key');
    const tex = 'T_StudioMarker_' + key, spr = 'S_StudioMarker_' + key, row = 'Studio' + key;
    const T = buildTexture(cache, tex, w, h, rgba), S = buildSprite(cache, spr, tex, w, h);
    files.push([content + STUDIO_DIR + tex + '.uasset', T.uasset], [content + STUDIO_DIR + tex + '.uexp', T.uexp]);
    files.push([content + STUDIO_DIR + spr + '.uasset', S.uasset], [content + STUDIO_DIR + spr + '.uexp', S.uexp]);
    rows.set(t.id, row); dtRows.push({row, sprite: spr});
  }
  if (dtRows.length) {
    const D = addMarkerRows(tableDir, markersRel, dtRows);
    files.push([markersRel + '.uasset', D.uasset], [markersRel + '.uexp', D.uexp]);
  }
  return {files, rows};
}

// Read back a generated texture (for tests): returns {w, h, bgra}.
export function readMarkerTexture(uasset, uexp) {
  const pkg = readPackage(uasset, uexp), u = pkg.data(pkg.exports[0]), L = textureLayout(pkg, u);
  const head = uasset.length;
  assert.equal(Number(u.readBigInt64LE(L.bulkAt + 8)), head + L.dataAt, 'Bulk offset');
  assert.equal(Number(u.readBigInt64LE(L.skipAt)), head + u.length - 8, 'Skip offset');
  return {w: u.readInt32LE(L.sizeAt), h: u.readInt32LE(L.sizeAt + 4), mip: [u.readInt32LE(L.mipSizeAt), u.readInt32LE(L.mipSizeAt + 4)], bgra: u.subarray(L.dataAt, L.dataAt + L.bytes)};
}

// Texture + full-frame sprite builders, shared with native-campaign-assets.mjs (journey card art).
export const spriteBuilders = {buildTexture, buildSprite};
