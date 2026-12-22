// What a journey's choices should do, worked out from the project alone (public/scene-rules.mjs), to
// check the compiled event (scene-effects-test.mjs) and the real game's save (choices-verify.mjs).
// page: a StudioCampaignScene number of a result page tells which choice was taken and how it went.
import {outcomes, gates} from '../public/scene-rules.mjs';

export const world = ({money = 400, party = 4, items = {}, stat = 3} = {}) => ({money, items: {...items}, facts: {}, wagon: 0, hours: 0, left: [], picked: {},
  chars: Array.from({length: party}, () => new Proxy({}, {get: (t, k) => t[k] ?? stat}))});
export const decodePage = n => n < 10000 ? {scene: n} : {scene: n % 5000, choice: Math.floor(n / 10000) - 1, failed: n % 10000 >= 5000};

export function test(n, w) {
  const v = n.kind === 'money' ? w.money : n.kind === 'item' ? w.items[n.item] || 0 : n.kind === 'stat' ? w.chars[0][n.stat] : n.kind === 'party' ? w.chars.length - w.left.length : w.facts[n.fact] || 0;
  return n.op === 'atLeast' ? v >= n.value : n.op === 'below' ? v < n.value : v === n.value;
}
export const open = (o, w) => gates(o).every(n => test(n, w));
// Applies one outcome. who/gone: the travelers the game picked at random (only the test knows them).
export function apply(o, failed, w, {who = 0, gone = null} = {}) {
  const out = outcomes(o)[failed ? 1 : 0], clamp = v => Math.max(0, Math.min(6, v));
  const stat = (i, k, v) => { w.chars[i][k] = clamp(w.chars[i][k] + v); };
  if (out.morale) stat(0, 'Morale', out.morale);
  for (const e of out.effects) {
    if (e.kind === 'money') w.money = Math.max(0, w.money + e.value);
    if (e.kind === 'item') w.items[e.item] = Math.max(0, (w.items[e.item] || 0) + e.value);
    if (e.kind === 'fact') w.facts[e.fact] = (e.op === 'add' ? w.facts[e.fact] || 0 : 0) + e.value;
    if (e.kind === 'wagon') w.wagon = Math.max(0, w.wagon - e.value);
    if (e.kind === 'time') w.hours += e.value;
    if (e.kind === 'stat') for (const i of e.who === 'party' ? w.chars.map((_, i) => i).filter(i => !w.left.includes(i)) : [e.who === 'random' ? who : 0]) stat(i, e.stat, e.value);
    if (e.kind === 'leave' && w.chars.length - w.left.length > 1) w.left.push(gone);
    if (e.kind === 'return') w.left.pop(); // the last one to leave comes back first
  }
  return out.to;
}
