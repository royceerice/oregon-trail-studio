// Isolated lab build of a native campaign.
//   node work/native-campaign-lab.mjs [project.json] [--db-only]
// Compiles the campaign database (native-campaign.mjs) and, unless --db-only, its journey card and
// leg maps (native-campaign-assets.mjs), packs work/campaign-trial-*/StudioCampaign_P.pak, verifies the
// pack and writes campaign-expect.txt for work/test-campaign.ps1. The ID ledger lives in the trial
// folder: nothing is written to the live game, the profile, or the project file.
// --db-only reuses the stock S_Default journey card and the Leg1/Leg2 maps (simulation-only check).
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
  assets = compileCampaignAssets(project, camp, stage, 'cache/extracted', {pak: 'work/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak'});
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
// Story scenes (campaign-story.mjs) on the morning event, then the progress guard the studio adds
// to every build (save-state.mjs).
const story = compileCampaignStory(project, stage, 'cache/extracted', camp);
if (story) { files.push(...story.files); isolateState(stage, 'cache/extracted'); installStoryQuest(stage, 'cache/extracted'); registerFacts(stage); console.log('story scenes', story.scenes, 'switch', story.switch); }
const pack = path.join(trial, 'StudioCampaign_P.pak');
execFileSync('tools/repak.exe', ['pack', '--version', 'V11', stage, pack]);
const check = path.join(trial, 'unpacked');
execFileSync('tools/repak.exe', ['unpack', '-q', '--output', check, pack]);
for (const rel of new Set(files)) assert(fs.readFileSync(path.join(check, rel)).equals(fs.readFileSync(path.join(stage, rel))), 'pack mismatch ' + rel);
fs.rmSync(check, {recursive: true});

const expect = campaignExpect(project, camp, assets, stage);
fs.writeFileSync(path.join(trial, 'campaign-expect.txt'), expectText(expect));
if (assets) fs.writeFileSync(path.join(trial, 'campaign-assets.json'), JSON.stringify(assets.summary, null, 2));
console.log(JSON.stringify({trial, pack, scenario: camp.scenario, legs: camp.legs.map(l => l.key), files: files.length}, null, 1));
