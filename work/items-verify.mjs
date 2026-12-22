// Checks a lab run of a story with own items: what was bought, what using them did and what the scenes gave
// and took, all from the probe's log and the saves the game itself wrote.
//   node work/native-campaign-lab.mjs work/items-demo.json --buy=own-flare:1,own-tonic:1 --use=1:own-tonic:2,3:own-flare:0
//   powershell -File work/test-campaign.ps1 -Pack <trial>/StudioCampaign_P.pak -Expect <trial>/campaign-expect.txt -Phases story -Seconds 170 -Offscreen -ShotDir <trial>/shots
//   node work/items-verify.mjs <trial> [lab folder]
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {factVariable} from '../scene-effects.mjs';

const reload = process.argv.includes('--reload'), [trial, folder] = process.argv.slice(2).filter(a => a !== '--reload');
const {project, keys, buy = '', use = ''} = JSON.parse(fs.readFileSync(path.join(trial, 'items.json'), 'utf8'));
const common = () => path.dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {encoding: 'utf8'}).trim());
const lab = folder || ['work/native-lab', path.join(common(), 'work/native-lab')].find(d => fs.existsSync(d));
const log = fs.readFileSync(path.join(lab, 'campaign-story.log'), 'utf8').split(/\r?\n/);
const saves = fs.readFileSync(path.join(lab, 'campaign-report.txt.saves'), 'utf8').split('\n').filter(l => l.startsWith('save '))
  .map(l => Object.values(JSON.parse(l.slice(5)).TrailRun || {})[0]).filter(Boolean);

let bad = 0;
const need = (ok, msg) => { console.log((ok ? 'ok  ' : 'BAD ') + msg); if (!ok) bad++; };
const byKey = Object.fromEntries(Object.entries(keys).map(([id, k]) => [k, project.items.find(i => i.id === id)]));
const name = k => byKey[k]?.name || k;
// "… bag Flour=120@0,0 Money=50000@…" as {Flour: 120, …}
const bag = line => { const o = {}; for (const m of (line || '').matchAll(/(\w+)=(\d+)@/g)) o[m[1]] = (o[m[1]] || 0) + Number(m[2]); return o; };
const count = (run, k) => run.Inventory.filter(i => i.Item === k).reduce((n, i) => n + i.Count, 0);
const list = (text, sep) => text.split(sep).filter(Boolean).map(x => x.split(':'));

// Reload: the bag the fresh game shows is the bag in the file it was given, and the next use works too.
if (reload) {
  const given = Object.values(JSON.parse(fs.readFileSync(path.join(lab, 'campaign-report.txt.items-save'), 'utf8')).TrailRun)[0], shown = bag(log.find(l => l.startsWith('loaded bag ')));
  for (const [k, it] of Object.entries(byKey)) need((shown[k] || 0) === count(given, k), `after loading: ${count(given, k)} x ${it.name}`);
  const i = log.findIndex(l => l.startsWith('using ')), k = log[i]?.split(' ')[1], after = log.slice(i).find(l => l.startsWith('used '));
  need(i > 0 && bag(after)[k] === bag(log[i])[k] - 1 || i > 0 && bag(log[i])[k] === 1 && !bag(after)[k], `used another ${name(k)} after loading: ${bag(log[i])[k]} -> ${bag(after)[k] || 0}`);
  console.log(bad ? bad + ' BAD' : 'items verified after loading'); process.exit(bad ? 1 : 0);
}

// Bought: the stacks, and the price with the shop's percentage.
const paid = bag(log.find(l => l.startsWith('paid, money')));
const start = Object.fromEntries((project.campaign.supplies || []).map(s => [keys[s.item] || s.item, Number(s.count)]));
const shop = project.trail.find(t => t.id === project.campaign.store);
for (const [k, n] of list(buy, ',')) {
  const it = byKey[k], line = log.find(l => l.startsWith('cart ' + n + ' x ' + k + ' ')), cost = Number(line?.match(/costs (\d+)/)?.[1] ?? -1);
  need(paid[k] === n * it.stack + (start[k] || 0), `bought ${n} stack(s) of ${name(k)}: ${paid[k]} in the bag`);
  need(cost === n * Math.round(it.stack * it.price * (shop.store.percent ?? 110) / 100), `it cost $${cost} (the game sells for whole dollars)`);
}
for (const s of project.campaign.supplies || []) if (keys[s.item]) need((paid[keys[s.item]] || 0) >= Number(s.count), `started with ${s.count} ${name(keys[s.item])}`);

// Used: one less in the bag, and the stats of the right travelers changed.
for (const [, k, who] of list(use, ',')) {
  const it = byKey[k], i = log.findIndex(l => l.startsWith('using ' + k + ' ')), rest = i < 0 ? [] : log.slice(i), after = rest.find(l => l.startsWith('used ' + k + ' '));
  if (!after) { need(false, name(k) + ' was used'); continue; }
  const a = bag(rest[0])[k] || 0, b = bag(after)[k] || 0;
  need(b === a - 1, `used ${name(k)}: ${a} -> ${b} in the bag`);
  const read = head => { const l = rest.find(x => x.startsWith(head)); return l && JSON.parse(l.slice(l.indexOf('{'))); };
  const from = read('stats before '), to = read('stats after ');
  if (!from || !to) { console.log('note the probe could not read stats here'); continue; }
  for (const s of it.use.stats) from[s.stat].forEach((v, c) => {
    const want = who === '0' || c === who - 1 ? Math.max(0, Math.min(6, v + s.value)) : v;
    need(Math.abs(to[s.stat][c] - want) < .05, `${s.stat} of traveler ${c + 1}: ${v} -> ${to[s.stat][c]} (expected ${want})`);
  });
}

// What the story remembers in the last save, and every own item over all saves.
const facts = saves.at(-1)?.Quests?.ZZStudioStory?.Variables || {};
for (const f of project.facts || []) {
  const value = facts[factVariable(project.id, f.id)] || 0, uses = list(use, ',').filter(x => byKey[x[1]]?.use?.fact?.fact === f.id).length;
  if (uses) need(value === uses, `the story remembers ${value} x ${f.name}`); else console.log(`note remembered at the end: ${f.name} = ${value}`);
}
for (const [k, it] of Object.entries(byKey)) {
  const line = saves.map(r => count(r, k));
  console.log(`note ${it.name} in ${saves.length} saves: ${line.filter((v, i) => v !== line[i - 1]).join(' -> ')}`);
}
need(saves.some(r => Object.values(keys).some(k => count(r, k))), 'the game writes own items into its saves');
console.log(bad ? bad + ' BAD' : 'items verified');
process.exitCode = bad ? 1 : 0;
