// Native leg-map compiler for native branch projects (mode "branch").
// Runs after compileBranch() has written the merged GameDB.json into the stage. It rebuilds the
// Leg 1 map widget (WBP_Maps_Layout_1) so that every Leg 1 location, stock and custom, has its own
// WBP_Map_Node pin, in the exact order the game's GetLegData returns them, and repaints the Leg 1
// background (T_Map_LegS01_Background) with the branch roads drawn along the wagon's travel lines.
//
// How the stock map works (see CLAUDE_PROGRESS.md for the disassembly):
//  - WBP_Map_Base_Layout.SetData pairs Locations[i] (from the layout's CreateArrays) with
//    GetLegData(Leg).LegLocations[i] by index. GetLegData returns the leg's locations breadth-first
//    from Legs[Leg].Start over the Routes table.
//  - The wagon (WBP_Map_CurrentPosition, 100x30, top-left aligned) rests at node + WagonDepartPoint
//    and tweens in a straight line to nextNode + WagonArrivePoint - size/2. Its centre therefore
//    travels from node + depart + (50,15) to next + arrive. Roads are painted on exactly that line.
//  - Canvas units: the background image fills 2048x1336 centred on the canvas; the texture is
//    1024x668, so pixel = ((x + 1024) / 2, (y + 668) / 2).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {readPackage, readProps, writePackage, addName, putName, addExport, dataTableRows} from './map-asset.mjs';
import {MARKER_ASSETS, compileMarkers} from './map-marker.mjs';
import {BASE_LAYOUT, PIVOT_BIAS, patchBaseLayout, bendVector, bezier} from './map-curves.mjs';

const content = 'TheOregonTrail/Content/';
export const LAYOUT = content + 'UI/Map/Layouts/WBP_Maps_Layout_1';
export const BACKGROUND = content + 'UI/Map/Backgrounds/T_Map_LegS01_Background';
export const MARKERS = content + 'DataTables/DT_LegLocationVisuals';
const DBFILE = content + 'DB/GameDB.json';
const LEG = 'Leg1';
const CANVAS = {w: 2048, h: 1336}, TEX = {w: 1024, h: 668};
const WAGON_HALF = {x: 50, y: 15};
// Default custom-town region (canvas units). The south band between Independence and Fort Kearny.
export const DEFAULT_REGION = {left: -560, right: 600, top: 150, bottom: 380};
const CUSTOM_NODE = {
  WagonDepartPoint: {x: -50, y: 30}, WagonArrivePoint: {x: 0, y: 45},
  ButtonPoint: {x: 0, y: 0}, PinPoint: {x: 0, y: -40}, TitlePoint: {x: 0, y: 100}, ButtonScale: 0.4,
};

export function ensureMapAssets(cache, pak) {
  const missing = [LAYOUT, BACKGROUND, MARKERS, BASE_LAYOUT, ...MARKER_ASSETS].filter(rel => !['.uasset', '.uexp'].every(x => fs.existsSync(path.join(cache, rel + x))));
  if (!missing.length) return;
  if (!pak || !fs.existsSync(pak)) throw Error('Native map assets are not extracted. Provide the game pak.');
  const args = ['unpack', '-q', '-f', '-o', cache];
  for (const rel of missing) args.push('-i', rel + '.uasset', '-i', rel + '.uexp');
  execFileSync(fileURLToPath(new URL('./tools/repak.exe', import.meta.url)), [...args, pak]);
}

// Breadth-first location order from the leg start, following Routes in table order.
export function legOrder(db, leg = LEG) {
  const prefix = leg + '#';
  const members = Object.keys(db.LegLocations).filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length));
  const inLeg = new Set(members), start = db.Legs[leg].Start;
  assert(inLeg.has(start), 'Leg start missing from LegLocations');
  const order = [start], seen = new Set(order);
  for (let i = 0; i < order.length; i++)
    for (const r of Object.values(db.Routes))
      if (r.Start === order[i] && inLeg.has(r.End) && !seen.has(r.End)) { seen.add(r.End); order.push(r.End); }
  return {order, unreachable: members.filter(m => !seen.has(m))};
}

const letters = n => { let s = ''; n++; while (n > 0) { n--; s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26); } return s; };

function functionScript(pkg, e) {
  const u = pkg.data(e);
  for (const trailer of [12, 14]) {
    const end = u.length - trailer;
    if (u[end - 1] !== 0x53) continue;
    for (let n = 1; n < u.length - 20; n++)
      if (u.readInt32LE(end - n - 4) === n && u[end - n] === 0x31) return {u, start: end - n, end};
  }
  throw Error('CreateArrays bytecode not found');
}

// Read the node variable names listed by CreateArrays (EX_SetArray of EX_InstanceVariable).
function createArraysNodes(pkg) {
  const fn = pkg.exports.find(e => e.name === 'CreateArrays' && pkg.className(e) === 'Function');
  const {u, start} = functionScript(pkg, fn);
  let o = start + 1;
  assert.equal(u[o], 0x00, 'Expected local array target');
  o += 1 + 4 + 8 * u.readInt32LE(o + 1) + 4;
  const listStart = o, names = [];
  while (u[o] === 0x01) {
    assert.equal(u.readInt32LE(o + 1), 1);
    names.push({name: pkg.fname(u, o + 5), owner: u.readInt32LE(o + 13)});
    o += 17;
  }
  assert.equal(u[o], 0x32, 'Expected EX_EndArray');
  return {fn, listStart, listEnd: o, names};
}

function rewriteCreateArrays(pkg, nodeNames) {
  const {fn, listStart, listEnd, names} = createArraysNodes(pkg);
  const {u, start} = functionScript(pkg, fn);
  const owner = names[0].owner;
  const list = Buffer.concat(nodeNames.map(n => { const x = Buffer.alloc(17); x[0] = 0x01; x.writeInt32LE(1, 1); putName(pkg, x, 5, n); x.writeInt32LE(owner, 13); return x; }));
  const delta = nodeNames.length - names.length;
  const data = Buffer.concat([u.subarray(0, listStart), list, u.subarray(listEnd)]);
  data.writeInt32LE(u.readInt32LE(start - 8) + 9 * delta, start - 8); // in-memory bytecode size
  data.writeInt32LE(u.readInt32LE(start - 4) + 17 * delta, start - 4); // serialized size
  fn.data = data;
}

// Append ObjectProperty variables (copied from an existing node variable) to the generated class.
function addClassVariables(pkg, templateName, newNames) {
  const cls = pkg.exports.find(e => pkg.className(e) === 'WidgetBlueprintGeneratedClass');
  const u = pkg.data(cls);
  let o = readProps(pkg, u, 0, u.length).end + 4 + 4; // HasGuid, SuperStruct
  o += 4 + 4 * u.readInt32LE(o); // Children
  const countAt = o, count = u.readInt32LE(o); o += 4;
  let template = null;
  for (let j = 0; j < count; j++) {
    const s = o, type = pkg.fname(u, o), name = pkg.fname(u, o + 8);
    assert(type === 'ObjectProperty', 'Unexpected class property ' + type);
    o += 16 + 4 + 4 + 4 + 8 + 2 + 8 + 1 + 4;
    if (name === templateName) template = u.subarray(s, o);
  }
  assert(template, 'Template variable missing');
  const added = newNames.map(n => { const r = Buffer.from(template); putName(pkg, r, 8, n); return r; });
  const data = Buffer.concat([u.subarray(0, o), ...added, u.subarray(o)]);
  data.writeInt32LE(count + newNames.length, countAt);
  cls.data = data;
}

function propsOf(pkg, data) { return Object.fromEntries(readProps(pkg, data, 0, data.length).props.map(p => [p.name, p])); }

function patchVector(data, prop, v) { data.writeFloatLE(v.x, prop.valueOffset); data.writeFloatLE(v.y, prop.valueOffset + 4); }

function addToSlotsArray(pkg, canvas, slotIndexes) {
  const u = pkg.data(canvas);
  const p = readProps(pkg, u, 0, u.length).props.find(x => x.name === 'Slots');
  const count = u.readInt32LE(p.valueOffset);
  const extra = Buffer.alloc(4 * slotIndexes.length); slotIndexes.forEach((v, j) => extra.writeInt32LE(v, 4 * j));
  const end = p.valueOffset + p.size;
  const data = Buffer.concat([u.subarray(0, end), extra, u.subarray(end)]);
  data.writeInt32LE(count + slotIndexes.length, p.valueOffset);
  data.writeInt32LE(p.size + extra.length, p.valueOffset - 17); // tag Size (inner type FName + guid flag follow it)
  canvas.data = data;
  canvas.deps[1].push(...slotIndexes);
}

export function canvasFromPercent(x, y) { return {x: x / 100 * CANVAS.w - CANVAS.w / 2, y: y / 100 * CANVAS.h - CANVAS.h / 2}; }
export function pixelFromCanvas(p) { return {x: (p.x + CANVAS.w / 2) * TEX.w / CANVAS.w, y: (p.y + CANVAS.h / 2) * TEX.h / CANVAS.h}; }

// Choose canvas positions for custom towns: explicit nativeMap.towns[id] (percent of the map),
// otherwise the planning sketch scaled into DEFAULT_REGION.
export function placeTowns(project) {
  const custom = project.trail;
  const explicit = project.nativeMap?.towns || {};
  const xs = custom.map(t => +t.x || 50), ys = custom.map(t => +t.y || 50);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const r = project.nativeMap?.region || DEFAULT_REGION;
  for(const k of ['left','right','top','bottom'])assert(Number.isFinite(r[k])&&Math.abs(r[k])<=(['left','right'].includes(k)?1024:668),'Invalid map region');
  const out = new Map();
  custom.forEach((t, i) => {
    const e = explicit[t.id];
    if (e && Number.isFinite(+e.x) && Number.isFinite(+e.y)) {
      assert(e.x >= 2 && e.x <= 98 && e.y >= 2 && e.y <= 98, 'Map positions must be between 2 and 98 percent.');
      out.set(t.id, canvasFromPercent(+e.x, +e.y));
    } else {
      out.set(t.id, {
        x: x1 > x0 ? r.left + (xs[i] - x0) / (x1 - x0) * (r.right - r.left) : (r.left + r.right) / 2,
        y: y1 > y0 ? r.top + (ys[i] - y0) / (y1 - y0) * (r.bottom - r.top) : (r.top + r.bottom) / 2,
      });
    }
  });
  return out;
}

// --- Background painting ---------------------------------------------------------------
function textureInfo(u) {
  const i = u.indexOf('PF_B8G8R8A8\0');
  assert(i > 0, 'Unexpected background pixel format');
  let p = i + 12 + 4;
  assert.equal(u.readInt32LE(p), 1, 'Unexpected background mip count'); p += 4;
  p += 4; const flags = u.readUInt32LE(p); p += 4; const n = u.readInt32LE(p); p += 4 + 4 + 8;
  assert(flags & 0x40, 'Background is not inline');
  assert.equal(n, TEX.w * TEX.h * 4);
  assert.equal(u.readInt32LE(p + n), TEX.w); assert.equal(u.readInt32LE(p + n + 4), TEX.h);
  return {offset: p, size: n};
}

function blend(px, x, y, rgb, a) {
  if (x < 0 || y < 0 || x >= TEX.w || y >= TEX.h || a <= 0) return;
  const o = (y * TEX.w + x) * 4; // BGRA
  px[o] = px[o] * (1 - a) + rgb[2] * a; px[o + 1] = px[o + 1] * (1 - a) + rgb[1] * a; px[o + 2] = px[o + 2] * (1 - a) + rgb[0] * a;
}

// Anti-aliased capsule stroke along a segment, optionally dashed (dash/gap in pixels).
function stroke(px, a, b, width, rgb, dash, phase = 0) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, r = width / 2;
  const minX = Math.floor(Math.min(a.x, b.x) - r - 1), maxX = Math.ceil(Math.max(a.x, b.x) + r + 1);
  const minY = Math.floor(Math.min(a.y, b.y) - r - 1), maxY = Math.ceil(Math.max(a.y, b.y) + r + 1);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    let t = ((x + .5 - a.x) * dx + (y + .5 - a.y) * dy) / (len * len);
    t = Math.max(0, Math.min(1, t));
    if (dash && (phase + t * len) % (dash[0] + dash[1]) > dash[0]) continue;
    const d = Math.hypot(x + .5 - (a.x + t * dx), y + .5 - (a.y + t * dy));
    blend(px, x, y, rgb, Math.max(0, Math.min(1, r - d + .5)));
  }
}

// segments: {a, b} straight roads or {points: [...]} polylines (pixel coordinates).
export function paintRoads(pixels, segments, style = {}) {
  const edge = style.edge || [74, 52, 30], fill = style.fill || [222, 196, 140];
  const lines = segments.map(s => s.points || [s.a, s.b]);
  for (const l of lines) for (let i = 1; i < l.length; i++) stroke(pixels, l[i - 1], l[i], 7, edge);
  for (const l of lines) { // dash phase continues along the whole polyline
    let run = 0;
    for (let i = 1; i < l.length; i++) { stroke(pixels, l[i - 1], l[i], 4, fill, [9, 6], run); run += Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y); }
  }
  for (const l of lines) for (const p of [l[0], l.at(-1)]) { stroke(pixels, p, p, 9, edge); stroke(pixels, p, p, 5, fill); }
}

// --- Main entry ---------------------------------------------------------------------------
// project: the branch project; stage: directory holding the compiled GameDB.json; ids: Map of
// project town id -> native location key (compileBranch().ids). Returns a summary with the
// expected runtime layout, which work/map-verify.mjs checks against the headless probe.
function nodeReaders(pkg){
  const exp = n => pkg.exports.find(e => e.name === n);
  const pos = name => {
    const slot = pkg.exports[propsOf(pkg, pkg.data(exp(name))).Slot.value.ref - 1];
    const o = propsOf(pkg, pkg.data(slot)).LayoutData.value.find(p => p.name === 'Offsets').value;
    const f = n => o.find(p => p.name === n)?.value ?? 0;
    return {x: f('Left'), y: f('Top')};
  };
  const offsets = name => { const p = propsOf(pkg, pkg.data(exp(name))); return {title:p.TitlePoint?.value||{x:0,y:0},depart: p.WagonDepartPoint.value, arrive: p.WagonArrivePoint.value}; };

  return {pos,offsets};
}
export function mapEditorData(cache,pak){
  ensureMapAssets(cache,pak);
  const read=rel=>readPackage(path.join(cache,rel+'.uasset'),path.join(cache,rel+'.uexp'));
  const markers=dataTableRows(read(MARKERS)).rows.map(r=>r.name);
  const pkg=read(LAYOUT), {pos,offsets}=nodeReaders(pkg);
  const db=JSON.parse(fs.readFileSync(path.join(cache,DBFILE),'utf8'));
  const nodes=createArraysNodes(pkg).names;
  const stock=legOrder(db).order.map((loc,i)=>{
    const name=nodes[i].name;
    return {loc,pos:pos(name),...offsets(name)};
  });
  return {stock,markers,canvas:CANVAS,custom:CUSTOM_NODE,half:WAGON_HALF};
}

export function compileNativeMap(project, stage, cache, ids, {pak} = {}) {
  ensureMapAssets(cache, pak);
  const db = JSON.parse(fs.readFileSync(path.join(stage, DBFILE), 'utf8'));
  const stockDb = JSON.parse(fs.readFileSync(path.join(cache, DBFILE), 'utf8'));
  const pkg = readPackage(path.join(cache, LAYOUT + '.uasset'), path.join(cache, LAYOUT + '.uexp'));
  const stock = legOrder(stockDb), run = legOrder(db);
  assert(!stock.unreachable.length && !run.unreachable.length, 'Every Leg 1 town must be reachable from Independence.');
  const stockNodes = createArraysNodes(pkg).names.map(x => x.name);
  assert.equal(stockNodes.length, stock.order.length, 'Stock Leg 1 map changed');
  const nodeFor = new Map(stock.order.map((loc, i) => [loc, stockNodes[i]]));
  const townFor = new Map([...ids].map(([town, loc]) => [loc, project.trail.find(t => t.id === town)]));
  const placed = placeTowns(project);
  const exp = n => pkg.exports.find(e => e.name === n);
  const tmplNode = exp('KansasRiver'), tmplSlot = pkg.exports[propsOf(pkg, pkg.data(tmplNode)).Slot.value.ref - 1];
  const canvas = exp('Canvas'), slotOwner = tmplSlot.outer;
  const nodes = [], newNames = [], newSlots = [], geometry = new Map();
  let k = 0;
  const {pos,offsets}=nodeReaders(pkg);
  for (const loc of run.order) {
    if (nodeFor.has(loc)) { const n = nodeFor.get(loc); nodes.push(n); geometry.set(loc, {node: n, pos: pos(n), ...offsets(n), stock: true}); continue; }
    const town = townFor.get(loc);
    assert(town, 'Leg 1 contains ' + loc + ', which is neither stock nor part of this branch.');
    const name = 'StudioTown' + letters(k), slotName = 'StudioSlot' + letters(k); k++;
    const at = placed.get(town.id);
    // Node widget: copy of the KansasRiver pin with custom geometry.
    const nodeData = Buffer.from(pkg.data(tmplNode));
    const np = propsOf(pkg, nodeData);
    for (const key of ['WagonDepartPoint', 'WagonArrivePoint', 'ButtonPoint', 'PinPoint', 'TitlePoint']) patchVector(nodeData, np[key], CUSTOM_NODE[key]);
    nodeData.writeFloatLE(CUSTOM_NODE.ButtonScale, np.ButtonScale.valueOffset);
    const nodeIndex = addExport(pkg, tmplNode, {name, data: nodeData});
    // Canvas slot holding it.
    const slotData = Buffer.from(pkg.data(tmplSlot));
    const sp = propsOf(pkg, slotData);
    const off = sp.LayoutData.value.find(p => p.name === 'Offsets').value;
    slotData.writeFloatLE(at.x, off.find(p => p.name === 'Left').valueOffset);
    slotData.writeFloatLE(at.y, off.find(p => p.name === 'Top').valueOffset);
    slotData.writeInt32LE(nodeIndex, sp.Content.valueOffset);
    const slotIndex = addExport(pkg, tmplSlot, {name: slotName, outer: slotOwner});
    pkg.exports[slotIndex - 1].data = slotData;
    nodeData.writeInt32LE(slotIndex, np.Slot.valueOffset);
    // Preload dependencies mirror the template's, pointing at the new pair.
    pkg.exports[nodeIndex - 1].deps = tmplNode.deps.map(d => d.map(x => x === tmplSlot.index ? slotIndex : x));
    pkg.exports[slotIndex - 1].deps = tmplSlot.deps.map(d => d.map(x => x === tmplNode.index ? nodeIndex : x));
    newNames.push(name); newSlots.push(slotIndex); nodes.push(name);
    geometry.set(loc, {node: name, pos: at, title:CUSTOM_NODE.TitlePoint, depart: CUSTOM_NODE.WagonDepartPoint, arrive: CUSTOM_NODE.WagonArrivePoint, town: town.id, name: town.name, exportIndex: nodeIndex});
  }
  // Roads: every Leg 1 route touching a branch town, drawn where the wagon's centre travels.
  // nativeMap.towns[id].bend (map percent) is the control point of the first road arriving at that
  // town; it fixes the town's curve vector D, which every road into the town then shares
  // (map-curves.mjs). Roads into stock towns stay straight.
  const roads = [], bends = new Map(), warnings = [];
  for (const [id, r] of Object.entries(db.Routes)) {
    const a = geometry.get(r.Start), b = geometry.get(r.End);
    if (!a || !b || (a.stock && b.stock)) continue;
    const from = {x: a.pos.x + a.depart.x + WAGON_HALF.x, y: a.pos.y + a.depart.y + WAGON_HALF.y};
    const to = {x: b.pos.x + b.arrive.x, y: b.pos.y + b.arrive.y};
    const bend = b.town && project.nativeMap?.towns?.[b.town]?.bend;
    if (bend && !bends.has(r.End)) {
      assert(Number.isFinite(+bend.x) && Number.isFinite(+bend.y) && bend.x >= 0 && bend.x <= 100 && bend.y >= 0 && bend.y <= 100, 'Road bends must be inside the map.');
      bends.set(r.End, bendVector(from, to, canvasFromPercent(+bend.x, +bend.y)));
    }
    const D = bends.get(r.End);
    roads.push({route: id, start: r.Start, end: r.End, miles: r.Distance, from, to, ...(D ? {bend: D, points: bezier(from, to, D)} : {})});
  }
  for (const [loc, D] of bends) {
    // RenderTransformPivot = D + bias, read by the patched PlayDepartAnimation.
    const e = pkg.exports[geometry.get(loc).exportIndex - 1], u = pkg.data(e);
    const end = readProps(pkg, u, 0, u.length).end - 8;
    assert.equal(pkg.fname(u, end), 'None');
    const tag = Buffer.alloc(8 + 8 + 8 + 8 + 16 + 1 + 8);
    putName(pkg, tag, 0, 'RenderTransformPivot'); putName(pkg, tag, 8, 'StructProperty'); tag.writeInt32LE(8, 16);
    putName(pkg, tag, 24, 'Vector2D'); tag.writeFloatLE(D.x + PIVOT_BIAS, 49); tag.writeFloatLE(D.y + PIVOT_BIAS, 53);
    e.data = Buffer.concat([u.subarray(0, end), tag, u.subarray(end)]);
    if (Math.hypot(D.x, D.y) > 1600) warnings.push(geometry.get(loc).name + ' has a very strong road bend');
  }
  addToSlotsArray(pkg, canvas, newSlots);
  addClassVariables(pkg, 'KansasRiver', newNames);
  rewriteCreateArrays(pkg, nodes);
  const {uasset, uexp} = writePackage(pkg);
  const bg = readPackage(path.join(cache, BACKGROUND + '.uasset'), path.join(cache, BACKGROUND + '.uexp'));
  const bgData = Buffer.from(bg.u), tex = textureInfo(bgData);
  const pixels = bgData.subarray(tex.offset, tex.offset + tex.size);
  if (project.nativeMap?.pixels) {
    const rgba = Buffer.from(project.nativeMap.pixels, 'base64');
    assert.equal(rgba.length, tex.size, 'Custom map backgrounds must be 1024x668 RGBA.');
    for (let i = 0; i < rgba.length; i += 4) { pixels[i] = rgba[i + 2]; pixels[i + 1] = rgba[i + 1]; pixels[i + 2] = rgba[i]; pixels[i + 3] = 255; }
  }
  paintRoads(pixels, roads.map(r => r.points ? {points: r.points.map(pixelFromCanvas)} : {a: pixelFromCanvas(r.from), b: pixelFromCanvas(r.to)}), project.nativeMap?.roadStyle);
  // The wagon only follows a bend with the patched base layout; ship it only when needed.
  const curved = bends.size ? patchBaseLayout(cache) : null;

  // Optional pin art: any DT_LegLocationVisuals row, or generated art (towns[id].art, see
  // map-marker.mjs) which takes precedence. Applied to the branch's own LegLocations rows.
  const markers = new Set(dataTableRows(readPackage(path.join(cache, MARKERS + '.uasset'), path.join(cache, MARKERS + '.uexp'))).rows.map(r => r.name));
  const art = compileMarkers(project, cache, ids, MARKERS);
  for (const row of art.rows.values()) markers.add(row);
  const markerFor = t => art.rows.get(t.id) ?? project.nativeMap?.towns?.[t.id]?.marker;
  let dbText = fs.readFileSync(path.join(stage, DBFILE), 'utf8');
  for (const t of project.trail) {
    const marker = markerFor(t);
    if (!marker) continue;
    assert(markers.has(marker), 'Unknown map marker ' + marker);
    const row = '"' + LEG + '#' + ids.get(t.id) + '":{"VisualLink":"';
    const at = dbText.indexOf(row);
    assert(at > 0 && at === dbText.lastIndexOf(row), 'Branch LegLocations row not found for ' + t.name);
    const end = dbText.indexOf('"', at + row.length);
    dbText = dbText.slice(0, at + row.length) + marker + dbText.slice(end);
  }
  const check = JSON.parse(dbText);
  for (const t of project.trail) if (markerFor(t)) assert.equal(check.LegLocations[LEG + '#' + ids.get(t.id)].VisualLink, markerFor(t));

  const files = [[LAYOUT + '.uasset', uasset], [LAYOUT + '.uexp', uexp], [BACKGROUND + '.uasset', bg.b], [BACKGROUND + '.uexp', bgData], [DBFILE, dbText], ...art.files, ...(curved ? [[BASE_LAYOUT + '.uasset', curved.uasset], [BASE_LAYOUT + '.uexp', curved.uexp]] : [])];
  for (const [rel, data] of files) {
    const dest = path.join(stage, rel);
    if (rel !== DBFILE) assert(!fs.existsSync(dest), 'Native map conflicts with staged ' + rel);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, data);
  }
  const labels = loc => {
    const t = townFor.get(loc);
    return t ? t.name : null;
  };
  return {
    order: run.order.map((loc, i) => ({index: i + 1, loc, node: nodes[i], label: labels(loc), visual: townFor.get(loc) ? markerFor(townFor.get(loc)) ?? null : null, pos: geometry.get(loc).pos, depart: geometry.get(loc).depart, arrive: geometry.get(loc).arrive})),
    roads, files: files.map(f => f[0]), warnings: [...overlapWarnings(geometry), ...warnings],
  };
}

function overlapWarnings(geometry) {
  const list = [...geometry].map(([loc,p])=>({...p,loc:p.name||loc}));
  const out=[];
  for(const [i,u] of list.entries())for(const v of list.slice(i+1)){
    if(u.stock && v.stock)continue;
    const dx=u.pos.x-v.pos.x,dy=u.pos.y-v.pos.y;
    const crowded=Math.abs(dx+u.title.x-v.title.x)<96+8*(u.loc.length+v.loc.length)
      &&Math.abs(dy+u.title.y-v.title.y)<68;
    if(crowded||Math.hypot(dx,dy)<175)out.push(u.loc+' is close to '+v.loc);
  }
  return out;
}

// Package-editing helpers shared with native-campaign-assets.mjs (campaign leg layouts).
export const mapInternals = {CANVAS, TEX, WAGON_HALF, CUSTOM_NODE, letters, createArraysNodes, rewriteCreateArrays, addClassVariables, propsOf, patchVector, addToSlotsArray, textureInfo, nodeReaders};
