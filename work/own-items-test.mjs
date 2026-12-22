// A story's own items (own-items.mjs, public/item-rules.mjs) compiled for real into temporary folders:
//   node work/own-items-test.mjs
// Checks the rows, the pictures, that nothing of the game's changed or knows the items, that ids stay the
// same from build to build, what happens to an item taken out again, two stories in one pack, and the messages.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const {compileCampaign, CSV} = await import('../native-campaign.mjs');
const {compileCampaignAssets} = await import('../native-campaign-assets.mjs');
const {compileCampaignStory, installStoryQuest, registerFacts, EVENT, DBFILE, STORY_QUEST} = await import('../campaign-story.mjs');
const {isolateState} = await import('../save-state.mjs');
const {factVariable} = await import('../scene-effects.mjs');
const {prepareCampaign} = await import('./lab-expect.mjs');
const {readPackage, dataTableRows, simplify} = await import('../map-asset.mjs');
const {readMarkerTexture} = await import('../map-marker.mjs');
const {ITEM_VISUALS, itemLooks, fit} = await import('../own-items.mjs');
const I = await import('../public/item-rules.mjs'), R = await import('../public/scene-rules.mjs');

const cache = 'cache/extracted', root = fs.mkdtempSync(path.join(os.tmpdir(), 'own-items-'));
const pak = ['work', '../oregon-trail-modder/work'].map(d => d + '/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak').find(f => fs.existsSync(f));
const demo = () => prepareCampaign(JSON.parse(fs.readFileSync('work/items-demo.json', 'utf8')));
const load = f => JSON.parse(fs.readFileSync(f, 'utf8')), stock = load(path.join(cache, DBFILE));
let n = 0;
// Compiles one or more stories into one stage. Returns what was built.
function build(projects, ledger = path.join(root, 'ledger' + ++n)) {
  const stage = path.join(root, 'stage' + ++n), camps = [];
  for (const p of projects) {
    const camp = compileCampaign(p, stage, cache, ledger);
    compileCampaignAssets(p, camp, stage, cache, {pak});
    compileCampaignStory(p, stage, cache, camp);
    camp.commit(); camps.push(camp);
  }
  isolateState(stage, cache); installStoryQuest(stage, cache); registerFacts(stage);
  return {stage, camps, db: load(path.join(stage, DBFILE)), text: fs.readFileSync(path.join(stage, CSV), 'utf8'), event: k => load(path.join(stage, 'TheOregonTrail/Content/Events/E_' + k + '_Use.json')),
    pictures: dataTableRows(readPackage(path.join(stage, ITEM_VISUALS + '.uasset'), path.join(stage, ITEM_VISUALS + '.uexp'))).rows};
}
try {
  const p = demo(), ledger = path.join(root, 'ledger'), a = build([p], ledger), [camp] = a.camps, {db} = a, key = id => camp.items.get('own-' + id);
  assert.equal(camp.items.size, 5);
  // Every table still starts with the game's own rows, unchanged; own rows only name this campaign.
  for (const [t, rows] of Object.entries(stock)) { assert.deepEqual(Object.keys(db[t]).slice(0, Object.keys(rows).length), Object.keys(rows), t); for (const k in rows) assert.deepEqual(db[t][k], rows[k], t + ' ' + k); }
  const own = new Set(camp.items.values()), names = [...own].join('|'), shops = new Set(p.trail.map(t => db.Locations[camp.ids.get(t.id)].Shop));
  for (const [t, rows] of Object.entries(db)) for (const k of Object.keys(rows)) if (new RegExp(names).test(k + JSON.stringify(rows[k]))) {
    assert(['Items', 'ItemUses', 'ShopItems', 'TradeExcludedItemElements', 'ScenarioInventoryItems', 'GeneratedEventScripts'].includes(t), 'own item in ' + t);
    if (t === 'ShopItems') assert(shops.has(k.split('#')[0]), 'sold in a shop of another journey: ' + k);
    if (t === 'ScenarioInventoryItems') assert.equal(k.split('#')[0], camp.scenario);
  }
  assert.equal(Object.keys(db.Trades).length, Object.keys(stock.Trades).length);
  // The items.
  const flare = db.Items[key('flare')], jerky = db.Items[key('jerky')], tonic = db.Items[key('tonic')], coin = db.Items[key('coin')];
  assert.deepEqual([flare.BaseCost, flare.StackCount, flare.Shape, flare.VisualLink, flare.Type], [450, 3, 'Box2x1', 'Studio' + key('flare'), 'None']);
  assert.deepEqual([jerky.BaseCost, jerky.Type, jerky.VisualLink, jerky.Shape], [35, 'Food', 'Hardtack', 'Box1x1']); assert(jerky.RationPriority > 0);
  assert.deepEqual([tonic.VisualLink, tonic.Shape], ['MedicineBottle', 'Box2x1']);
  assert.deepEqual([coin.GeneralDamagePercent, coin.RiverLossPercent, coin.SlotDamagePercent], [0, 0, 0]);
  const guids = Object.values(db.Items).map(v => v.GUID); assert.equal(new Set(guids).size, guids.length); assert(Math.max(...guids) < 2 ** 24);
  for (const k of own) { assert.deepEqual(Object.keys(db.Items[k]), Object.keys(stock.Items.ItemCoffee)); assert.equal(db.Items[k].GravestoneMaxDropCount, 0); }
  assert.equal(db.ShopItems[db.Locations[camp.ids.get('willow')].Shop + '#' + key('flare')].StacksAvailable, 2);
  assert(db.ShopItems[db.Locations[camp.ids.get('cedar')].Shop + '#' + key('cooler')], 'sold next to a custom inventory');
  assert(!Object.keys(db.ShopItems).some(k => k.endsWith('#' + key('coin'))));
  assert(db.ShopItems[db.Locations[camp.ids.get('willow')].Shop + '#' + key('flare')].EndYear > 1971);
  assert.equal(db.ScenarioInventoryItems[camp.scenario + '#' + key('jerky')].Count, 30);
  assert(Object.hasOwn(db.TradeExcludedItemElements, 'Default#' + key('flare')) && !Object.hasOwn(db.TradeExcludedItemElements, 'Default#' + key('jerky')));
  for (const [id, words] of [[key('flare'), 'Road flare'], [key('flare') + '_Plural', 'Road flares'], ['Desc_' + key('coin'), 'Heads on both sides.'], ['UseTitle_' + key('tonic'), 'Who drinks the tonic?'], ['UseDesc_' + key('tonic'), 'Good for the mood, bad for the stomach.']]) assert(a.text.includes('\r\n' + id + ',"' + words + '"'), id);
  // Using them.
  const use = db.ItemUses[key('tonic')]; assert.deepEqual([use.IsTargeted, use.StatChanged, use.StatChangeAmount, use.Event], [1, 'Morale', 3, 'E_' + key('tonic') + '_Use']);
  assert.equal(db.ItemUses[key('flare')].IsTargeted, 0); assert(!db.ItemUses[key('coin')]);
  assert(Object.hasOwn(db.GeneratedEventScripts, use.Event));
  const run = e => { const out = []; for (let id = e.StartNode; id; id = e.Nodes[id].Next) out.push(e.Nodes[id]); assert.equal(out.length, Object.keys(e.Nodes).length); return out; };
  const steps = run(a.event(key('tonic'))), v = factVariable(p.id, 'tonic');
  assert.deepEqual(steps.slice(0, 2).map(s => [s.Stat, s.Value, s.Character]), [['Morale', 3, '$target'], ['Health', -1, '$target']]);
  assert.deepEqual([steps[2].Quest, steps[2].QuestVariable, steps[2].SetDataFunc], [STORY_QUEST, v, ['Add', ['GetQuestValue', STORY_QUEST, v], 1]]);
  assert(Object.hasOwn(db.QuestVariables, STORY_QUEST + '#' + v)); assert(!a.event(key('tonic')).TriggerCondition, 'one that harms can always be used');
  assert.equal(JSON.stringify(a.event(key('flare')).TriggerCondition).match(/GetCharacterStatMax/g).length, 4, 'a flare helps while anybody can use it');
  assert.deepEqual(a.event(key('cooler')).TriggerCondition, ['Less', ['GetCharacterStat', 'Stamina', ['GroupTargeted']], ['GetCharacterStatMax', 'Stamina', ['GroupTargeted']]]);
  // Scenes give, take and ask for them by their name in the game.
  const morning = fs.readFileSync(path.join(a.stage, EVENT), 'utf8'); assert(!morning.includes('own-'));
  assert(morning.includes(key('coin')) && morning.includes(key('flare')));
  // Pictures: three new rows, the bag picture as drawn, a 76 x 76 one for messages, the outline of the shape.
  const before = dataTableRows(readPackage(path.join(cache, ITEM_VISUALS + '.uasset'), path.join(cache, ITEM_VISUALS + '.uexp'))).rows, plain = r => Object.fromEntries(Object.entries(simplify(r.props)).map(([k, x]) => [k.replace(/_\d+_[0-9A-F]{32}$/, ''), x]));
  assert.equal(a.pictures.length, before.length + 3); before.forEach((r, i) => assert.deepEqual([a.pictures[i].name, plain(a.pictures[i])], [r.name, plain(r)]));
  const row = plain(a.pictures.find(r => r.name === 'Studio' + key('flare'))), pic = '/Game/Studio/Map/S_StudioItem_' + key('flare') + '.S_StudioItem_' + key('flare');
  assert.equal(row.InventoryIcon, pic); assert.equal(row.PreparationIcon, pic); assert(row.Outline.endsWith('S_Inventory_ItemOutline_Box2x1')); assert(row.Glow.endsWith('Box2x1'));
  const tex = (name, k) => { const f = path.join(a.stage, 'TheOregonTrail/Content/Studio/Map/T_Studio' + name + '_' + k); return readMarkerTexture(fs.readFileSync(f + '.uasset'), fs.readFileSync(f + '.uexp')); };
  const bag = tex('Item', key('flare')), feed = tex('ItemIcon', key('flare')); assert.deepEqual([bag.w, bag.h, feed.w, feed.h], [84, 168, 76, 76]);
  const art = Buffer.from(p.items[0].art.pixels, 'base64'), q = 4 * (84 * 80 + 40); assert.deepEqual([...bag.bgra.subarray(q, q + 4)], [art[q + 2], art[q + 1], art[q], art[q + 3]]);
  assert.equal(feed.bgra[3], 0, 'a tall picture leaves the sides of the message picture clear');
  assert.deepEqual([...fit(Buffer.from([10, 20, 30, 255, 0, 0, 0, 0]), 2, 1, 1, 1)], [10, 20, 30, 128], 'a clear pixel thins the picture and does not darken it');
  console.log('rows, texts, use events and pictures: ok');

  // The same story again: the same names and numbers. Without the coin: the others keep theirs, the coin stays as a plain row.
  const again = build([demo()], ledger); assert.deepEqual([...again.camps[0].items], [...camp.items]);
  const less = demo(); less.items = less.items.filter(i => i.id !== 'own-coin'); less.scenes = less.scenes.slice(1); less.scenes[1].options.shift(); less.scenes[1].options[0].chance = undefined; less.scenes[1].options[0].label = 'Drive';
  const b = build([less], ledger); assert.equal(b.db.Items[key('coin')].GUID, coin.GUID); assert(b.text.includes(key('coin') + ',"Old item"')); assert.equal(b.db.Items[key('cooler')].GUID, db.Items[key('cooler')].GUID);
  assert(!Object.keys(b.db.ShopItems).some(k => k.endsWith('#' + key('coin'))));
  // Two stories in one pack, each with its own items.
  const other = demo(); other.id = 'studio-items-demo-2'; other.title = 'Things They Carried';
  const two = build([demo(), other], path.join(root, 'both')); assert.equal(two.pictures.length, before.length + 6); assert.equal(Object.keys(two.db.Items).length, Object.keys(stock.Items).length + 10);
  assert.equal(two.db.Items[key('coin')].GUID, coin.GUID, 'the number does not depend on what else is in the pack');
  for (const [k] of Object.entries(two.db.ShopItems).filter(([k]) => k.includes('Item' + camp.items.values().next().value.slice(12, 24)))) assert(k.startsWith('ZZStudio'));
  // A story without own items is built as before.
  const none = demo(); delete none.items; none.campaign.supplies.pop(); none.scenes = []; none.facts = [];
  const c = compileCampaign(none, path.join(root, 'none'), cache, path.join(root, 'none-ledger')); compileCampaignAssets(none, c, path.join(root, 'none'), cache, {pak}); assert(!fs.existsSync(path.join(root, 'none', ITEM_VISUALS + '.uasset'))); assert.equal(Object.keys(c.out.Items).length, Object.keys(stock.Items).length);
  console.log('second build, removed item, two stories, no items: ok');

  // Messages.
  const looks = Object.keys(stock.Items), bad = (change, words) => { const x = demo(); change(x.items, x); const m = I.itemProblems(x, {stats: R.STATS, looks}); assert(m.some(s => words.test(s)), words + ' in ' + JSON.stringify(m)); assert.throws(() => compileCampaign(x, null, cache, path.join(root, 'bad')), words); };
  assert.deepEqual(I.itemProblems(demo(), {stats: R.STATS, looks}), []);
  bad(i => { i[0].name = ' '; }, /give it a name/); bad(i => { i[1].name = 'road FLARE'; }, /same name/); bad(i => { i[0].id = 'ItemCoffee'; }, /its id/);
  bad(i => { i[0].price = 0; }, /price/); bad(i => { i[0].price = 1.005; }, /whole cents/); bad(i => { i[0].stack = 1000; }, /one stack/);
  bad(i => { i[0].shape = 'Box2x2'; }, /size of its place/); bad(i => { i[1].looks = 'Nothing'; }, /choose a picture/);
  bad(i => { i[0].shops.push({town: 'silver', count: 1}); }, /has no shop/); bad(i => { i[0].shops[1].town = 'gone'; }, /is gone/); bad(i => { i[0].shops[0].count = 0; }, /stacks/);
  bad(i => { i[1].use.stats[1].stat = 'Morale'; }, /each thing once/); bad(i => { i[1].use.stats[0].value = 7; }, /by 1 to 6/); bad(i => { i[1].use.fact.fact = 'x'; }, /remembers when it is used/);
  bad(i => { i[1].use = {...i[1].use, stats: [], fact: null}; }, /what happens when it is used/); bad((i, x) => { x.scenes = []; }, /with scenes can remember/);
  { const x = demo(); x.scenes[0].options[0].effects[0].item = 'own-gone'; assert.match(R.sceneProblems(x.scenes[0], x.facts, R.partyOf(x), R.storyItems(x))[0], /Choose an item/); assert.throws(() => compileCampaignStory(x, null, cache, compileCampaign(x, null, cache, path.join(root, 'bad')))); }
  { const x = demo(); x.campaign.supplies.push({item: 'own-gone', count: 1}); assert.throws(() => compileCampaign(x, null, cache, path.join(root, 'bad')), /Unknown supply/); }
  assert.equal(R.choiceText(demo().scenes[2].options[0], [], [], demo().items), 'needs at least 1 Lucky coin · +$40');
  assert.deepEqual(I.itemUses(demo(), 'own-coin').length, 2); assert.deepEqual(I.itemUses(demo(), 'own-jerky'), ['the starting supplies']); assert.deepEqual(I.itemUses(demo(), 'own-cooler'), []);
  assert.equal(I.useText(demo().items[1].use, {stats: R.STATS, facts: demo().facts}), '+3 Morale, −1 Health, remembers Bottles of tonic +1 for one traveler the player picks');
  // The game's pictures the editor offers: the right part of the sheet, and the size the shape says.
  const shown = itemLooks(stock, cache, pak), cells = s => { const rows = stock.ItemShapes[s].Shape.split('|'); return [rows[0].length, rows.length]; };
  assert(Object.keys(shown).length >= 45);
  for (const [id, l] of Object.entries(shown)) {
    assert(l.x0 > -0.001 && l.y0 > -0.001 && l.x1 < 1.001 && l.y1 < 1.001 && l.x1 > l.x0 && l.y1 > l.y0, id);
    if (Math.abs(l.w / I.SQUARE - cells(l.shape)[0]) > .1 || Math.abs(l.h / I.SQUARE - cells(l.shape)[1]) > .1) console.log('  picture and shape differ:', id, l.shape, l.w + 'x' + l.h);
  }
  for (const [s, [, w, h]] of Object.entries(I.SHAPES)) assert.deepEqual(cells(s), [w, h], s);
  console.log('messages, words and the', Object.keys(shown).length, 'game pictures: ok', JSON.stringify(shown.ItemCoffee));
  // Shop prices, as the game showed them at 100 and 110 percent (docs/FINDINGS.md, Items).
  for (const [price, stack, percent, dollars] of [[4.5, 3, 100, 14], [12, 2, 100, 24], [0.35, 40, 100, 14], [4.5, 3, 110, 15], [12, 2, 110, 26], [0.35, 40, 110, 15]])
    assert.equal(I.stackPrice({price, stack}, {percent}), dollars, stack + ' at $' + price + ', ' + percent + '%');
  console.log('own items: all checks passed');
} finally { fs.rmSync(root, {recursive: true, force: true}); }
