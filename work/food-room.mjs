// How often a party goes hungry on a whole journey, counted with the real shapes of things in the wagon (wagon-room.mjs)
// and random choices in the scenes. Outside the game, so a rough guide: it knows no illness, thieves or hunting.
//   as-is   leaves everything where it is and buys flour only, like the lab's test player
//   tidy    a careful player: repacks before shopping, buys meat where flour does not fit, throws out water and ammunition
//   node work/food-room.mjs [part of a file name] [--start=ItemMedLarge:3,ItemToolbox:15] [--plays=200]
// --start tries other starting supplies. Prints plays with a hungry day, hungry days a play, and the worst play.
import fs from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {importStory} from '../story-import.mjs';
import {campaignCatalog} from '../native-campaign.mjs';
import * as R from '../public/scene-rules.mjs';
import {wagon, startOrder} from './wagon-room.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), cache = root + 'cache/extracted';
const JUNK = ['ItemWater', 'ItemAmmo', 'ItemBait', 'ItemTrap'];

export function journey(project, db, game, {tidy = false, plays = 200} = {}) {
  let seed = 7; const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const stack = id => db.Items[id]?.StackCount || 1, isFood = id => db.Items[id]?.Type === 'Food', cost = id => Math.round(db.Items[id].BaseCost * stack(id) / 100);
  const byId = new Map(project.scenes.map(s => [s.id, s])), days = Math.ceil(project.routes.reduce((n, r) => n + +r.miles, 0) / 18.4);
  let hungry = 0, total = 0, worst = 0;
  for (let n = 0; n < plays; n++) {
    const w = R.world(R.playStart(project, game)); let bag = wagon(db); const broken = [];
    const count = id => bag.placed.reduce((k, p) => k + (p.id === id ? p.count : 0), 0), food = () => bag.placed.reduce((k, p) => k + (isFood(p.id) ? p.count : 0), 0);
    const add = (id, k) => { // what found no room comes back
      for (const p of bag.placed) if (p.id === id && k > 0) { const t = Math.min(k, stack(id) - p.count); p.count += t; k -= t; }
      while (k > 0 && bag.put(id, Math.min(k, stack(id)))) k -= Math.min(k, stack(id));
      return Math.max(0, k);
    };
    const drop = (id, k) => { for (const p of bag.placed.filter(p => p.id === id).sort((a, b) => a.count - b.count)) { const t = Math.min(k, p.count); p.count -= t; k -= t; if (!p.count) bag.take(p); } };
    const repack = junk => { const old = bag.placed.filter(p => !(junk && JUNK.includes(p.id))).sort((a, b) => bag.size(b.id) - bag.size(a.id)), next = wagon(db, broken); if (old.every(p => next.put(p.id, p.count))) bag = next; };
    const agree = () => { for (const id of new Set([...Object.keys(w.items), ...bag.placed.map(p => p.id)])) if (id !== 'Money') { const d = (w.items[id] || 0) - count(id); if (d < 0) drop(id, -d); else if (d > 0) { let rest = add(id, d); if (rest && tidy) { repack(true); rest = add(id, rest); } } } keep(); };
    const keep = () => { w.items = {}; for (const p of bag.placed) if (p.id !== 'Money') w.items[p.id] = (w.items[p.id] || 0) + p.count; };
    for (const [id, k] of startOrder(project, w.items)) add(id, k);
    keep();
    const wears = 15 + Math.floor(rand() * 13); let s = project.scenes[0], at = project.campaign.start, road = project.routes.find(r => r.from === at), go = +road.miles, town = true, starved = 0;
    for (let d = 0; d < days; d++) {
      if (town) {
        const want = 4 * project.campaign.party.length * (days - d);
        if (tidy && food() < want) repack(food() < want / 2);
        for (const id of tidy ? ['Flour', 'Meat'] : ['Flour']) while (w.money >= cost(id) && food() < want && !add(id, stack(id))) w.money -= cost(id);
        if (tidy) while (count('ItemToolbox') < 3 && w.money >= 40 && !add('ItemToolbox', 1)) w.money -= 9;
        keep(); town = false;
      }
      let more = true;
      while (more && s?.options.length && (!s.stop || s.stop === at)) { const open = s.options.filter(o => R.allowed(o, w)), o = open[Math.floor(rand() * open.length)], r = R.roll(o, w, game, rand); s = byId.get(R.apply(o, r.failed, w, r)); more = s?.now; agree(); }
      let eat = 4 * (project.campaign.party.length - w.left.length);
      for (const p of bag.placed.filter(p => isFood(p.id)).sort((a, b) => a.count - b.count)) { const t = Math.min(eat, p.count); p.count -= t; eat -= t; if (!p.count) bag.take(p); }
      if (eat > 0) starved++;
      // Wear breaks a place. A tool mends it; without one it stays broken, and what lay there needs another place.
      if (rand() < wears / days) {
        if (count('ItemToolbox')) drop('ItemToolbox', 1);
        else {
          let p; do p = [Math.floor(rand() * 7), Math.floor(rand() * 6)]; while (p[0] > 1 && p[0] < 5 && p[1] > 1 && p[1] < 4 || broken.some(b => b.join() === p.join()));
          broken.push(p); const old = bag.placed, next = wagon(db, broken), out = [];
          for (const x of old) if (!next.keep(x)) out.push(x);
          bag = next; for (const x of out) if (add(x.id, x.count) && tidy) { repack(true); add(x.id, x.count); }
        }
      }
      keep();
      if (s?.stop !== at) { go -= 18.4; if (go <= 0) { at = road.to; const next = project.routes.filter(r => r.from === at); if (!next.length) break; road = next[Math.floor(rand() * next.length)]; go += +road.miles; town = true; } }
    }
    if (starved) hungry++; total += starved; worst = Math.max(worst, starved);
  }
  return {hungry: Math.round(hungry / plays * 100), days: total / plays, worst, length: days};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = JSON.parse(fs.readFileSync(cache + '/TheOregonTrail/Content/DB/GameDB.json', 'utf8')), game = campaignCatalog(cache).play;
  const opt = k => process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1], part = process.argv.slice(2).find(a => !a.startsWith('--')) || '';
  for (const f of fs.readdirSync(root + 'docs/stories').filter(f => f !== 'README.md' && f.endsWith('.md') && f.includes(part))) {
    const {project} = importStory(fs.readFileSync(root + 'docs/stories/' + f, 'utf8'), {cache, file: f});
    if (!project?.scenes?.length) continue;
    for (const x of (opt('start') || '').split(',').filter(Boolean)) { const [item, k] = x.split(':'), have = project.campaign.supplies.find(i => i.item === item); if (have) have.count = +k; else project.campaign.supplies.push({item, count: +k}); }
    project.campaign.supplies = project.campaign.supplies.filter(i => i.count > 0);
    const [a, t] = [false, true].map(tidy => journey(project, db, game, {tidy, plays: +opt('plays') || 200}));
    const show = r => `${String(r.hungry).padStart(3)}% of plays, ${r.days.toFixed(1)} days, worst ${r.worst}`;
    console.log(f.slice(0, -3).padEnd(21), `${a.length} days | as-is ${show(a)} | tidy ${show(t)}`);
  }
}
