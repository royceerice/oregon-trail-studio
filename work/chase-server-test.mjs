// A story with a car chase through the Studio's own server: two such stories staged and built into one pack, which then
// holds the files made in Unreal once. Without those files the build says what to do. Never the live install.
//   node work/chase-server-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
process.chdir(path.join(import.meta.dirname, '..'));
fs.mkdirSync('work/trial', {recursive: true});
const port = process.env.STUDIO_TEST_PORT || '3498', demo = JSON.parse(fs.readFileSync('work/chase-demo.json', 'utf8'));
async function studio(games, work) {
  const root = fs.mkdtempSync(path.resolve('work/trial/chase-'));
  const server = spawn(process.execPath, ['server.mjs'], {env: {...process.env, PORT: port, GAME_DIR: root, STUDIO_WORKSPACE: path.join(root, 'workspace'), STUDIO_GAMES: games}, stdio: ['ignore', 'pipe', 'inherit']});
  const api = async (p, body) => (await fetch('http://localhost:' + port + p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})).json();
  try { await new Promise((r, no) => { server.stdout.once('data', r); server.once('exit', () => no(Error('The test server did not start. Is its port in use?'))); }); await work(api, root); }
  finally { const over = new Promise(r => server.once('exit', r)); server.kill(); await over; fs.rmSync(root, {recursive: true, force: true}); }
}
const story = (id, title) => ({...structuredClone(demo), id, title, profile: 'Default'});
const stage = async (api, p) => { const r = await api('/api/studio-projects', {...p, action: 'stage'}); assert(r.ok, r.error); assert.deepEqual(r.project.scenes.flatMap(s => s.options).filter(o => o.chance).map(o => o.chance.level), ['Easy', 'Normal', 'Hard'], 'the level is saved'); };
await studio('none', async api => { await stage(api, story('chase-a', 'Red Convertible')); const r = await api('/api/build-mod', {}); assert(!r.ok); assert.match(r.error, /not built on this computer yet.*work\/unreal-games\.mjs studio/); console.log('without the files: ' + r.error); });
if (!fs.existsSync('cache/unreal-games/studio/TheOregonTrail')) console.log('the rest is left out: node work/unreal-games.mjs studio');
else await studio('studio', async (api, root) => {
  fs.mkdirSync(path.join(root, 'TheOregonTrail/Content/Paks/~mods'), {recursive: true});
  await stage(api, story('chase-a', 'Red Convertible')); await stage(api, story('chase-b', 'Blue Convertible'));
  const r = await api('/api/build-mod', {}); assert(r.ok, r.error);
  const list = execFileSync('tools/repak.exe', ['list', r.outPak]).toString().split(/\r?\n/).filter(Boolean);
  for (const f of fs.readdirSync('cache/unreal-games/studio/TheOregonTrail', {recursive: true}).map(String).filter(f => /\.\w+$/.test(f))) assert.equal(list.filter(x => x.endsWith(f.replaceAll('\\', '/'))).length, 1, f);
  assert(!list.some(f => /BP_EventBase|OTGameMode/.test(f)), 'no stand-in in the pack');
  console.log('two stories with chases in one pack: ' + list.filter(f => /StudioGames|StudioChase/.test(f)).length + ' files made in Unreal, each once');
});
console.log('chase server test passed');
