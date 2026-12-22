// How much fits in the wagon at the start of a story: the sail wagon's 7 x 6 places with the mast in the middle,
// filled the way the first shop does it (seen in the lab, docs/FINDINGS.md): one stack after the other, each at the
// first free place, row by row from the top left, and turned only if it fits nowhere as it is. A player can
// rearrange by hand and fit more.
//   node work/wagon-room.mjs [part of a file name]      free places and sacks of flour for the scripts in docs/stories
import fs from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {importStory} from '../story-import.mjs';
import {campaignCatalog} from '../native-campaign.mjs';
import * as R from '../public/scene-rules.mjs';

const WIDE = 7, HIGH = 6, MAST = [[2, 2], [3, 2], [4, 2], [2, 3], [3, 3], [4, 3]];
const root = fileURLToPath(new URL('..', import.meta.url)), cache = root + 'cache/extracted';

const turned = shape => { const h = Math.max(...shape.map(p => p[1])); return shape.map(([x, y]) => [h - y, x]); };
export function wagon(db, broken = []) {
  const taken = new Set([...MAST, ...broken].map(p => p.join())), placed = [];
  const cells = id => (db.ItemShapes[db.Items[id]?.Shape]?.Shape || '*').split('|').flatMap((row, y) => [...row].flatMap((c, x) => c === '*' ? [[x, y]] : []));
  return {
    placed,
    size: id => cells(id).length,
    // Takes over a stack from another wagon at the same place, if that is whole here.
    keep(stack) { if (stack.at.some(p => taken.has(p.join()))) return false; for (const p of stack.at) taken.add(p.join()); placed.push(stack); return true; },
    take(stack) { for (const p of stack.at) taken.delete(p.join()); placed.splice(placed.indexOf(stack), 1); },
    free: () => WIDE * HIGH - taken.size,
    // Puts one stack in and says where, or null without room.
    put(id, count = 1) {
      let shape = cells(id);
      for (let turn = 0; turn < 4; turn++, shape = turned(shape)) for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) {
        const at = shape.map(([dx, dy]) => [x + dx, y + dy]);
        if (at.some(([a, b]) => a >= WIDE || b >= HIGH || taken.has(a + ',' + b))) continue;
        for (const p of at) taken.add(p.join());
        placed.push({id, count, x, y, at});
        return {x, y};
      }
      return null;
    },
  };
}
// The game's order: the story's own things by their id, then the money, then what the classes bring.
export function startOrder(project, items) {
  const own = new Set((project.campaign.supplies || []).map(i => i.item)), rank = id => own.has(id) ? 0 : id === 'Money' ? 1 : 2;
  return Object.entries({...items, Money: 1}).sort((a, b) => rank(a[0]) - rank(b[0]) || (rank(a[0]) ? 0 : a[0] < b[0] ? -1 : 1));
}
// The wagon with a story's starting supplies, and how many sacks of flour the first shop can add.
export function startRoom(project, db, game) {
  const w = wagon(db), start = R.world(R.playStart(project, game)), left = [];
  for (const [id, n] of startOrder(project, start.items)) for (let rest = n; rest > 0; rest -= db.Items[id]?.StackCount || 1) {
    if (!w.put(id, Math.min(rest, db.Items[id]?.StackCount || 1))) left.push(id);
  }
  const free = w.free();
  let sacks = 0; while (w.put('Flour', 175)) sacks++;
  const food = Object.entries(start.items).reduce((n, [id, c]) => n + (db.Items[id]?.Type === 'Food' ? c : 0), 0);
  return {wagon: w, left, free, sacks, food, eats: 4 * project.campaign.party.length, money: start.money};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = JSON.parse(fs.readFileSync(cache + '/TheOregonTrail/Content/DB/GameDB.json', 'utf8')), game = campaignCatalog(cache).play;
  for (const f of fs.readdirSync(root + 'docs/stories').filter(f => f !== 'README.md' && f.endsWith('.md') && f.includes(process.argv[2] || ''))) {
    const {project} = importStory(fs.readFileSync(root + 'docs/stories/' + f, 'utf8'), {cache, file: f});
    if (!project?.scenes?.length) continue;
    const r = startRoom(project, db, game);
    console.log(f.slice(0, -3).padEnd(22), `free ${String(r.free).padStart(2)} of 36, flour sacks +${r.sacks}, food ${r.food} lb = ${Math.floor(r.food / r.eats)} days, $${r.money}` + (r.left.length ? ', NO ROOM for ' + r.left.join(' ') : ''));
    if (process.argv[3]) console.log('  ' + r.wagon.placed.map(p => p.id.replace(/^Item/, '') + '=' + p.count + '@' + p.x + ',' + p.y).join(' '));
  }
}
