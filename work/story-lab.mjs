// Lab build of a whole story script (docs/stories), read in the way the Studio's import does.
//   node work/story-lab.mjs docs/stories/fear-and-loathing.md [--picks=1.1:2,2.3:1,…] [--buy=Flour:2,…]
//     [--restock=Flour:350,Toolbox:6,keep:20] [--dry] [--no-wear]
// picks: which choice the probe takes in a scene, by the scene's number in the script (1 is the first; that is
// also what it takes without a pick). The scenes this leads to are worked out beforehand with the Studio's own
// rules (public/scene-rules.mjs), both ways wherever luck or a skill decides, and the build stops when the way
// would depend on the dice or a choice could be closed. --dry only prints that way.
// A story of 1300 miles takes about 71 days, so the probe has to eat and look after the wagon like a player: buy is
// what it gets in the first shop (stacks), restock what it fills up to in later towns (pounds, pieces; keep: dollars
// it does not spend), both by the names the shop shows: Flour, Toolbox, Medicine, Clothes. It repairs with a Toolbox,
// rearranges the bag, and gives medicine and fresh clothes by itself.
// Prints the trial folder. Then, with the lab free:
//   powershell -File work/test-campaign.ps1 -Pack <trial>/StudioCampaign_P.pak -Expect <trial>/campaign-expect.txt -Phases story -Seconds 900 -Offscreen
//   node work/choices-verify.mjs <trial>/replay.json <lab>/campaign-report.txt.saves
// The first checks the order of the scenes, their towns and the finish; the second every choice against the saves.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {importStory} from '../story-import.mjs';
import {campaignCatalog} from '../native-campaign.mjs';
import {downstream} from '../campaign-story.mjs';
import * as R from '../public/scene-rules.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--'));
const option = name => (args.find(a => a.startsWith('--' + name + '=')) || '').split('=')[1] || '';
if (!file) throw Error('Which story script?');
const cache = 'cache/extracted', name = path.basename(file, '.md');
const {ok, project, problems} = importStory(fs.readFileSync(file, 'utf8'), {cache, file: path.basename(file), id: 'lab-' + name});
if (!ok) throw Error(problems.join('\n'));

// The way through the story. worlds: every state the dice could have led to so far.
const picks = new Map(option('picks').split(',').filter(Boolean).map(x => x.split(':')).map(([n, k]) => [n, +k]));
const byId = new Map(project.scenes.map(s => [s.id, s])), way = [];
for (const n of picks.keys()) if (!project.scenes.some(s => s.number === n)) throw Error('No scene ' + n);
let worlds = [R.world(R.playStart(project, campaignCatalog(cache).play))];
for (let s = project.scenes[0]; s;) {
  way.push(s);
  if (!s.options.length) break;
  const k = picks.get(s.number) || 1, o = s.options[k - 1];
  if (!o) throw Error(s.number + ' has no choice ' + k);
  const closed = worlds.filter(w => !R.allowed(o, w)).length;
  const spends = o.effects.filter(e => e.kind === 'item' && e.value < 0 && !e.upTo);
  if (spends.length) console.log(`  Take care: ${s.number}, choice ${k} costs ${spends.map(e => -e.value + ' ' + e.item).join(', ')}. When that has been eaten or used up by then, the game keeps the choice closed and the run stops there.`);
  if (closed) throw Error(`${s.number}: choice ${k} (${o.label}) ${closed === worlds.length ? 'is closed' : 'can be closed, depending on the dice'}`);
  const next = new Map(), to = new Set();
  for (const w of worlds) for (const failed of !o.chance ? [false] : o.chance.kind === 'if' ? [!R.meets(o.chance.need, w)] : [false, true]) {
    const after = structuredClone(w);
    to.add(R.apply(o, failed, after, {}));
    next.set(JSON.stringify(after), after);
  }
  if (to.size > 1) throw Error(s.number + ': where choice ' + k + ' leads depends on the dice');
  console.log(s.number.padEnd(5), s.title, '->', k + ')', o.label);
  worlds = [...next.values()]; s = byId.get([...to][0]);
}
const last = way.at(-1), miles = project.routes.reduce((n, r) => n + +r.miles, 0);
const range = f => { const v = worlds.map(f), a = Math.min(...v), b = Math.max(...v); return a === b ? '' + a : a + ' to ' + b; };
console.log(last.number.padEnd(5), last.title, '(the end)');
console.log(`${way.length} scenes of ${project.scenes.length}, ${miles} miles, ends with $${range(w => w.money)} before shopping, ` + project.facts.map(f => f.name + ' ' + range(w => w.facts[f.id] || 0)).join(', '));

if (!args.includes('--dry')) {
  fs.mkdirSync('work/trial', {recursive: true});
  const root = fs.mkdtempSync(path.join('work/trial', 'story-')), spec = path.join(root, name + '.json');
  fs.writeFileSync(spec, JSON.stringify(project));
  const out = execFileSync(process.execPath, ['work/native-campaign-lab.mjs', spec, ...args.filter(a => /^--(use|no-wear)/.test(a))], {encoding: 'utf8', maxBuffer: 1 << 26});
  const {trial} = JSON.parse(out.slice(out.lastIndexOf('\n{') + 1)), at = path.join(trial, 'campaign-expect.txt');
  const town = id => project.trail.find(t => t.id === id).name;
  const line = s => [s.title, project.scenes.indexOf(s) + 1, s.stop ? downstream(project, s.stop).towns.map(town).join(',') : '*', ...(s.now ? ['now'] : [])].join('|');
  const expect = fs.readFileSync(at, 'utf8').split('\n').filter(l => l && !l.startsWith('story=') && !l.startsWith('picks='));
  expect.push('story=' + way.map(line).join(';'), 'picks=' + way.filter(s => picks.has(s.number)).map(s => s.title + ':' + picks.get(s.number)).join(';'));
  // The probe looks after the wagon as a player does: it needs to know how many places wide it is.
  expect.push('care=' + JSON.parse(fs.readFileSync('cache/extracted/TheOregonTrail/Content/DB/GameDB.json')).Wagons[project.campaign.wagon].Width);
  if (option('buy')) expect.push('buy=' + option('buy'));
  if (option('restock')) expect.push('restock=' + option('restock'));
  fs.writeFileSync(at, expect.join('\n') + '\n');
  // For choices-verify.mjs: the project with its own items under the names they have in a save.
  let text = JSON.stringify(project);
  const kept = path.join(trial, 'items.json');
  if (fs.existsSync(kept)) for (const [id, key] of Object.entries(JSON.parse(fs.readFileSync(kept)).keys)) text = text.replaceAll('"item":"' + id + '"', '"item":"' + key + '"');
  fs.writeFileSync(path.join(trial, 'replay.json'), text);
  fs.rmSync(root, {recursive: true});
  console.log(trial);
}
