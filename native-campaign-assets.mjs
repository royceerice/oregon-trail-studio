// Native UI assets for an independent campaign (mode "campaign"), compiled after compileCampaign()
// has written the campaign rows into the staged GameDB.json.
//
// What it generates (all new packages live under /Game/Studio/Map/, stock packages are untouched
// except the two DataTables, which only gain rows):
//  - One map layout per leg: a clone of WBP_Maps_Layout_1 renamed to WBP_Studio<LegKey>, with every
//    stock town pin removed from the canvas and one pin per campaign town of that leg, listed by
//    CreateArrays in the order GetLegData returns them (breadth-first from the leg start).
//  - One background per leg: a clone of a stock leg background (legs[].map.base, default LegS01;
//    see MAP_BACKGROUNDS) renamed to T_Studio<LegKey>, with the leg's own pixels (optional) and its
//    roads painted along the wagon's travel lines.
//  - DT_LegMapVisuals: one row per leg (row = Legs.VisualLink = the leg key) pointing at its layout,
//    with the leg name from DBStringTable.
//  - DT_ScenarioVisuals: one row (row = Scenarios.VisualLink = the scenario key) that the journey
//    menu, the journey info screen and the end-of-journey screens read: title, description,
//    objective, success text, number of legs, difficulty label/icon/colour and shop flag.
//  - Optional town marker art (map-marker.mjs) and curved roads (map-curves.mjs), as in native-map.mjs.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readPackage, readProps, writePackage, addName, putName, addExport, addImport, renameName, dataTableRows} from './map-asset.mjs';
import {LAYOUT, MARKERS, ensureMapAssets, legOrder, canvasFromPercent, pixelFromCanvas, paintRoads, mapInternals as M} from './native-map.mjs';
import {compileMarkers, spriteBuilders, markerArt} from './map-marker.mjs';
import {compileItemArt, ITEM_VISUALS} from './own-items.mjs';
import {compileStagePlaces, PLACE_TABLE} from './stage-assets.mjs';
import {compileMadeGames} from './unreal-minigames.mjs';
import {PIVOT_BIAS, patchBaseLayout, bendVector, bezier} from './map-curves.mjs';

const content = 'TheOregonTrail/Content/';
const DBFILE = content + 'DB/GameDB.json';
export const LEG_VISUALS = content + 'DataTables/DT_LegMapVisuals';
export const SCENARIO_VISUALS = content + 'DataTables/DT_ScenarioVisuals';
const STUDIO = 'Studio/Map/';
const STRINGS = 'DBStringTable'; // ST_Database.csv, where compileCampaign() writes its strings
const DIFFICULTY_ROW = {Easy: 'S_Easy', Default: 'S_Default', Hard: 'S_Hard'};

// Stock leg-map backgrounds a leg can start from. All are single-export, uncompressed B8G8R8A8
// 1024x668 textures with one inline mip, so any of them clones like T_Map_LegS01_Background.
export const MAP_BACKGROUNDS = ['LegS01', 'LegS02', 'LegS03', 'LegS04', 'LegS05', 'Global', 'CT_Leg1', 'CT_Leg2', 'CT_Leg3', 'CT_Global', 'LostHollow', 'PushedWest', 'TallTales', 'WinterMigration'];
export const backgroundAsset = base => content + 'UI/Map/Backgrounds/T_Map_' + base + '_Background';
export function mapBackground(leg) {
  const base = leg.map?.base ?? 'LegS01';
  assert(MAP_BACKGROUNDS.includes(base), 'Unknown map background "' + base + '" for leg ' + (leg.id ?? leg.key) + '. Choose one of ' + MAP_BACKGROUNDS.join(', ') + '.');
  return base;
}

export function ensureCampaignAssets(cache, pak) {
  ensureMapAssets(cache, pak);
  const missing = [LEG_VISUALS, SCENARIO_VISUALS, ...MAP_BACKGROUNDS.map(backgroundAsset)].filter(rel => !['.uasset', '.uexp'].every(x => fs.existsSync(path.join(cache, rel + x))));
  if (!missing.length) return;
  if (!pak || !fs.existsSync(pak)) throw Error('Campaign UI assets are not extracted. Provide the game pak.');
  const args = ['unpack', '-q', '-f', '-o', cache];
  for (const rel of missing) args.push('-i', rel + '.uasset', '-i', rel + '.uexp');
  execFileSync(fileURLToPath(new URL('./tools/repak.exe', import.meta.url)), [...args, pak]);
}

const load = (cache, rel) => readPackage(path.join(cache, rel + '.uasset'), path.join(cache, rel + '.uexp'));

// --- Tagged-property row editing -------------------------------------------------------------
// A row is a run of tags; each tag is copied byte for byte unless replaced. Replacing a value
// rewrites the tag's Size field (tag start + 16).
function rowTags(pkg, buf, start, end) {
  const {props, end: stop} = readProps(pkg, buf, start, end);
  let o = start;
  const tags = props.map(p => { const t = {...p, start: o, end: p.valueOffset + p.size}; o = t.end; return t; });
  return {tags, end: stop};
}
function fstring(s) {
  if (!s) return Buffer.alloc(4);
  const ascii = /^[\x00-\x7f]*$/.test(s);
  const body = ascii ? Buffer.from(s + '\0', 'latin1') : Buffer.from(s + '\0', 'utf16le');
  const head = Buffer.alloc(4); head.writeInt32LE(ascii ? body.length : -(body.length / 2));
  return Buffer.concat([head, body]);
}
// FText history 11: a string-table reference.
function tableText(pkg, table, key) {
  const h = Buffer.alloc(13); h.writeUInt32LE(0, 0); h.writeInt8(11, 4); putName(pkg, h, 5, table);
  return Buffer.concat([h, fstring(key)]);
}
function withValue(buf, tag, value) {
  const head = Buffer.from(buf.subarray(tag.start, tag.valueOffset));
  head.writeInt32LE(value.length, 16);
  return Buffer.concat([head, value]);
}
const i32 = v => { const b = Buffer.alloc(4); b.writeInt32LE(v); return b; };

// Append rows to the DataTable of pkg. rows: [{name, build(tagsOfTemplate) -> Buffer[]}].
function appendRows(pkg, rows) {
  const e = pkg.exports.find(x => pkg.className(x) === 'DataTable');
  const {rows: all} = dataTableRows(pkg);
  const u = Buffer.from(pkg.data(e)), at = x => x - e.offset;
  const existing = new Set(all.map(r => r.name));
  const lastEnd = readProps(pkg, u, at(all.at(-1).offset), u.length).end;
  const countAt = at(all[0].offset) - 8 - 4;
  assert.equal(u.readInt32LE(countAt), all.length, 'DataTable row count');
  const added = rows.map(({name, parts}) => {
    assert(!existing.has(name), 'DataTable already has row ' + name);
    assert(!/_\d+$/.test(name), 'Row names must not end in _<number>');
    const head = Buffer.alloc(8); putName(pkg, head, 0, name);
    const none = Buffer.alloc(8); putName(pkg, none, 0, 'None');
    return Buffer.concat([head, ...parts, none]);
  });
  const data = Buffer.concat([u.subarray(0, lastEnd), ...added, u.subarray(lastEnd)]);
  data.writeInt32LE(all.length + added.length, countAt);
  e.data = data;
  return {table: e, rows: all, u, at};
}
function templateTags(pkg, table, rowName) {
  const e = pkg.exports.find(x => pkg.className(x) === 'DataTable');
  const {rows} = dataTableRows(pkg);
  const r = rows.find(x => x.name === rowName);
  assert(r, 'Template row missing: ' + rowName);
  const {tags} = rowTags(pkg, pkg.u, r.offset, e.offset + e.size);
  return Object.fromEntries(tags.map(t => [t.name.replace(/_\d+_[0-9A-F]{32}$/, ''), t]));
}

// --- DT_ScenarioVisuals: the journey card -----------------------------------------------------
// Stock UI art the card may use, read from the game pak's file list (cached per pak).
const CHARACTER_ICONS = 'UI/Common/Characters/', CARD_IMAGES = 'UI/Main/Backgrounds/';
const listed = new Map();
// Stock portrait and card sprite names. The listing is kept beside the extraction cache
// (stock-art.json) so the Studio can still offer and check them when the game pak is not present.
export function stockArt(pak, cache) {
  const saved = cache && path.join(cache, 'stock-art.json');
  if (pak && fs.existsSync(pak)) {
    if (!listed.has(pak)) {
      const out = execFileSync(fileURLToPath(new URL('./tools/repak.exe', import.meta.url)), ['list', pak], {maxBuffer: 1 << 28}).toString();
      const names = dir => new Set([...out.matchAll(new RegExp(content.replace(/\//g, '\\/') + dir + '([A-Za-z0-9_]+)\\.uasset', 'g'))].map(m => m[1]));
      listed.set(pak, {icons: names(CHARACTER_ICONS), cards: names(CARD_IMAGES)});
    }
    const art = listed.get(pak);
    if (saved && !fs.existsSync(saved) && fs.existsSync(cache)) fs.writeFileSync(saved, JSON.stringify({icons: [...art.icons].sort(), cards: [...art.cards].sort()}));
    return art;
  }
  if (saved && fs.existsSync(saved)) { const j = JSON.parse(fs.readFileSync(saved, 'utf8')); return {icons: new Set(j.icons), cards: new Set(j.cards)}; }
  return null;
}
// Choices for the Studio editor: journey card pictures and leg map backgrounds.
export function campaignArtCatalog(cache, pak) {
  const art = stockArt(pak, cache);
  return {cards: art ? [...art.cards].filter(n => /^S_Main_(Journey_[A-Za-z]+|Image\d)$/.test(n)).sort() : [], backgrounds: MAP_BACKGROUNDS, card: CARD, background: {w: 1024, h: 668}};
}
// Everything about a campaign's art that can be checked before building (the Studio's Stage step).
export function validateCampaignArt(project, {cache, pak, markers} = {}) {
  const c = project.campaign || {}, art = stockArt(pak, cache);
  if (c.card) cardImage(c, art);
  if (c.cardArt) cardArtPixels(c.cardArt);
  partyIcons(c.party, art);
  for (const [i, leg] of (project.legs || []).entries()) {
    mapBackground(leg);
    const m = leg.map || {};
    if (m.pixels) assert.equal(Buffer.from(String(m.pixels), 'base64').length, 1024 * 668 * 4, 'Leg ' + (i + 1) + ' background must be 1024 x 668 pixels.');
    for (const pin of Object.values(m.towns || {})) {
      for (const k of ['x', 'y']) assert(pin[k] == null || (pin[k] !== '' && Number.isFinite(+pin[k]) && +pin[k] >= 2 && +pin[k] <= 98), 'Map positions must be between 2 and 98 percent.');
      if (pin.bend) assert([pin.bend.x, pin.bend.y].every(v => Number.isFinite(v) && v >= 0 && v <= 100), 'Road bends must be inside the map.');
      if (pin.marker && markers) assert(markers.includes(pin.marker), 'Unknown map marker ' + pin.marker);
      if (pin.art) markerArt(pin.art);
    }
  }
}
const softPath = (dir, name) => '/Game/' + dir + name + '.' + name;
// Portraits for the card: the party's class and gender (S_Common_ButtonIcon_<Class>_<Female|Male>_01, or
// _02 for a class without a first one: the game has only _02 for Adventurers, and its own cards use it).
export function partyIcons(party, art) {
  return (party || []).map(p => {
    const names = ['_01', '_02'].map(n => 'S_Common_ButtonIcon_' + p.class + '_' + (p.gender === 'F' ? 'Female' : 'Male') + n);
    const name = names.find(n => art?.icons.has(n)) || names[0];
    if (art) assert(art.icons.has(name), 'No stock portrait for a ' + (p.gender === 'F' ? 'female ' : 'male ') + p.class);
    return softPath(CHARACTER_ICONS, name);
  });
}
// Card image: campaign.card names a stock journey image (S_Main_Journey_*, S_Main_Image*).
export function cardImage(c, art) {
  if (!c.card) return null;
  assert(/^S_Main_[A-Za-z0-9_]+$/.test(c.card), 'Journey card images are stock S_Main_* sprites.');
  if (art) assert(art.cards.has(c.card), 'Unknown journey card image ' + c.card);
  return softPath(CARD_IMAGES, c.card);
}
// Custom card art: campaign.cardArt = {width, height, pixels (base64 RGBA, row-major)}. It is
// cover-fitted (scaled to fill, centre-cropped) to the stock card size and shipped as
// /Game/Studio/Map/T_StudioCard_<scenario> (uncompressed, one inline mip) plus a full-frame
// PaperSprite S_StudioCard_<scenario>, like the stock S_Main_Journey_* card sprites.
export const CARD = {w: 839, h: 839, min: 64, max: 2048};
export function cardArtPixels(art) {
  assert(art && typeof art === 'object', 'Card art must be an object');
  const {width: w, height: h} = art;
  assert(Number.isInteger(w) && Number.isInteger(h) && Math.min(w, h) >= CARD.min && Math.max(w, h) <= CARD.max, 'Card images must be ' + CARD.min + '-' + CARD.max + ' pixels on each side.');
  const src = Buffer.from(String(art.pixels || ''), 'base64');
  assert.equal(src.length, w * h * 4, 'Card image data does not match its size.');
  const scale = Math.max(CARD.w / w, CARD.h / h), ox = (w * scale - CARD.w) / 2, oy = (h * scale - CARD.h) / 2;
  const out = Buffer.alloc(CARD.w * CARD.h * 4);
  for (let y = 0; y < CARD.h; y++) for (let x = 0; x < CARD.w; x++) {
    // Bilinear sample at the source position of this pixel's centre.
    const sx = Math.min(w - 1, Math.max(0, (x + .5 + ox) / scale - .5)), sy = Math.min(h - 1, Math.max(0, (y + .5 + oy) / scale - .5));
    const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), fx = sx - x0, fy = sy - y0;
    for (let c = 0; c < 4; c++) {
      const v = (src[(y0 * w + x0) * 4 + c] * (1 - fx) + src[(y0 * w + x1) * 4 + c] * fx) * (1 - fy) + (src[(y1 * w + x0) * 4 + c] * (1 - fx) + src[(y1 * w + x1) * 4 + c] * fx) * fy;
      out[(y * CARD.w + x) * 4 + c] = Math.round(v);
    }
  }
  return out;
}
export function compileCardArt(cache, scenario, art) {
  const tex = 'T_StudioCard_' + scenario, spr = 'S_StudioCard_' + scenario;
  assert(/^[A-Za-z0-9]+$/.test(scenario), 'Card art needs a native scenario key');
  const T = spriteBuilders.buildTexture(cache, tex, CARD.w, CARD.h, cardArtPixels(art));
  const S = spriteBuilders.buildSprite(cache, spr, tex, CARD.w, CARD.h);
  return {sprite: softPath(STUDIO, spr), files: [[content + STUDIO + tex + '.uasset', T.uasset], [content + STUDIO + tex + '.uexp', T.uexp], [content + STUDIO + spr + '.uasset', S.uasset], [content + STUDIO + spr + '.uexp', S.uexp]]};
}
function softValue(pkg, p) { const b = Buffer.alloc(8); putName(pkg, b, 0, p); return Buffer.concat([b, i32(0)]); }

export function scenarioVisualRow(cache, camp, c, legCount, hasShop, art = null, customCard = null) {
  const pkg = load(cache, SCENARIO_VISUALS);
  const base = templateTags(pkg, null, 'S_Default');
  const diff = templateTags(pkg, null, DIFFICULTY_ROW[c.difficulty ?? 'Default'] || 'S_Default');
  const u = pkg.u, s = camp.scenario;
  const order = Object.keys(base);
  const parts = order.map(k => {
    const t = base[k];
    switch (k) {
      case 'Title': return withValue(u, t, tableText(pkg, STRINGS, s + 'Title'));
      case 'Description': return withValue(u, t, tableText(pkg, STRINGS, s + 'Desc'));
      case 'Objectives': return withValue(u, t, Buffer.concat([i32(1), tableText(pkg, STRINGS, s + 'Obj')]));
      case 'SuccessDesc': return withValue(u, t, tableText(pkg, STRINGS, s + 'Win'));
      case 'NumLegs': return withValue(u, t, i32(legCount));
      case 'Unlocks': case 'UnlockImages': return withValue(u, t, i32(0));
      case 'Difficulty': case 'DifficultyIcon': case 'DifficultyTextColor': { const d = diff[k]; return Buffer.from(pkg.u.subarray(d.start, d.end)); }
      case 'Shop': { const b = Buffer.from(u.subarray(t.start, t.end)); b[t.boolOffset - t.start] = hasShop ? 1 : 0; return b; }
      case 'StartingCharacters': { const icons = partyIcons(c.party, art); return withValue(u, t, Buffer.concat([i32(icons.length), ...icons.map(p => softValue(pkg, p))])); }
      // The animated journey scene (WBP_JourneyAnim_*) is drawn over the card image; journeys with a
      // still image (S_Leg1-5, S03_Fiddle, S_TwoCamps) have none, so a chosen picture turns it off.
      case 'AnimationClass': return (customCard || c.card) ? withValue(u, t, softValue(pkg, 'None')) : Buffer.from(u.subarray(t.start, t.end));
      case 'ButtonImage': { const img = customCard || cardImage(c, art); return img ? withValue(u, t, softValue(pkg, img)) : Buffer.from(u.subarray(t.start, t.end)); }
      default: return Buffer.from(u.subarray(t.start, t.end));
    }
  });
  appendRows(pkg, [{name: camp.visual, parts}]);
  return writePackage(pkg);
}

// --- DT_LegMapVisuals: one row per leg ---------------------------------------------------------
export function legVisualRows(cache, legs) {
  const pkg = load(cache, LEG_VISUALS);
  const base = templateTags(pkg, null, 'Leg1');
  const e = pkg.exports.find(x => pkg.className(x) === 'DataTable');
  const stockClass = pkg.u.readInt32LE(base.Layout.valueOffset);
  const stockCdo = pkg.imports.findIndex(x => x.name === 'Default__WBP_Maps_Layout_1_C') ;
  assert(stockClass < 0 && stockCdo >= 0, 'Unexpected DT_LegMapVisuals imports');
  const rows = legs.map(leg => {
    const pkgPath = '/Game/' + STUDIO + leg.asset, cls = leg.asset + '_C';
    const p = addImport(pkg, '/Script/CoreUObject', 'Package', 0, pkgPath);
    const classRef = addImport(pkg, '/Script/UMG', 'WidgetBlueprintGeneratedClass', p, cls);
    const cdo = addImport(pkg, pkgPath, cls, p, 'Default__' + cls);
    // Mirror how the stock rows' layouts are preloaded by the table.
    for (const d of e.deps) {
      if (d.includes(stockClass)) d.push(classRef);
      if (d.includes(-(stockCdo + 1))) d.push(cdo);
    }
    const parts = Object.entries(base).map(([k, t]) => {
      if (k === 'Layout') { const b = Buffer.from(pkg.u.subarray(t.start, t.end)); b.writeInt32LE(classRef, t.valueOffset - t.start); return b; }
      if (k === 'Name') return withValue(pkg.u, t, tableText(pkg, STRINGS, leg.key + 'Name'));
      return Buffer.from(pkg.u.subarray(t.start, t.end));
    });
    return {name: leg.key, parts};
  });
  appendRows(pkg, rows);
  return writePackage(pkg);
}

// --- Leg layout + background --------------------------------------------------------------------
function cloneBackground(cache, asset, base, pixelsB64, roads, style) {
  const bg = load(cache, backgroundAsset(base));
  const oldHeader = bg.totalHeaderSize;
  renameName(bg, '/Game/UI/Map/Backgrounds/T_Map_' + base + '_Background', '/Game/' + STUDIO + asset);
  renameName(bg, 'T_Map_' + base + '_Background', asset);
  const exp = bg.exports[0];
  const data = Buffer.from(bg.data(exp));
  const tex = M.textureInfo(data);
  const pixels = data.subarray(tex.offset, tex.offset + tex.size);
  if (pixelsB64) {
    const rgba = Buffer.from(pixelsB64, 'base64');
    assert.equal(rgba.length, tex.size, 'Custom map backgrounds must be 1024x668 RGBA.');
    for (let i = 0; i < rgba.length; i += 4) { pixels[i] = rgba[i + 2]; pixels[i + 1] = rgba[i + 1]; pixels[i + 2] = rgba[i]; pixels[i + 3] = 255; }
  }
  paintRoads(pixels, roads.map(r => r.points ? {points: r.points.map(pixelFromCanvas)} : {a: pixelFromCanvas(r.from), b: pixelFromCanvas(r.to)}), style);
  // The inline mip's bulk-data offset and the platform-data skip offset are absolute file
  // positions; renaming changed the header size, so move both by the difference.
  assert.equal(bg.exports.length, 1, 'Background must be a single-export package');
  let p = readProps(bg, data, 0, data.length).end + 4 + 4;
  assert.equal(data.readInt32LE(p), 1, 'Background is not cooked'); p += 4;
  assert.equal(bg.fname(data, p), 'PF_B8G8R8A8'); p += 8;
  const skipAt = p, bulkAt = tex.offset - 8;
  exp.data = data;
  const delta = BigInt(writePackage(bg).uasset.length - oldHeader);
  data.writeBigInt64LE(data.readBigInt64LE(skipAt) + delta, skipAt);
  data.writeBigInt64LE(data.readBigInt64LE(bulkAt) + delta, bulkAt);
  const out = writePackage(bg);
  assert.equal(Number(out.uasset.length), Number(oldHeader) + Number(delta));
  assert.equal(Number(data.readBigInt64LE(bulkAt)), out.uasset.length + tex.offset, 'Background bulk offset');
  return out;
}

// Town pins on one leg map must not sit on top of each other: the pins would hide each other and the
// wagon would have no distance to travel. legs = campaignLegs(project) (members in breadth-first
// order, as the layout builder places them).
export const PIN_SPACING = 64; // canvas units (2048 x 1336 canvas), about 3% of the map width
export function checkPinSpacing(project, legs, nameOf = id => id) {
  for (const leg of legs) {
    const pins = project.legs[leg.index].map?.towns || {};
    const at = leg.members.map((id, k) => {
      const t = pins[id];
      return t && Number.isFinite(+t.x) && Number.isFinite(+t.y) ? canvasFromPercent(+t.x, +t.y) : defaultPosition(k, leg.members.length);
    });
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++)
      assert(Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y) >= PIN_SPACING, nameOf(leg.members[i]) + ' and ' + nameOf(leg.members[j]) + ' are on the same spot on the leg ' + (leg.index + 1) + ' map. Drag one of them apart.');
  }
}

// Spread towns without explicit positions left-to-right in breadth-first order.
function defaultPosition(i, n) {
  const x = n > 1 ? 85 - 70 * i / (n - 1) : 50, y = 50 + (i % 2 ? 14 : -14);
  return canvasFromPercent(x, y);
}

function buildLayout(cache, leg, order, townOf, nameOf, db) {
  const pkg = load(cache, LAYOUT);
  const cls = leg.asset + '_C';
  renameName(pkg, 'WBP_Maps_Layout_1_C', cls);
  renameName(pkg, 'Default__WBP_Maps_Layout_1_C', 'Default__' + cls);
  renameName(pkg, '/Game/UI/Map/Backgrounds/T_Map_LegS01_Background', '/Game/' + STUDIO + leg.background);
  renameName(pkg, 'T_Map_LegS01_Background', leg.background);
  const exp = n => pkg.exports.find(e => e.name === n);
  const stockNodes = M.createArraysNodes(pkg).names.map(x => x.name);
  const tmplNode = exp('KansasRiver'), tmplSlot = pkg.exports[M.propsOf(pkg, pkg.data(tmplNode)).Slot.value.ref - 1];
  const canvas = exp('Canvas'), slotOwner = tmplSlot.outer;
  // Take every stock pin off the canvas: the leg shows only its own towns.
  const stockSlots = new Set(stockNodes.map(n => M.propsOf(pkg, pkg.data(exp(n))).Slot.value.ref));
  {
    const u = pkg.data(canvas);
    const p = readProps(pkg, u, 0, u.length).props.find(x => x.name === 'Slots');
    const keep = p.value.map(x => x.value.ref).filter(r => !stockSlots.has(r));
    const body = Buffer.concat([i32(keep.length), ...keep.map(i32)]);
    const data = Buffer.concat([u.subarray(0, p.valueOffset), body, u.subarray(p.valueOffset + p.size)]);
    data.writeInt32LE(body.length, p.valueOffset - 17);
    canvas.data = data;
  }
  const town = leg.map?.towns || {};
  const nodes = [], slots = [], geometry = new Map();
  order.forEach((loc, k) => {
    const id = townOf.get(loc);
    assert(id, 'Leg ' + leg.id + ' contains ' + loc + ', which is not a campaign town.');
    const t = town[id];
    let at;
    if (t && Number.isFinite(+t.x) && Number.isFinite(+t.y)) {
      assert(t.x >= 2 && t.x <= 98 && t.y >= 2 && t.y <= 98, 'Map positions must be between 2 and 98 percent.');
      at = canvasFromPercent(+t.x, +t.y);
    } else at = defaultPosition(k, order.length);
    const name = 'StudioTown' + M.letters(k), slotName = 'StudioSlot' + M.letters(k);
    const nodeData = Buffer.from(pkg.data(tmplNode));
    const np = M.propsOf(pkg, nodeData);
    for (const key of ['WagonDepartPoint', 'WagonArrivePoint', 'ButtonPoint', 'PinPoint', 'TitlePoint']) M.patchVector(nodeData, np[key], M.CUSTOM_NODE[key]);
    nodeData.writeFloatLE(M.CUSTOM_NODE.ButtonScale, np.ButtonScale.valueOffset);
    const nodeIndex = addExport(pkg, tmplNode, {name, data: nodeData});
    const slotData = Buffer.from(pkg.data(tmplSlot));
    const sp = M.propsOf(pkg, slotData);
    const off = sp.LayoutData.value.find(p => p.name === 'Offsets').value;
    slotData.writeFloatLE(at.x, off.find(p => p.name === 'Left').valueOffset);
    slotData.writeFloatLE(at.y, off.find(p => p.name === 'Top').valueOffset);
    slotData.writeInt32LE(nodeIndex, sp.Content.valueOffset);
    const slotIndex = addExport(pkg, tmplSlot, {name: slotName, outer: slotOwner});
    pkg.exports[slotIndex - 1].data = slotData;
    nodeData.writeInt32LE(slotIndex, np.Slot.valueOffset);
    pkg.exports[nodeIndex - 1].deps = tmplNode.deps.map(d => d.map(x => x === tmplSlot.index ? slotIndex : x));
    pkg.exports[slotIndex - 1].deps = tmplSlot.deps.map(d => d.map(x => x === tmplNode.index ? nodeIndex : x));
    nodes.push(name); slots.push(slotIndex);
    geometry.set(loc, {node: name, pos: at, depart: M.CUSTOM_NODE.WagonDepartPoint, arrive: M.CUSTOM_NODE.WagonArrivePoint, title: M.CUSTOM_NODE.TitlePoint, town: id, name: nameOf.get(id), exportIndex: nodeIndex});
  });
  // Roads of this leg, drawn where the wagon's centre travels (see native-map.mjs).
  const roads = [], bends = new Map();
  for (const [route, r] of Object.entries(db.Routes)) {
    if (!leg.routeKeys.has(route)) continue;
    const a = geometry.get(r.Start), b = geometry.get(r.End);
    if (!a || !b) continue;
    const from = {x: a.pos.x + a.depart.x + M.WAGON_HALF.x, y: a.pos.y + a.depart.y + M.WAGON_HALF.y};
    const to = {x: b.pos.x + b.arrive.x, y: b.pos.y + b.arrive.y};
    const bend = town[b.town]?.bend;
    if (bend && !bends.has(r.End)) {
      assert(Number.isFinite(+bend.x) && Number.isFinite(+bend.y) && bend.x >= 0 && bend.x <= 100 && bend.y >= 0 && bend.y <= 100, 'Road bends must be inside the map.');
      bends.set(r.End, bendVector(from, to, canvasFromPercent(+bend.x, +bend.y)));
    }
    const D = bends.get(r.End);
    roads.push({route, start: r.Start, end: r.End, miles: r.Distance, from, to, ...(D ? {bend: D, points: bezier(from, to, D)} : {})});
  }
  for (const [loc, D] of bends) {
    const e = pkg.exports[geometry.get(loc).exportIndex - 1], u = pkg.data(e);
    const end = readProps(pkg, u, 0, u.length).end - 8;
    assert.equal(pkg.fname(u, end), 'None');
    const tag = Buffer.alloc(8 + 8 + 8 + 8 + 16 + 1 + 8);
    putName(pkg, tag, 0, 'RenderTransformPivot'); putName(pkg, tag, 8, 'StructProperty'); tag.writeInt32LE(8, 16);
    putName(pkg, tag, 24, 'Vector2D'); tag.writeFloatLE(D.x + PIVOT_BIAS, 49); tag.writeFloatLE(D.y + PIVOT_BIAS, 53);
    e.data = Buffer.concat([u.subarray(0, end), tag, u.subarray(end)]);
  }
  M.addToSlotsArray(pkg, canvas, slots);
  M.addClassVariables(pkg, 'KansasRiver', nodes);
  M.rewriteCreateArrays(pkg, nodes);
  return {layout: writePackage(pkg), roads, bends: bends.size, geometry};
}

// Shared files several compiles of one pack may write. Data tables are read from the stage when an
// earlier compile (a branch, another campaign) already added rows, so all rows land in one table; the
// patched base layout is the same for everyone and is written once.
const CHAINED_TABLES = () => [MARKERS, LEG_VISUALS, SCENARIO_VISUALS, ITEM_VISUALS, PLACE_TABLE];
const BASE_LAYOUT_REL = content + 'UI/Map/WBP_Map_Base_Layout';

export function compileCampaignAssets(project, camp, stage, cache, {pak} = {}) {
  ensureCampaignAssets(cache, pak);
  const tableDir = rel => fs.existsSync(path.join(stage, rel + '.uasset')) ? stage : cache;
  const shared = new Set([DBFILE, ...CHAINED_TABLES().flatMap(t => [t + '.uasset', t + '.uexp'])]);
  const c = project.campaign;
  let dbText = fs.readFileSync(path.join(stage, DBFILE), 'utf8');
  const db = JSON.parse(dbText);
  const townOf = new Map([...camp.ids].filter(([id]) => (project.trail || []).some(t => t.id === id)).map(([id, key]) => [key, id]));
  const nameOf = new Map((project.trail || []).map(t => [t.id, t.name]));
  checkPinSpacing(project, camp.legs, id => nameOf.get(id));
  const files = [], summary = {legs: []};
  let curved = false;
  const legs = camp.legs.map((leg, i) => ({...leg, asset: 'WBP_Studio' + leg.key, background: 'T_Studio' + leg.key, routeKeys: new Set(leg.routes.map(r => camp.routeIds.get(r.id)))}));
  for (const leg of legs) {
    assert.equal(db.Legs[leg.key].VisualLink, leg.key, 'Campaign legs must use their own map visual');
    const {order, unreachable} = legOrder(db, leg.key);
    assert(!unreachable.length, 'Every town of leg ' + leg.id + ' must be reachable from its start.');
    const built = buildLayout(cache, leg, order, townOf, nameOf, db);
    const bg = cloneBackground(cache, leg.background, mapBackground(leg), leg.map?.pixels, built.roads, leg.map?.roadStyle);
    files.push([content + STUDIO + leg.asset + '.uasset', built.layout.uasset], [content + STUDIO + leg.asset + '.uexp', built.layout.uexp]);
    files.push([content + STUDIO + leg.background + '.uasset', bg.uasset], [content + STUDIO + leg.background + '.uexp', bg.uexp]);
    curved ||= built.bends > 0;
    summary.legs.push({key: leg.key, asset: leg.asset, order: order.map(l => nameOf.get(townOf.get(l))), roads: built.roads.length, bends: built.bends, curved: built.roads.filter(r => r.bend).map(r => r.route)});
  }
  const L = legVisualRows(tableDir(LEG_VISUALS), legs);
  files.push([LEG_VISUALS + '.uasset', L.uasset], [LEG_VISUALS + '.uexp', L.uexp]);
  if (camp.visual === camp.scenario) {
    const hasShop = (project.trail || []).some(t => (t.store?.type ?? 'copy') !== 'none');
    const card = c.cardArt ? compileCardArt(cache, camp.scenario, c.cardArt) : null;
    if (card) files.push(...card.files);
    const S = scenarioVisualRow(tableDir(SCENARIO_VISUALS), camp, c, legs.length, hasShop, stockArt(pak, cache), card?.sprite);
    files.push([SCENARIO_VISUALS + '.uasset', S.uasset], [SCENARIO_VISUALS + '.uexp', S.uexp]);
  }
  if (curved) {
    const b = patchBaseLayout(cache), staged = path.join(stage, BASE_LAYOUT_REL);
    if (fs.existsSync(staged + '.uasset')) assert(fs.readFileSync(staged + '.uasset').equals(b.uasset) && fs.readFileSync(staged + '.uexp').equals(b.uexp), 'A different WBP_Map_Base_Layout is already staged.');
    else files.push([BASE_LAYOUT_REL + '.uasset', b.uasset], [BASE_LAYOUT_REL + '.uexp', b.uexp]);
  }
  // Town pins are per leg, like the game's LegLocations rows: legs[].map.towns[id].marker (an existing
  // DT_LegLocationVisuals row) or .art (generated by map-marker.mjs). Generated art is one sprite per
  // town; if legs give the same town different pictures, the last leg's picture is used.
  const withArt = {};
  for (const l of legs) for (const [id, pin] of Object.entries(l.map?.towns || {})) if (pin?.art) withArt[id] = {art: pin.art};
  const markerDir = tableDir(MARKERS);
  const art = compileMarkers({trail: project.trail, nativeMap: {towns: withArt}}, cache, camp.ids, MARKERS, markerDir);
  files.push(...art.files);
  const known = new Set(dataTableRows(load(markerDir, MARKERS)).rows.map(r => r.name));
  for (const r of art.rows.values()) known.add(r);
  for (const leg of legs) for (const loc of legOrder(db, leg.key).order) {
    const id = townOf.get(loc), pin = leg.map?.towns?.[id] || {}, marker = pin.art ? art.rows.get(id) : pin.marker;
    if (!marker) continue;
    assert(known.has(marker), 'Unknown map marker ' + marker);
    // Rows are written in the database's own layout ("key" : {\n      "VisualLink" : "..."}).
    const row = new RegExp('"' + (leg.key + '#' + loc).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"\\s*:\\s*\\{\\s*"VisualLink"\\s*:\\s*"', 'g');
    const hits = [...dbText.matchAll(row)];
    assert.equal(hits.length, 1, 'Campaign LegLocations row not found for ' + leg.key + '#' + loc);
    const start = hits[0].index + hits[0][0].length, end = dbText.indexOf('"', start);
    dbText = dbText.slice(0, start) + marker + dbText.slice(end);
  }
  JSON.parse(dbText);
  files.push([DBFILE, dbText]);
  files.push(...compileItemArt(project, camp.items, cache, tableDir, {pak}));
  files.push(...compileStagePlaces(project, db, cache, tableDir, {pak}));
  files.push(...compileMadeGames(project, stage, cache));
  for (const [rel, data] of files) {
    const dest = path.join(stage, rel);
    if (!shared.has(rel)) assert(!fs.existsSync(dest), 'Campaign assets conflict with staged ' + rel);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, data);
  }
  return {files: files.map(f => f[0]), summary};
}
