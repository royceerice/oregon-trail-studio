// Isolated lab build of a native campaign.
//   node work/native-campaign-lab.mjs [project.json] [--db-only] [--no-wear] [--buy=item:stacks,…] [--use=day:item:who,…]
// Compiles the campaign database (native-campaign.mjs) and, unless --db-only, its journey card and
// leg maps (native-campaign-assets.mjs), packs work/campaign-trial-*/StudioCampaign_P.pak, verifies the
// pack and writes campaign-expect.txt for work/test-campaign.ps1. The ID ledger lives in the trial
// folder: nothing is written to the live game, the profile, or the project file.
// --db-only reuses the stock S_Default journey card and the Leg1/Leg2 maps (simulation-only check).
// --no-wear puts the campaign's own roads in the game's Tutorial region, where the wagon takes no wear. For
// lab runs only: wear is suspected of making the wagon stand still (docs/FINDINGS.md, open question 2).
// --buy and --use: what the probe buys in the starting shop and uses on the way (story phase), by the item's id
// in the project or its key in the game. who is a traveler, 1 to 4, or 0 when it works for everyone.
// work/items-verify.mjs <trial> then checks the saves. work/items-demo.json is the story for it.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {compileCampaign} from '../native-campaign.mjs';
import {compileCampaignStory, installStoryQuest, registerFacts} from '../campaign-story.mjs';
import {isolateState} from '../save-state.mjs';
import {prepareCampaign, campaignExpect, expectText} from './lab-expect.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const args = process.argv.slice(2);
const dbOnly = args.includes('--db-only');
const file = args.find(a => !a.startsWith('--')) || 'work/campaign-demo.json';
const project = JSON.parse(fs.readFileSync(file));
prepareCampaign(project);
if (dbOnly) {
  project.campaign.visual = 'S_Default';
  project.legs.forEach((l, i) => { l.visual = ['Leg1', 'Leg2', 'Leg3', 'Leg4', 'Leg5'][i]; });
}
const trial = fs.mkdtempSync('work/campaign-trial-');
const stage = path.join(trial, 'stage');
const camp = compileCampaign(project, stage, 'cache/extracted', path.join(trial, 'ledger'));
let files = [...camp.files], assets = null;
if (!dbOnly) {
  const {compileCampaignAssets} = await import('../native-campaign-assets.mjs');
  assets = compileCampaignAssets(project, camp, stage, 'cache/extracted', {pak: ['work', '../oregon-trail-modder/work'].map(d => d + '/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak').find(f => fs.existsSync(f))});
  files.push(...assets.files);
  // Each leg's background must be its chosen stock base plus painted roads: most pixels unchanged.
  const {readPackage} = await import('../map-asset.mjs');
  const {mapInternals: M} = await import('../native-map.mjs');
  const {backgroundAsset, mapBackground} = await import('../native-campaign-assets.mjs');
  const pixelsOf = b => { const p = readPackage(b + '.uasset', b + '.uexp'), d = p.data(p.exports[0]), t = M.textureInfo(d); return d.subarray(t.offset, t.offset + t.size); };
  for (const leg of camp.legs) {
    const base = mapBackground(project.legs[leg.index]);
    const a = pixelsOf(path.join('cache/extracted', backgroundAsset(base))), b = pixelsOf(path.join(stage, 'TheOregonTrail/Content/Studio/Map/T_Studio' + leg.key));
    let same = 0; for (let i = 0; i < a.length; i += 4) same += a.readUInt32LE(i) === b.readUInt32LE(i);
    const share = same / (a.length / 4);
    console.log('background', leg.key, base, (share * 100).toFixed(1) + '% unchanged');
    assert(project.legs[leg.index].map?.pixels || share > 0.9, 'leg background does not come from ' + base);
  }
}
// The minigames made in Unreal come with the pictures of a campaign; here without them.
if (dbOnly) for (const [f, data] of (await import('../unreal-minigames.mjs')).compileMadeGames(project, stage, 'cache/extracted')) { fs.mkdirSync(path.dirname(path.join(stage, f)), {recursive: true}); fs.writeFileSync(path.join(stage, f), data); files.push(f); }
// Story scenes (campaign-story.mjs) on the morning event, then the progress guard the studio adds
// to every build (save-state.mjs).
const story = compileCampaignStory(project, stage, 'cache/extracted', camp);
if (story) { files.push(...story.files); isolateState(stage, 'cache/extracted'); installStoryQuest(stage, 'cache/extracted'); registerFacts(stage); console.log('story scenes', story.scenes, 'switch', story.switch); }
if (args.includes('--no-wear')) {
  // On the text, so every number keeps the form the game wrote it in.
  const at = path.join(stage, camp.dbfile);
  let text = fs.readFileSync(at, 'utf8');
  for (const id of camp.routeIds.values()) {
    const row = new RegExp('("' + id + '"\\s*:\\s*\\{[^{}]*"Region"\\s*:\\s*")[^"]*(")', 'g'), found = [...text.matchAll(row)];
    assert.equal(found.length, 1, 'one road row for ' + id);
    text = text.replace(row, '$1Tutorial$2');
  }
  JSON.parse(text);
  fs.writeFileSync(at, text);
}
const pack = path.join(trial, 'StudioCampaign_P.pak');
execFileSync('tools/repak.exe', ['pack', '--version', 'V11', stage, pack]);
const check = path.join(trial, 'unpacked');
execFileSync('tools/repak.exe', ['unpack', '-q', '--output', check, pack]);
for (const rel of new Set(files)) assert(fs.readFileSync(path.join(check, rel)).equals(fs.readFileSync(path.join(stage, rel))), 'pack mismatch ' + rel);
fs.rmSync(check, {recursive: true});

const expect = campaignExpect(project, camp, assets, stage);
const option = name => (args.find(a => a.startsWith('--' + name + '=')) || '').split('=')[1];
const gameItem = id => { const k = camp.items.get(id) || id; assert(camp.out.Items[k], 'No item ' + id); return k; };
if (option('buy')) expect.buy = option('buy').split(',').map(x => { const [id, n] = x.split(':'); return [gameItem(id), n].join(':'); }).join(',');
if (option('use')) expect.use = option('use').split(',').map(x => { const [day, id, who] = x.split(':'); return [day, gameItem(id), who].join(':'); }).join(',');
if (project.items?.length) {
  expect.itemnames = project.items.map(i => camp.items.get(i.id) + ':' + i.name.replace(/[,:]/g, '')).join(',');
  const plain = {...project, items: project.items.map(i => ({...i, art: undefined}))};
  fs.writeFileSync(path.join(trial, 'items.json'), JSON.stringify({project: plain, keys: Object.fromEntries(camp.items), buy: expect.buy, use: expect.use}, null, 1));
}
fs.writeFileSync(path.join(trial, 'campaign-expect.txt'), expectText(expect));
// The second run: a fresh game loads the save made after the last use, uses one more of the last item and drives on.
if (expect.use) {
  const [, last, who] = expect.use.split(',').at(-1).split(':'), {buy, story, ...rest} = expect;
  fs.writeFileSync(path.join(trial, 'reload-expect.txt'), expectText({...rest, loadsave: 1, itemreload: 1, story: '', use: '1:' + last + ':' + who}));
}
if (assets) fs.writeFileSync(path.join(trial, 'campaign-assets.json'), JSON.stringify(assets.summary, null, 2));
console.log(JSON.stringify({trial, pack, scenario: camp.scenario, legs: camp.legs.map(l => l.key), files: files.length}, null, 1));
