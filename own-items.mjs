// A campaign's own items (public/item-rules.mjs), as new rows of the game's tables. Nothing of the game's
// is changed, so its shops, trades and journeys do not know them.
//
//   Items               the item: price, stack, shape, picture link, its own number (GUID)
//   ItemUses            what using it changes, and the event that does it (E_<key>_Use)
//   ShopItems           one row per shop of the campaign that sells it
//   TradeExcludedItemElements  traders do not ask for it, unless the item says trade:true
//   ST_Database.csv     name, plural, description, the question and explanation when it is used
//   DT_ItemVisuals      a row with its own pictures (bag, message feed), when it has art
//
// The game itself takes one from the bag when an item is used; the event only does the effect, like the
// game's own (Item/E_Item_Coffee_Stamina, Item/E_Item_Razor_Hygiene).
// Keys come from the campaign's id ledger, so they and the GUIDs stay the same from build to build. An item
// that was built once and then taken out of the story keeps a plain row, because saves can still hold it.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readPackage, writePackage, dataTableRows, readProps, putName, exportProps, simplify} from './map-asset.mjs';
import {spriteBuilders} from './map-marker.mjs';
import {STATS} from './public/scene-rules.mjs';
import {SHAPES, SQUARE, ownItems, itemProblems, artSize} from './public/item-rules.mjs';

const content = 'TheOregonTrail/Content/';
export const ITEM_VISUALS = content + 'DataTables/DT_ItemVisuals';
const STUDIO = 'Studio/Map/'; // where map-marker.mjs puts generated pictures
const ICON = 76; // the message feed's pictures are 76 x 76
// For own pictures: the item whose picture row has the right outline and glow for a shape.
const SHAPE_ROWS = {Box1x1: 'Coffee', Box1x2: 'Toolbox', Box2x1: 'MedicineBottle', Box2x2: 'Safe', Box1x4: 'WagonYoke', Box2x3: 'ItemFish', Box3x2: 'Corn', Box4x2: 'Clock'};
export const USE_EVENT = /^E_ZZStudioItem[0-9a-f]+_Use\.json$/;
const TAGS = ['BlueRiver_Tag', 'Dalles_Tag', 'DesertHot_Tag', 'Desert_Tag', 'General_Tag', 'HillyPrairies_Tag', 'Mountain_Tag', 'Prairies_Tag', 'SnakeRiver_Tag', 'Special_Tag', 'TallTales_Tag', 'Tutorial_Tag'];

export const stockLooks = db => Object.keys(db.Items).filter(k => !['Money', 'WagonOx', 'ItemRod', 'RobertMoore'].includes(k));

// The event the game runs when an item is used. facts: {quest, variable(id)}.
export function useEvent(use, facts) {
  const party = use.who === 'party', target = party ? ['GroupAlive'] : ['GroupTargeted'];
  const nodes = {}, any = list => list.length === 1 ? list[0] : ['Or', list[0], any(list.slice(1))];
  let next = null, n = use.stats.length + (use.fact ? 1 : 0);
  const node = (type, data) => { const id = type + '#' + n--; nodes[id] = {EditorPosition: [300 * n, 0], ...data, ...(next ? {Next: next} : {})}; next = id; };
  if (use.fact) {
    const v = facts.variable(use.fact.fact);
    node('SetQuestValue', {Quest: facts.quest, QuestVariable: v, SetDataFunc: use.fact.op === 'add' ? ['Add', ['GetQuestValue', facts.quest, v], use.fact.value] : use.fact.value});
  }
  for (const s of [...use.stats].reverse()) node('SetStat', {Character: '$target', Stat: s.stat, Value: s.value, Type: 'Add'});
  // As the game's own items: not usable when it would do nothing. One that also harms or is remembered always is.
  const below = (stat, who) => ['Less', ['GetCharacterStat', stat, who], ['GetCharacterStatMax', stat, who]];
  const useful = !use.fact && use.stats.every(s => s.value > 0);
  const who = party ? [0, 1, 2, 3].map(i => ['SelectCharacterIndexFromGroup', i, ['GroupAlive']]) : [target];
  return {
    ProductionStatus: 'InProgress', DefaultStringTablePrefix: '', EditorPosition: [0, 0], Title: '', VisualScriptName: '',
    ...(useful ? {TriggerCondition: any(use.stats.flatMap(s => who.map(w => below(s.stat, w))))} : {}),
    Tags: TAGS, Locals: {target}, StartNode: next, Nodes: nodes,
  };
}

// Adds the rows. ctx is compileCampaign's: {stock, original, put, label, key, number, known, ns, ids,
// shop(townId), own(name, json), facts}. Returns Map(own id -> key).
export function compileItems(project, ctx) {
  const {stock, original, put, label, key, known, ns} = ctx, items = ownItems(project), out = new Map();
  const wrong = itemProblems(project, {stats: STATS, looks: stockLooks(stock)});
  assert(!wrong.length, wrong[0]);
  const taken = new Set(Object.values(original.Items).map(v => v.GUID));
  const base = 1000 + parseInt(ns.slice(0, 8), 16) % 160000 * 100; // stays under 2^24, exact as a float
  const row = (id, text, data) => {
    const k = key('Item', id), n = +k.slice(-6), GUID = base + n;
    assert(n < 100, 'A story can have had up to 99 own items.');
    assert(!taken.has(GUID), 'Two item numbers collide. Give the project a new id.'); taken.add(GUID);
    label(k, text.name); label(k + '_Plural', text.plural); label('Desc_' + k, text.text);
    put('Items', k, {...stock.Items.ItemCoffee, Description: 'Desc_' + k, PluralName: k + '_Plural', GUID, GravestoneMaxDropCount: 0, YearShopAvailable: 1800, ...data(n, k)});
    return k;
  };
  for (const it of items) {
    const name = it.name.trim(), cost = Math.round(it.price * 100), like = it.art ? null : stock.Items[it.looks];
    const k = row(it.id, {name, plural: it.plural?.trim() || name, text: it.text?.trim() || name}, (n, k) => ({
      BaseCost: cost, TradeValue: cost, TradeForValue: Math.max(1, Math.round(cost * 0.9)),
      StackCount: it.stack, UIOrder: n, Weight: 1, Type: it.kind === 'food' ? 'Food' : 'None',
      ...(it.kind === 'food' ? {RationPriority: stock.Items.ItemFoodstuffs.RationPriority} : {}),
      ...(it.safe ? {GeneralDamagePercent: 0, RiverLossPercent: 0, SlotDamagePercent: 0} : {}),
      Shape: like ? like.Shape : it.shape, VisualLink: like ? like.VisualLink : 'Studio' + k,
    }));
    out.set(it.id, k);
    for (const s of it.shops) put('ShopItems', ctx.shop(s.town) + '#' + k, {...stock.ShopItems['StoreFortKearny#ItemCoffee'], StacksAvailable: s.count});
    if (!it.trade) for (const group of Object.keys(stock.TradeExcludedItemGroups)) put('TradeExcludedItemElements', group + '#' + k, {});
    if (it.use) {
      const u = it.use, main = u.stats[0], name0 = 'E_' + k + '_Use';
      put('ItemUses', k, {
        Event: name0, IsTargeted: u.who === 'one' ? 1 : 0, IsWagonRepair: 0,
        StatChangeAmount: main ? main.value : 0, StatChanged: main ? main.stat : 'Carpentry',
        UseDescription: label('UseDesc_' + k, u.text?.trim() || it.text?.trim() || name), UseTitle: label('UseTitle_' + k, u.title?.trim() || 'Use the ' + name + '?'),
      });
      ctx.own(name0, useEvent(u, ctx.facts));
    }
  }
  // Built before, no longer in the story.
  for (const id of known.Item.map(v => JSON.parse(v))) if (!out.has(id)) {
    const k = row(id, {name: 'Old item', plural: 'Old items', text: 'It is no longer part of this story.'}, n => ({UIOrder: 900 + n, BaseCost: 1, TradeValue: 1, TradeForValue: 1}));
    for (const group of Object.keys(stock.TradeExcludedItemGroups)) put('TradeExcludedItemElements', group + '#' + k, {});
  }
  return out;
}

// ---- pictures ------------------------------------------------------------------------------------
export function ensureItemAssets(cache, pak, more = []) {
  const missing = [ITEM_VISUALS, ...more].filter(rel => !['.uasset', '.uexp'].every(x => fs.existsSync(path.join(cache, rel + x))));
  if (!missing.length) return;
  if (!pak || !fs.existsSync(pak)) throw Error('The item pictures are not extracted. Provide the game pak.');
  const args = ['unpack', '-q', '-f', '-o', cache];
  for (const rel of missing) args.push('-i', rel + '.uasset', '-i', rel + '.uexp');
  execFileSync(fileURLToPath(new URL('./tools/repak.exe', import.meta.url)), [...args, pak]);
}

// Scales RGBA pixels into W x H without changing their proportions; the rest stays clear. Colours are
// averaged by how solid they are, so clear edges do not leave a dark line.
export function fit(rgba, w, h, W, H) {
  const out = Buffer.alloc(W * H * 4), k = Math.min(W / w, H / h), dw = Math.round(w * k), dh = Math.round(h * k), ox = (W - dw) >> 1, oy = (H - dh) >> 1;
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const x0 = Math.floor(x / k), x1 = Math.min(w, Math.max(x0 + 1, Math.ceil((x + 1) / k))), y0 = Math.floor(y / k), y1 = Math.min(h, Math.max(y0 + 1, Math.ceil((y + 1) / k)));
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const q = 4 * (j * w + i), s = rgba[q + 3]; r += rgba[q] * s; g += rgba[q + 1] * s; b += rgba[q + 2] * s; a += s; n++; }
    const q = 4 * ((y + oy) * W + x + ox);
    if (a) { out[q] = Math.round(r / a); out[q + 1] = Math.round(g / a); out[q + 2] = Math.round(b / a); out[q + 3] = Math.round(a / n); }
  }
  return out;
}

// Appends rows to DT_ItemVisuals: rows [{row, base, set:{property: '/Game/…' path}}], each a copy of the
// row `base` with some pictures replaced.
export function addVisualRows(dir, rows) {
  const pkg = readPackage(path.join(dir, ITEM_VISUALS + '.uasset'), path.join(dir, ITEM_VISUALS + '.uexp'));
  const e = pkg.exports.find(x => pkg.className(x) === 'DataTable'), {rows: all} = dataTableRows(pkg), u = pkg.data(e), at = x => x - e.offset;
  const names = new Set(all.map(r => r.name.toLowerCase())), lastEnd = readProps(pkg, u, at(all.at(-1).offset), u.length).end;
  const added = rows.map(({row, base, set}) => {
    const i = all.findIndex(r => r.name === base), t = all[i];
    assert(t, 'Unsupported game version: no item picture ' + base);
    assert(!names.has(row.toLowerCase()) && !/_\d+$/.test(row), 'Item picture row already exists: ' + row); names.add(row.toLowerCase());
    const start = at(t.offset) - 8, data = Buffer.from(u.subarray(start, all[i + 1] ? at(all[i + 1].offset) - 8 : lastEnd));
    putName(pkg, data, 0, row);
    for (const [name, asset] of Object.entries(set)) {
      const p = t.props.find(q => q.name.replace(/_\d+_[0-9A-F]{32}$/, '') === name);
      assert(p?.type === 'SoftObjectProperty', 'Unsupported game version: item pictures have no ' + name);
      const o = at(p.valueOffset) - start;
      assert.equal(data.readInt32LE(o + 8), 0, 'An item picture has a sub-path');
      putName(pkg, data, o, asset);
    }
    return data;
  });
  const countAt = at(all[0].offset) - 12;
  assert.equal(u.readInt32LE(countAt), all.length);
  const data = Buffer.concat([u.subarray(0, lastEnd), ...added, u.subarray(lastEnd)]);
  data.writeInt32LE(all.length + added.length, countAt);
  e.data = data;
  return writePackage(pkg);
}

// The pictures of a campaign's items with art. keys: compileItems' result; tableDir(rel): where the table is
// read from (the stage when an earlier campaign added rows). Returns [[file, Buffer]].
export function compileItemArt(project, keys, cache, tableDir, {pak} = {}) {
  const files = [], rows = [];
  for (const it of ownItems(project)) if (it.art) {
    const {width: w, height: h} = artSize(it.shape), rgba = Buffer.from(String(it.art.pixels || ''), 'base64'), k = keys.get(it.id);
    assert.equal(rgba.length, w * h * 4, it.name + ': the picture data does not match its size.');
    const asset = {};
    for (const [prop, name, W, H, pixels] of [['InventoryIcon', 'Item_' + k, w, h, rgba], ['MessageFeedIcon', 'ItemIcon_' + k, ICON, ICON, fit(rgba, w, h, ICON, ICON)]]) {
      const tex = 'T_Studio' + name, spr = 'S_Studio' + name;
      const T = spriteBuilders.buildTexture(cache, tex, W, H, pixels), S = spriteBuilders.buildSprite(cache, spr, tex, W, H);
      for (const [n, b] of [[tex, T], [spr, S]]) files.push([content + STUDIO + n + '.uasset', b.uasset], [content + STUDIO + n + '.uexp', b.uexp]);
      asset[prop] = `/Game/${STUDIO}${spr}.${spr}`;
    }
    // What falls off the wagon: a plain case, or a food sack.
    const drop = it.kind === 'food' ? 'Bulk_Food' : 'Case', dropped = '/Game/Vehicles/Wagon_Common/Animation_Sprites/Dropped_Items/PFB_Wagon_Common_Sprite_Dropped_' + drop;
    rows.push({row: 'Studio' + k, base: SHAPE_ROWS[it.shape], set: {...asset, PreparationIcon: asset.InventoryIcon, DroppedFlipbook: dropped + '.PFB_Wagon_Common_Sprite_Dropped_' + drop}});
  }
  if (rows.length) {
    ensureItemAssets(cache, pak);
    const D = addVisualRows(tableDir(ITEM_VISUALS), rows);
    files.push([ITEM_VISUALS + '.uasset', D.uasset], [ITEM_VISUALS + '.uexp', D.uexp]);
  }
  return files;
}

// For the editor: the game's items whose pictures an own item can borrow, with where each picture is in
// the game's picture sheet: {id: {shape, w, h (pixels), sheet (texture under Content), x0, y0, x1, y1 (0..1 of it)}}.
export function itemLooks(db, cache, pak) {
  ensureItemAssets(cache, pak);
  const load = rel => readPackage(path.join(cache, rel + '.uasset'), path.join(cache, rel + '.uexp'));
  const rel = p => content + p.replace(/^\/Game\//, '').replace(/\.[^./]+$/, '');
  const rows = new Map(dataTableRows(load(ITEM_VISUALS)).rows.map(r => [r.name.toLowerCase(), r]));
  const sprite = new Map();
  for (const id of stockLooks(db)) {
    const icon = rows.get(db.Items[id].VisualLink.toLowerCase())?.props.find(p => p.name.startsWith('InventoryIcon'))?.value.soft;
    if (icon && icon !== 'None') sprite.set(id, rel(icon));
  }
  ensureItemAssets(cache, pak, [...new Set(sprite.values())]);
  const out = {};
  for (const [id, file] of sprite) {
    const pkg = load(file), e = pkg.exports.find(x => pkg.className(x) === 'PaperSprite'), props = exportProps(pkg, e), v = simplify(props.props || props);
    const {x: w, y: h} = v.BakedSourceDimension, q = v.BakedRenderData, span = (c, side) => {
      // Corners are given from the middle of the picture. The drawn part can be smaller than the picture.
      const lo = q.reduce((m, p) => p[c] < m[c] ? p : m), hi = q.reduce((m, p) => p[c] > m[c] ? p : m), t = c === 'x' ? 'z' : 'w', per = (hi[t] - lo[t]) / (hi[c] - lo[c]);
      return [lo[t] + (-side / 2 - lo[c]) * per, lo[t] + (side / 2 - lo[c]) * per].sort((a, b) => a - b);
    };
    const [x0, x1] = span('x', w), [y0, y1] = span('y', h);
    out[id] = {shape: db.Items[id].Shape, w, h, sheet: rel(v.BakedSourceTexture).slice(content.length), x0, y0, x1, y1};
  }
  return out;
}
export {SHAPES, SQUARE};
