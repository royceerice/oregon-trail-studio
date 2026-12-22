// Lab packs for choices that matter, built by the real Studio build from work/choices-demo.json (a
// disposable server on port 3498, never the live install), each with the choices the probe takes:
//   --family builds the first three scenes with all six pairs and the daily hub.
//   win    take the suitcase, luck 99%, easy check, sell the fiddle
//   lose   leave the suitcase, luck 1%, hard check, keep what there is
//   road   the second half from day 1: drive on through the dust (wagon, 3 hours), somebody leaves
//          and comes back, everything is handed over
//   alone  the same, waiting out the dust (6 hours) with nobody leaving, so nobody is on the road
//   checks five hard skill checks in a row, tried by a random traveler
//   gate   the dice scene alone; the probe asks for the choice that needs $1000
//   node work/choices-lab.mjs     prints the folder; then, one at a time:
//   powershell -File work/test-campaign.ps1 -Pack <dir>/win.pak -Expect <dir>/win-expect.txt -Phases story -Seconds 110
//   node work/choices-verify.mjs <dir>/win.json <lab>/campaign-report.txt.saves
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const demo = JSON.parse(fs.readFileSync('work/choices-demo.json', 'utf8'));
fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/choices-'));
fs.mkdirSync(path.join(root, 'TheOregonTrail/Content/Paks/~mods'), {recursive: true});
const server = spawn(process.execPath, ['server.mjs'], {env: {...process.env, PORT: '3498', GAME_DIR: root, STUDIO_WORKSPACE: path.join(root, 'workspace')}, stdio: ['ignore', 'pipe', 'inherit']});
const api = async (p, body) => (await fetch('http://localhost:3498' + p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})).json();
const variant = (percent, difficulty) => { const p = structuredClone(demo); p.scenes[2].options[0].chance.percent = percent; p.scenes[3].options[0].chance.difficulty = difficulty; return p; };
// Some of the scenes only (short runs: the lab's wagon now and then stops for good after a week).
const part = (p, from, to) => { p.scenes = p.scenes.slice(from, to); const ids = p.scenes.map(s => s.id); for (const s of p.scenes) for (const o of s.options) for (const x of [o, o.chance]) if (x && !ids.includes(x.to)) x.to = ''; return p; };
// The patrol five times over, hard and tried by anyone, so that some checks fail.
const checks = part(variant(50, 'Hard'), 3, 4);
checks.scenes = Array.from({length: 5}, (_, i) => { const s = structuredClone(checks.scenes[0]); s.id += i; s.title += ' ' + (i + 1); s.options[0].chance.who = 'random'; for (const x of [...s.options, s.options[0].chance]) x.to = i < 4 ? 'patrol' + (i + 1) : ''; return s; });
const family = process.argv.includes('--family');
const packs = family ? {family: [part(variant(99, 'Easy'),0,3), {}]} : {
  win: [part(variant(99, 'Easy'), 0, 5), {'A buyer for the fiddle': 2}],
  lose: [part(variant(1, 'Hard'), 0, 5), {'The suitcase': 2}],
  road: [part(variant(50, 'Default'), 5, 9), {}],
  alone: [part(variant(50, 'Default'), 5, 9), {'Dust': 2, 'An empty blanket': 2}],
  checks: [checks, {}],
  gate: [part(variant(50, 'Default'), 2, 3), {'Dice behind the barn': 3}],
};
try {
  await new Promise((r, no) => { server.stdout.once('data', r); server.once('exit', () => no(Error('The test server did not start. Is its port in use?'))); });
  for (const [name, [project, picks]] of Object.entries(packs)) {
    if(family){
      const rel=await api('/api/relationships',{enabled:true,hubMode:'always', pairs:{'0_2':'siblings'}});
      assert(rel.ok,rel.error);
    }
    const staged = await api('/api/studio-projects', {...project, profile: 'Default', action: 'stage'}); assert(staged.ok, staged.error);
    const built = await api('/api/build-mod', {}); assert(built.ok, built.error);
    fs.copyFileSync(built.outPak, path.join(root, name + '.pak'));
    fs.writeFileSync(path.join(root, name + '.json'), JSON.stringify({project, picks,...(family?{quest:'ZZStudioFamily'}:{})}, null, 1));
    if(family) {
      fs.writeFileSync(path.join(root,'reload-expect.txt'),[
        'scenario=S_OregonTrail','towns=','legs=','storystock=1','storyquest=ZZStudioFamily','familyhub=1',
        'eventinfo=1','speed=4','loadsave=1','familyreload=1','story=','storydays=30',''
      ].join('\n'));
    }
    // The scenes met with those choices (every demo chance leads on to the same scene either way).
    const story = [];
    for (let s = project.scenes[0]; s; s = project.scenes.find(x => x.id === s.options[(picks[s.title] || 1) - 1].to)) story.push(s.title + '|' + (project.scenes.indexOf(s) + 1) + '|*');
    fs.writeFileSync(path.join(root, name + '-expect.txt'), Object.entries({scenario: 'S_OregonTrail', towns: '', legs: '', storystock: 1, storyquest: family?'ZZStudioFamily':'ZZStudioStory', ...(family?{familyhub:1,eventinfo:1,speed:4}:{}), story: story.join(';'), storydays: story.length + 5,
      storychoices: 1, picks: Object.entries(picks).map(([t, k]) => t + ':' + k).join(';')}).map(([k, v]) => k + '=' + v).join('\n') + '\n');
  }
  console.log(root);
} catch (e) { console.error(e); process.exitCode = 1; } finally { server.kill(); }
