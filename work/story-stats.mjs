// How a story script plays: random plays, and what comes out of them.
//   node work/story-stats.mjs docs/stories/<story>.md [--plays=4000]
//   node work/story-stats.mjs docs/stories/<story>.md --like=<an older copy of it> [--write]
// Prints how many pages and mornings a trip has, how often each ending comes, what the remembered numbers are at the end, how often
// a choice is open and an "If" is true, and which scenes hardly anybody sees.
// More scenes mean more of everything that is remembered, so what a choice asks for gets too easy. --like finds, for every
// condition with a number above 1 that the older copy has too, the number that is reached as often as it was there. --write puts
// them into the script.
import fs from 'node:fs';
import {importStory} from '../story-import.mjs';
import {campaignCatalog} from '../native-campaign.mjs';
import * as R from '../public/scene-rules.mjs';

const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--')), opt = n => args.find(a => a.startsWith(`--${n}=`))?.split('=')[1], plays = +opt('plays') || 4000;
const cache = 'cache/extracted', game = campaignCatalog(cache).play, q = (a, f) => [...a].sort((x, y) => x - y)[Math.floor(f * (a.length - 1))], pc = n => String(Math.round(n * 100)).padStart(3) + ' %';

function run(file) {
  const {project: p, problems} = importStory(fs.readFileSync(file, 'utf8'), {cache, id: 'stats'}); if (!p) throw Error(problems.join('\n'));
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647, by = new Map(p.scenes.map(s => [s.id, s])), add = (m, k, v) => m.has(k) ? m.get(k).push(v) : m.set(k, [v]);
  const seen = new Map(), ends = new Map(), facts = new Map(), asked = new Map(), values = new Map(); let pages = 0, mornings = 0, most = 0;
  for (let n = 0; n < plays; n++) {
    const w = R.world(R.playStart(p, game)); let s = p.scenes[0], k = 0;
    for (;;) {
      k++; mornings += +!s.now; seen.set(s, (seen.get(s) || 0) + 1);
      if (!s.options.length) break;
      if (s.options.some(o => by.get(o.to) && !by.get(o.to).options.length)) for (const f of p.facts) add(facts, f.name, w.facts[f.id] || 0);
      for (const [i, o] of s.options.entries()) {
        if (o.needs?.length) add(asked, `open: ${s.number} ${o.label}`, R.allowed(o, w));
        for (const c of [...(o.needs || []), ...(o.chance?.kind === 'if' ? [o.chance.need] : [])]) if (c.kind === 'fact') add(values, [s.number, i, p.facts.find(f => f.id === c.fact).name, c.op === 'below' ? 'below' : 'at least'].join('|'), w.facts[c.fact] || 0);
      }
      const open = s.options.filter(o => R.allowed(o, w)), o = open[Math.floor(rand() * open.length)], step = {choice: s.options.indexOf(o), ...R.roll(o, w, game, rand)};
      if (o.chance?.kind === 'if') add(asked, `true: ${s.number} ${o.label}`, !step.failed);
      s = by.get(R.apply(o, step.failed, w, step));
    }
    pages += k; most = Math.max(most, k); ends.set(s, (ends.get(s) || 0) + 1);
  }
  return {p, seen, ends, facts, asked, values, pages: pages / plays, mornings: mornings / plays, most};
}
// The numbers a script asks for: scene, choice, fact, "at least" or "below", number, and the line it stands in.
function conditions(text) {
  const out = []; let scene, choice;
  text.split('\n').forEach((l, line) => {
    const m = l.match(/^\*\*(\d+\.\d+[a-z]?) /); if (m) { scene = m[1]; choice = -1; }
    if (scene && /^- \*\*/.test(l)) { choice++; for (const c of l.replace(/^- \*\*.+?\*\*/, x => ' '.repeat(x.length)).matchAll(/\*([^*]+)\* (at least|below) (\d+)/g)) out.push({key: [scene, choice, c[1], c[2]].join('|'), op: c[2], n: +c[3], line, at: c.index, was: c[0]}); }
  });
  return out;
}

const like = opt('like'), share = (a, op, n) => a.filter(v => op === 'below' ? v < n : v >= n).length / a.length;
if (like) {
  let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const old = run(like), wanted = new Map(conditions(fs.readFileSync(like, 'utf8').replace(/\r\n/g, '\n')).filter(c => c.n > 1 && old.values.has(c.key)).map(c => [c.key, share(old.values.get(c.key), c.op, c.n)]));
  const now = run(file), lines = text.split('\n');
  for (const c of conditions(text).filter(c => wanted.has(c.key)).reverse()) {
    const a = now.values.get(c.key), p = wanted.get(c.key); if (!a) continue;
    let best = c.n; for (let n = 1; n <= 99; n++) if (Math.abs(share(a, c.op, n) - p) < Math.abs(share(a, c.op, best) - p) - 1e-9) best = n;
    console.log(`${c.key.replace(/\|(\d+)\|/, (_, i) => ` choice ${+i + 1}: `).replace('|', ' ')} ${c.n} (${pc(share(a, c.op, c.n)).trim()}) → ${best} (${pc(share(a, c.op, best)).trim()}), was ${pc(p).trim()}`);
    lines[c.line] = lines[c.line].slice(0, c.at) + c.was.replace(/\d+$/, best) + lines[c.line].slice(c.at + c.was.length);
  }
  if (args.includes('--write')) { const crlf = fs.readFileSync(file, 'utf8').includes('\r\n'); text = lines.join('\n'); fs.writeFileSync(file, crlf ? text.replace(/\n/g, '\r\n') : text); }
  if (!args.includes('--write')) process.exit();
}
const {p, seen, ends, facts, asked, pages, mornings, most} = run(file);
console.log(`${p.title}: ${p.scenes.length} scenes. A trip shows ${pages.toFixed(1)} pages (at most ${most}) on ${mornings.toFixed(1)} mornings`);
for (const [s, n] of [...ends].sort((a, b) => b[1] - a[1])) console.log(`  ${pc(n / plays)} ${s.number} ${s.title}`);
console.log('Before the end (low, middle, high of 80 %): ' + [...facts].map(([k, a]) => `${k} ${q(a, .1)}/${q(a, .5)}/${q(a, .9)}`).join(', '));
for (const [k, a] of asked) console.log(`  ${pc(a.filter(Boolean).length / a.length)} ${k}`);
const rare = p.scenes.filter(s => (seen.get(s) || 0) < plays / 100 && !p.campaign.party.some(m => m.death === s.id)); if (rare.length) console.log('Seen on fewer than 1 % of the trips: ' + rare.map(s => s.number).join(', '));
