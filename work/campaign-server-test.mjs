// API-level regression for Studio campaign mode. Runs a disposable server on port 3498 with
// GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder (never the live install), then:
// catalog -> check (good and broken) -> stage -> build -> compare the built pack with the lab
// compiler's output for the same project -> conflict rejection with a second pack in ~mods.
//   node work/campaign-server-test.mjs [--keep]
// Prints the trial folder; with --keep it leaves the built pak and campaign-expect.txt there for
// work/test-campaign.ps1.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/campaign-'));
console.log(root);
const server = spawn(process.execPath, ['server.mjs'], {env: {...process.env, PORT:process.env.STUDIO_TEST_PORT||'3498', GAME_DIR: root, STUDIO_WORKSPACE: path.join(root, 'workspace')}, stdio: ['ignore', 'pipe', 'inherit']});
const api = async (p, body, method = body ? 'POST' : 'GET') => {
  const res = await fetch('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'' + p, {method, headers: {'Content-Type': 'application/json'}, body: body && JSON.stringify(body)});
  return {status: res.status, json: await res.json()};
};
try {
  await new Promise((r, no) => { server.stdout.once('data', r); server.once('exit', () => no(Error('The test server did not start. Is its port in use?'))); });
  const {demoCardArt, demoMarkerArt} = await import('./campaign-card-demo.mjs');
  const project = JSON.parse(fs.readFileSync('work/campaign-demo.json'));
  Object.assign(project, {id: 'server-campaign-test', story: [], scenes: [], profile: 'Default'});
  project.campaign.cardArt = demoCardArt(256);
  for (const leg of project.legs) for (const pin of Object.values(leg.map.towns)) if (pin.art === 'demo') pin.art = demoMarkerArt();

  const cat = (await api('/api/campaign-catalog')).json;
  assert(cat.classes.includes('Physician') && cat.traits.includes('Kind') && cat.items.some(i => i.id === 'Flour'), 'catalog tables');
  assert(cat.cards.includes('S_Main_Journey_SnakeRiver') && cat.backgrounds.includes('LegS05') && cat.markers.includes('Leg1_FortKearny'), 'catalog art');
  console.log('catalog', cat.classes.length, 'classes', cat.cards.length, 'cards', cat.backgrounds.length, 'backgrounds', cat.markers.length, 'markers');

  const good = (await api('/api/campaign-check', project)).json;
  assert(good.ok, good.error);
  assert.deepEqual(good.legs.map(l => l.members), [['willow', 'cedar', 'fox', 'redrock'], ['redrock', 'pine', 'silver']]);
  const broken = structuredClone(project); broken.routes = broken.routes.filter(r => r.id !== 'r6');
  const bad = (await api('/api/campaign-check', broken)).json;
  assert(!bad.ok && /reach|dead end/i.test(bad.error), 'broken campaign not reported: ' + bad.error);
  console.log('check ok; broken campaign reported:', bad.error);

  const badStage = structuredClone(project); badStage.legs[1].map.base = 'Moon';
  const refused = await api('/api/studio-projects', {...badStage, action: 'stage'});
  assert(refused.status >= 400 && /Unknown map background/.test(refused.json.error), 'bad background staged');
  // Two towns on the same spot of one leg map are refused (by the check and at stage).
  const stacked = structuredClone(project), l2 = stacked.legs[1], [m0, m1] = Object.keys(l2.map.towns);
  l2.map.towns[m1] = {...l2.map.towns[m1], x: l2.map.towns[m0].x ?? 50, y: l2.map.towns[m0].y ?? 50};
  l2.map.towns[m0] = {...l2.map.towns[m0], x: l2.map.towns[m1].x, y: l2.map.towns[m1].y};
  const stackedCheck = (await api('/api/campaign-check', stacked)).json;
  assert(!stackedCheck.ok && /same spot/.test(stackedCheck.error), 'stacked pins not reported: ' + stackedCheck.error);
  const stackedStage = await api('/api/studio-projects', {...stacked, action: 'stage'});
  assert(stackedStage.status >= 400 && /same spot/.test(stackedStage.json.error), 'stacked pins staged');
  console.log('stacked pins refused:', stackedCheck.error);
  const staged = await api('/api/studio-projects', {...project, action: 'stage'});
  assert(staged.json.ok, staged.json.error);
  assert.equal(staged.json.project.mode, 'campaign');
  assert.equal(staged.json.project.legs.length, 2);
  assert.equal(staged.json.project.campaign.cardArt.width, 256);
  // A campaign is staged next to the main journey, not in its place.
  assert.deepEqual([staged.json.staged, staged.json.campaigns], [null, ['server-campaign-test']]);
  const listed = (await api('/api/studio-projects')).json;
  assert.deepEqual([listed.staged, listed.campaigns], [null, ['server-campaign-test']]);

  const mods = path.join(root, 'TheOregonTrail/Content/Paks/~mods'); fs.mkdirSync(mods, {recursive: true});
  const built = await api('/api/build-mod', {});
  assert(built.json.ok, built.json.error);
  assert.equal(built.json.nativeMap.campaigns.length, 1);
  const camp = built.json.nativeMap.campaigns[0];
  console.log('built', path.basename(built.json.outPak), built.json.size, 'bytes, scenario', camp.scenario, camp.legs.map(l => l.towns.length + ' towns').join(' / '));
  const unpacked = path.join(root, 'unpacked');
  execFileSync('tools/repak.exe', ['unpack', '-q', '--output', unpacked, built.json.outPak]);
  // The ledger is committed: a second stage reuses the same keys.
  const ledger = fs.readdirSync(path.join(root, 'workspace/profiles/Default/native-ids')).filter(f => f.startsWith('campaign-'));
  assert.equal(ledger.length, 1, 'campaign ledger not committed');

  // Same project through the lab compiler: identical database, strings and generated assets.
  fs.writeFileSync(path.join(root, 'project.json'), JSON.stringify(project));
  const lab = execFileSync(process.execPath, ['work/native-campaign-lab.mjs', path.join(root, 'project.json')]).toString();
  const trial = JSON.parse(lab.slice(lab.indexOf('{'))).trial;
  const stage = path.join(trial, 'stage');
  const files = fs.readdirSync(stage, {recursive: true}).filter(f => fs.statSync(path.join(stage, f)).isFile());
  for (const f of files) assert(fs.readFileSync(path.join(stage, f)).equals(fs.readFileSync(path.join(unpacked, f))), 'server build differs from lab build: ' + f);
  console.log('server pack matches the lab compiler for', files.length, 'files');
  const orig = JSON.parse(fs.readFileSync('cache/extracted/TheOregonTrail/Content/DB/GameDB.json'));
  const db = JSON.parse(fs.readFileSync(path.join(unpacked, 'TheOregonTrail/Content/DB/GameDB.json')));
  for (const [t, rows] of Object.entries(orig)) {
    assert.deepEqual(Object.keys(db[t]).slice(0, Object.keys(rows).length), Object.keys(rows), 'stock order changed in ' + t);
    for (const [k, v] of Object.entries(rows)) assert.deepEqual(db[t][k], v, 'stock row changed ' + t + ' ' + k);
  }
  console.log('stock database rows and order preserved');

  // Another installed pack that ships the journey-card table must block the build.
  const other = path.join(root, 'other'); fs.mkdirSync(path.join(other, 'TheOregonTrail/Content/DataTables'), {recursive: true});
  fs.copyFileSync(path.join(unpacked, 'TheOregonTrail/Content/DataTables/DT_ScenarioVisuals.uasset'), path.join(other, 'TheOregonTrail/Content/DataTables/DT_ScenarioVisuals.uasset'));
  execFileSync('tools/repak.exe', ['pack', '--version', 'V11', other, path.join(mods, 'Other_P.pak')]);
  const conflict = await api('/api/build-mod', {});
  assert(!conflict.json.ok && /Campaign conflict with Other_P\.pak/.test(conflict.json.error), 'conflict not detected: ' + JSON.stringify(conflict.json));
  console.log('conflict rejected:', conflict.json.error);
  fs.rmSync(path.join(mods, 'Other_P.pak'));

  if (process.argv.includes('--keep')) {
    fs.copyFileSync(built.json.outPak, path.join(root, 'StudioCampaign_P.pak'));
    fs.copyFileSync(path.join(trial, 'campaign-expect.txt'), path.join(root, 'campaign-expect.txt'));
    console.log('kept', path.join(root, 'StudioCampaign_P.pak'));
  }
  fs.rmSync(trial, {recursive: true, force: true});
  console.log('campaign server test passed');
} finally {
  server.kill();
  // The temporary game and workspace folder goes too, unless --keep left the build there for the lab.
  if (!process.argv.includes('--keep')) {
    await new Promise(r => server.exitCode !== null ? r() : server.once('exit', r));
    fs.rmSync(root, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});
  }
}
