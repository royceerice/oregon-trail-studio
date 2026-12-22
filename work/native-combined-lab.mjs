// Isolated lab build of a combined pack: one native branch plus native campaigns, compiled into one
// stage in the order server.mjs packProfile uses (the branch, then each campaign chained onto it).
//   node work/native-combined-lab.mjs [--branch project.json] [campaign.json ...]
// Defaults: the Ash Ford branch with the demo map options (as native-map-lab.mjs), and
// work/campaign-demo.json + work/campaign-demo-2.json.
// Writes work/combined-trial-*/StudioCombined_P.pak with
//   map-expect.json          for work/test-map.ps1 -Expect (the branch's Leg 1 map)
//   campaign-expect-<n>.txt  for work/test-campaign.ps1 -Expect (each campaign; also the stock phase)
// and checks that every file a build owns is byte-identical to that build made on its own, and that
// the shared files (GameDB, ST_Database, marker / journey-card / leg-map tables, base layout) hold
// every build's rows on top of the untouched stock rows. Nothing touches the live game or a profile.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {compileBranch} from '../native-branch.mjs';
import {compileNativeMap, MARKERS} from '../native-map.mjs';
import {compileCampaign, DBFILE, CSV, EVENT_CSV} from '../native-campaign.mjs';
import {compileCampaignAssets, LEG_VISUALS, SCENARIO_VISUALS} from '../native-campaign-assets.mjs';
import {patchBaseLayout} from '../map-curves.mjs';
import {readPackage, dataTableRows} from '../map-asset.mjs';
import {demoMapOptions, mapExpect, prepareCampaign, campaignExpect, expectText} from './lab-expect.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const CACHE = 'cache/extracted', LAB_PAK = 'work/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak';
const BASE_LAYOUT = 'TheOregonTrail/Content/UI/Map/WBP_Map_Base_Layout';
const args = process.argv.slice(2);
const at = args.indexOf('--branch');
const branchFile = at >= 0 ? args.splice(at, 2)[1] : 'workspace/profiles/Default/studio-projects/ash-ford-independent.json';
const campaignFiles = args.length ? args : ['work/campaign-demo.json', 'work/campaign-demo-2.json'];
const load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const branchProject = () => { const p = load(branchFile); p.nativeMap ??= demoMapOptions(); return p; };
const campaignProject = f => prepareCampaign(load(f));

// --- the combined build ------------------------------------------------------------------------
const trial = fs.mkdtempSync('work/combined-trial-');
const stage = path.join(trial, 'stage'), ledger = path.join(trial, 'ledger');
const bp = branchProject();
const branch = compileBranch(bp, stage, CACHE, ledger, false);
const map = compileNativeMap(bp, stage, CACHE, branch.ids, {pak: LAB_PAK});
const afterBranch = JSON.parse(fs.readFileSync(path.join(stage, DBFILE), 'utf8'));
const owned = [{name: 'branch', files: [...map.files.filter(f => f !== DBFILE)]}];
const campaigns = campaignFiles.map(f => {
  const project = campaignProject(f);
  const camp = compileCampaign(project, stage, CACHE, ledger);
  assert(camp.chained, 'campaign did not chain onto the staged database');
  const assets = compileCampaignAssets(project, camp, stage, CACHE, {pak: LAB_PAK});
  owned.push({name: project.title, file: f, files: [...camp.files, ...assets.files]});
  return {file: f, project, camp, assets};
});
const shared = new Set([DBFILE, CSV, EVENT_CSV, ...[MARKERS, LEG_VISUALS, SCENARIO_VISUALS, BASE_LAYOUT].flatMap(t => [t + '.uasset', t + '.uexp'])]);
const all = [...new Set([branch.dbfile, branch.csv, ...owned.flatMap(o => o.files)])];

const pack = path.join(trial, 'StudioCombined_P.pak');
execFileSync('tools/repak.exe', ['pack', '--version', 'V11', stage, pack]);
const check = path.join(trial, 'unpacked');
execFileSync('tools/repak.exe', ['unpack', '-q', '--output', check, pack]);
for (const rel of all) assert(fs.readFileSync(path.join(check, rel)).equals(fs.readFileSync(path.join(stage, rel))), 'pack mismatch ' + rel);
fs.rmSync(check, {recursive: true});

// --- every build's own files equal that build made alone ---------------------------------------
const solo = (name, build) => {
  const dir = fs.mkdtempSync(path.join(trial, 'solo-'));
  const files = build(path.join(dir, 'stage'), path.join(dir, 'ledger'));
  return {dir, stage: path.join(dir, 'stage'), files};
};
const soloBranch = solo('branch', (st, led) => { const p = branchProject(); const b = compileBranch(p, st, CACHE, led, false); return compileNativeMap(p, st, CACHE, b.ids, {pak: LAB_PAK}).files; });
for (const rel of owned[0].files) if (!shared.has(rel)) assert(fs.readFileSync(path.join(stage, rel)).equals(fs.readFileSync(path.join(soloBranch.stage, rel))), 'branch file differs from the branch built alone: ' + rel);
const soloCampaigns = campaigns.map(c => solo(c.project.title, (st, led) => { const p = campaignProject(c.file); const k = compileCampaign(p, st, CACHE, led); return [...k.files, ...compileCampaignAssets(p, k, st, CACHE, {pak: LAB_PAK}).files]; }));
campaigns.forEach((c, i) => {
  for (const rel of owned[i + 1].files) if (!shared.has(rel)) assert(fs.readFileSync(path.join(stage, rel)).equals(fs.readFileSync(path.join(soloCampaigns[i].stage, rel))), c.project.title + ' file differs from the campaign built alone: ' + rel);
});

// --- shared files hold every build's rows on top of the stock rows -----------------------------
// The event texts: the stock file unchanged, then every campaign's pages with the same words as alone.
{
  const texts = dir => fs.readFileSync(path.join(dir, EVENT_CSV), 'utf8'), stock = texts(CACHE), both = texts(stage);
  assert(both.startsWith(stock), 'stock event texts changed');
  const own = t => t.slice(stock.length).split(/\r?\n/).filter(Boolean).map(l => l.replace(/,\d+,BASE,$/, '')); // without the order number
  const all = own(both), orders = both.slice(stock.length).match(/,\d+,BASE,/g) || [];
  assert.equal(new Set(orders).size, orders.length, 'an order number is used twice in the event texts');
  let sum = 0;
  for (const c of soloCampaigns) { const mine = own(texts(c.stage)); sum += mine.length; for (const l of mine) assert(all.includes(l), 'event text missing or changed: ' + l.slice(0, 90)); }
  assert.equal(all.length, sum, 'event texts of nobody');
}
const stockDb = load(path.join(CACHE, DBFILE)), db = load(path.join(stage, DBFILE));
for (const [t, rows] of Object.entries(stockDb)) {
  assert.deepEqual(Object.keys(db[t]).slice(0, Object.keys(rows).length), Object.keys(rows), 'stock order changed in ' + t);
  for (const [k, v] of Object.entries(rows)) assert.deepEqual(db[t][k], v, 'stock row changed ' + t + ' ' + k);
}
for (const [t, rows] of Object.entries(afterBranch)) for (const [k, v] of Object.entries(rows)) assert.deepEqual(db[t][k], v, 'branch row changed ' + t + ' ' + k);
const soloDb = soloCampaigns.map(s => load(path.join(s.stage, DBFILE)));
campaigns.forEach((c, i) => {
  // Every campaign row is in the combined DB exactly as in its solo build, except location UniqueIDs,
  // which continue after the rows already present.
  for (const [t, rows] of Object.entries(soloDb[i])) for (const [k, v] of Object.entries(rows)) if (!(k in stockDb[t])) {
    const got = db[t][k];
    assert(got, c.project.title + ' row missing ' + t + ' ' + k);
    assert.deepEqual(t === 'Locations' ? {...got, UniqueID: 0} : got, t === 'Locations' ? {...v, UniqueID: 0} : v, c.project.title + ' row differs ' + t + ' ' + k);
  }
});
const uids = Object.values(db.Locations).map(l => l.UniqueID);
assert.equal(new Set(uids).size, uids.length, 'location UniqueIDs must be unique');
const csvRows = fs.readFileSync(path.join(stage, CSV), 'utf8').split('\r\n').filter(l => l.startsWith('ZZStudio'));
const orders = csvRows.map(l => +l.slice(l.lastIndexOf(',') + 1));
assert.equal(new Set(orders).size, orders.length, 'string Order numbers must be unique');
assert.equal(new Set(csvRows.map(l => l.split(',')[0])).size, csvRows.length, 'string keys must be unique');
const rowNames = (dir, rel) => dataTableRows(readPackage(path.join(dir, rel + '.uasset'), path.join(dir, rel + '.uexp'))).rows.map(r => r.name);
const tableReport = {};
for (const rel of [MARKERS, LEG_VISUALS, SCENARIO_VISUALS]) {
  const stockRows = rowNames(CACHE, rel), got = rowNames(stage, rel);
  assert.deepEqual(got.slice(0, stockRows.length), stockRows, 'stock rows changed in ' + rel);
  const want = [soloBranch, ...soloCampaigns].flatMap(s => fs.existsSync(path.join(s.stage, rel + '.uasset')) ? rowNames(s.stage, rel).slice(stockRows.length) : []);
  assert.deepEqual(got.slice(stockRows.length), want, 'combined rows of ' + rel);
  tableReport[path.basename(rel)] = got.length - stockRows.length + ' added';
}
const base = patchBaseLayout(CACHE);
assert(fs.readFileSync(path.join(stage, BASE_LAYOUT + '.uasset')).equals(base.uasset) && fs.readFileSync(path.join(stage, BASE_LAYOUT + '.uexp')).equals(base.uexp), 'base layout');
for (const s of [soloBranch, ...soloCampaigns]) fs.rmSync(s.dir, {recursive: true});

// --- probe expectations ------------------------------------------------------------------------
fs.writeFileSync(path.join(trial, 'map-expect.json'), JSON.stringify(mapExpect(bp, branch, map, pack), null, 2));
// The default journey keeps the stock Independence road plus the branch's own entry road.
const branchroads = Object.entries(branch.added.Routes).filter(([, r]) => r.Start === 'Independence').map(([k]) => k).join(',');
campaigns.forEach((c, i) => fs.writeFileSync(path.join(trial, `campaign-expect-${i + 1}.txt`), expectText({...campaignExpect(c.project, c.camp, c.assets, stage), branchroads})));
console.log(JSON.stringify({trial, pack, bytes: fs.statSync(pack).size, files: all.length, branch: {towns: bp.trail.length, map: map.files.length}, campaigns: campaigns.map(c => ({title: c.project.title, scenario: c.camp.scenario, legs: c.camp.legs.length})), tables: tableReport, branchroads}, null, 1));
