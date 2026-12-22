// API-level regression for combined packs: a native branch plus native campaigns, staged together and
// built in one Build & Install. Runs a disposable server on port 3498 with GAME_DIR and
// STUDIO_WORKSPACE in a fresh work/trial folder (never the live install), then:
//   stage branch + 2 campaigns -> build -> the pack equals work/native-combined-lab.mjs for the same
//   projects, every ledger committed -> unstage one campaign -> rebuild -> clear the main journey
//   (campaigns stay) -> a campaign staged the old way (main slot) still builds -> 8-campaign limit
//   -> a conflicting pack in ~mods is refused.
//   node work/combined-server-test.mjs [--keep]
// With --keep the combined pak and the probe expectations (map-expect.json, campaign-expect-<n>.txt)
// stay in the trial folder for work/test-map.ps1 and work/test-campaign.ps1.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readPackage, dataTableRows} from '../map-asset.mjs';
import {demoMapOptions, prepareCampaign} from './lab-expect.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const keep = process.argv.includes('--keep');
fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/combined-'));
console.log(root);
const server = spawn(process.execPath, ['server.mjs'], {env: {...process.env, PORT:process.env.STUDIO_TEST_PORT||'3498', GAME_DIR: root, STUDIO_WORKSPACE: path.join(root, 'workspace')}, stdio: ['ignore', 'pipe', 'inherit']});
const api = async (p, body, method = body ? 'POST' : 'GET') => {
  const res = await fetch('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'' + p, {method, headers: {'Content-Type': 'application/json'}, body: body && JSON.stringify(body)});
  return {status: res.status, json: await res.json()};
};
const load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const asProject = p => ({story: [], scenes: [], ...p, profile: 'Default'});
const rows = (dir, rel) => dataTableRows(readPackage(path.join(dir, rel + '.uasset'), path.join(dir, rel + '.uexp'))).rows.map(r => r.name);
const DT = 'TheOregonTrail/Content/DataTables/';
const unpack = (pak, dir) => { fs.rmSync(dir, {recursive: true, force: true}); execFileSync('tools/repak.exe', ['unpack', '-q', '--output', dir, pak]); return dir; };
try {
  await new Promise((r, no) => { server.stdout.once('data', r); server.once('exit', () => no(Error('The test server did not start. Is its port in use?'))); });
  const mods = path.join(root, 'TheOregonTrail/Content/Paks/~mods'); fs.mkdirSync(mods, {recursive: true});
  const base = path.join(root, 'workspace/profiles/Default');

  // The Ash Ford branch with the lab's demo map options, and the two lab campaigns.
  const branch = asProject({...load('workspace/profiles/Default/studio-projects/ash-ford-independent.json'), id: 'combined-branch-test', mode: 'branch', nativeMap: demoMapOptions()});
  const files = ['work/campaign-demo.json', 'work/campaign-demo-2.json'];
  const camps = files.map(f => asProject(prepareCampaign(load(f))));
  const stage = async p => { const r = await api('/api/studio-projects', {...p, action: 'stage'}); assert(r.json.ok, r.json.error); return r.json; };
  let s = await stage(branch);
  assert.deepEqual([s.staged, s.campaigns], ['combined-branch-test', []]);
  for (const c of camps) s = await stage(c);
  assert.deepEqual([s.staged, s.campaigns], ['combined-branch-test', camps.map(c => c.id)], 'campaigns are staged next to the branch');
  const listed = (await api('/api/studio-projects')).json;
  assert.deepEqual([listed.staged, listed.campaigns], [s.staged, s.campaigns]);
  console.log('staged branch', s.staged, '+ campaigns', s.campaigns.join(', '));

  // One build holds all three.
  const built = (await api('/api/build-mod', {})).json;
  assert(built.ok, built.error);
  assert.deepEqual(built.nativeMap.campaigns.map(c => c.title), camps.map(c => c.title));
  assert(built.nativeMap.order?.length, 'branch map summary missing');
  console.log('built', path.basename(built.outPak), built.size, 'bytes:', built.nativeMap.files.length, 'native files, branch map with', built.nativeMap.order.length, 'pins,', built.nativeMap.campaigns.map(c => c.scenario).join(', '));
  const unpacked = unpack(built.outPak, path.join(root, 'unpacked'));
  if (keep) fs.copyFileSync(built.outPak, path.join(root, 'StudioCombined_P.pak'));
  const ledger = fs.readdirSync(path.join(base, 'native-ids')).sort();
  assert.equal(ledger.filter(f => f.startsWith('ids-')).length, 1, 'branch ledger not committed: ' + ledger);
  assert.equal(ledger.filter(f => f.startsWith('campaign-')).length, 2, 'campaign ledgers not committed: ' + ledger);

  // The same projects through the lab: identical files (the lab also checks each build against itself built alone).
  fs.writeFileSync(path.join(root, 'branch.json'), JSON.stringify(branch));
  camps.forEach((c, i) => fs.writeFileSync(path.join(root, `campaign-${i + 1}.json`), JSON.stringify(c)));
  const out = execFileSync(process.execPath, ['work/native-combined-lab.mjs', '--branch', path.join(root, 'branch.json'), ...camps.map((c, i) => path.join(root, `campaign-${i + 1}.json`))]).toString();
  const lab = JSON.parse(out.slice(out.indexOf('{')));
  const labStage = path.join(lab.trial, 'stage');
  const labFiles = fs.readdirSync(labStage, {recursive: true}).filter(f => fs.statSync(path.join(labStage, f)).isFile());
  for (const f of labFiles) assert(fs.readFileSync(path.join(labStage, f)).equals(fs.readFileSync(path.join(unpacked, f))), 'server build differs from the lab build: ' + f);
  assert.deepEqual(built.nativeMap.files.slice().sort(), labFiles.map(f => f.replace(/\\/g, '/')).sort(), 'native file list');
  console.log('server pack matches the combined lab build for', labFiles.length, 'files');
  const stockScenarioRows = rows('cache/extracted', DT + 'DT_ScenarioVisuals').length;
  assert.deepEqual(rows(unpacked, DT + 'DT_ScenarioVisuals').slice(stockScenarioRows), built.nativeMap.campaigns.map(c => c.scenario));

  // Unstage the first campaign: the next build has the branch and the second campaign only.
  const un = (await api('/api/studio-projects', {...camps[0], action: 'unstage'})).json;
  assert.deepEqual([un.staged, un.campaigns], ['combined-branch-test', [camps[1].id]]);
  const two = (await api('/api/build-mod', {})).json;
  assert(two.ok, two.error);
  const second = unpack(two.outPak, path.join(root, 'unpacked-2'));
  assert.deepEqual(rows(second, DT + 'DT_ScenarioVisuals').slice(stockScenarioRows), [built.nativeMap.campaigns[1].scenario]);
  const db2 = load(path.join(second, 'TheOregonTrail/Content/DB/GameDB.json'));
  assert(!db2.Scenarios[built.nativeMap.campaigns[0].scenario] && db2.Scenarios[built.nativeMap.campaigns[1].scenario], 'unstaged campaign still built');
  assert(Object.keys(db2.Locations).some(k => k.startsWith('ZZStudioTown') && db2.LegLocations['Leg1#' + k]), 'branch towns missing');
  console.log('unstaged', camps[0].title + ': rebuilt with the branch and', camps[1].title);

  // Clearing the main journey leaves the campaigns staged.
  const cleared = (await api('/api/studio-projects', {...branch, action: 'unstage'})).json;
  assert.deepEqual([cleared.staged, cleared.campaigns], [null, [camps[1].id]]);
  const alone = (await api('/api/build-mod', {})).json;
  assert(alone.ok && alone.nativeMap.campaigns.length === 1 && !alone.nativeMap.order, 'campaign-only build');
  console.log('branch unstaged: campaigns stay staged and build on their own');

  // A campaign staged before campaigns could be combined (in the main slot) still counts as staged.
  fs.writeFileSync(path.join(base, 'active-journey.json'), JSON.stringify({...camps[0], id: camps[0].id}));
  const legacy = (await api('/api/studio-projects')).json;
  assert.deepEqual([legacy.staged, legacy.campaigns.slice().sort()], [null, [camps[0].id, camps[1].id].sort()]);
  const legacyBuild = (await api('/api/build-mod', {})).json;
  assert(legacyBuild.ok && legacyBuild.nativeMap.campaigns.length === 2, 'old main-slot campaign builds with the list: ' + legacyBuild.error);
  const unLegacy = (await api('/api/studio-projects', {...camps[0], action: 'unstage'})).json;
  assert.deepEqual([unLegacy.staged, unLegacy.campaigns], [null, [camps[1].id]]);
  assert(!fs.existsSync(path.join(base, 'active-journey.json')), 'old main-slot campaign not cleared');
  console.log('old main-slot campaign: listed, built and unstaged');

  // At most 8 campaigns.
  for (let i = 2; i <= 8; i++) await stage({...camps[1], id: 'combined-copy-' + i, title: 'Copy ' + i});
  const ninth = await api('/api/studio-projects', {...camps[1], id: 'combined-copy-9', title: 'Copy 9', action: 'stage'});
  assert(ninth.status >= 400 && /Up to 8 campaigns/.test(ninth.json.error), 'ninth campaign staged');
  const restage = await stage({...camps[1], title: 'Lantern Ridge Trail'});
  assert.equal(restage.campaigns.length, 8, 'restaging keeps its place');
  assert.equal(restage.campaigns[0], camps[1].id);
  console.log('8 campaigns staged; the ninth is refused; restaging keeps the order');
  for (let i = 2; i <= 8; i++) await api('/api/studio-projects', {...camps[1], id: 'combined-copy-' + i, action: 'unstage'});

  // Another installed pack that ships the marker table blocks the combined build.
  await stage(branch); await stage(camps[0]);
  const other = path.join(root, 'other'); fs.mkdirSync(path.join(other, DT), {recursive: true});
  fs.copyFileSync(path.join(unpacked, DT + 'DT_LegLocationVisuals.uasset'), path.join(other, DT + 'DT_LegLocationVisuals.uasset'));
  execFileSync('tools/repak.exe', ['pack', '--version', 'V11', other, path.join(mods, 'Other_P.pak')]);
  const conflict = (await api('/api/build-mod', {})).json;
  assert(!conflict.ok && /conflict with Other_P\.pak/i.test(conflict.error), 'conflict not detected: ' + JSON.stringify(conflict));
  console.log('conflict rejected:', conflict.error);
  fs.rmSync(path.join(mods, 'Other_P.pak'));

  if (keep) {
    // The server's first build (branch + both campaigns), with the lab's probe expectations for it.
    for (const f of fs.readdirSync(lab.trial).filter(f => /expect/.test(f))) fs.copyFileSync(path.join(lab.trial, f), path.join(root, f));
    console.log('kept', path.join(root, 'StudioCombined_P.pak'));
  }
  fs.rmSync(lab.trial, {recursive: true, force: true});
  console.log('combined server test passed');
} finally {
  server.kill();
  if (!keep) {
    await new Promise(r => server.exitCode !== null ? r() : server.once('exit', r));
    fs.rmSync(root, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});
  }
}
