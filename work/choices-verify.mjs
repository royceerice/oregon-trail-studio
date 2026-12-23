// Checks a lab run of work/choices-lab.mjs: replays the pages and choices the probe recorded through
// the model (choice-model.mjs) and compares every step with the saves the real game made around it.
//   node work/choices-verify.mjs <dir>/win.json <lab>/campaign-report.txt.saves
// Works for a campaign's own project file too (work/modern-demo.json).
import fs from 'node:fs';
import {slots,unpack} from '../family-state.mjs';
import {STATS, outcomes, choiceText, needText, partyOf} from '../public/scene-rules.mjs';
import {factVariable, AWAY} from '../scene-effects.mjs';
import {decodePage} from './choice-model.mjs';
import {SLOTS, WHEEL, GAMES} from '../public/table-games.mjs';
const [spec, file] = process.argv.slice(2), parsed = JSON.parse(fs.readFileSync(spec, 'utf8')), project = parsed.project ?? parsed;
let bad = 0;
const need = (ok, msg) => { console.log((ok ? 'ok  ' : 'BAD ') + msg); if (!ok) bad++; };
const item = (run, name) => run.Inventory.filter(i => i.Item === name).reduce((n, i) => n + i.Count, 0);
// What a party can eat, and how many pounds it has eaten so far.
const FOOD = ['Flour', 'Meat', 'ItemFoodstuffs', 'ItemHardtack', 'ItemCorn', 'ItemFish'], eaten = run => run.FoodConsumedThisRun || 0;
// The game also saves when an achievement is reached, on whatever page that is. It then writes the last save
// again with the achievement in it: not a save of the journey. Things without a place on the wagon (a place below 0)
// may get another number for that, -999.
const journey = ({AchievementsCompletedThisRun, RouteChallenges, ...run}) => JSON.stringify(run, (k, v) => k === 'Position' && v?.[0] < 0 ? 'none' : v);
const time = run => run.DateTime[1], wagon = run => run.WagonDamage.reduce((a, b) => a + b, 0);
const vars = run => run.Quests?.[parsed.quest ?? "ZZStudioStory"]?.Variables || {};
const stat = (c, k) => c.Stats?.[k]?.[0];
const away = run => run.Characters.filter(c => c.AbandonState && c.AbandonState !== 'NotPresent').map(c => c.Name + ' ' + c.AbandonState);
// Who the story's own list says is away, last one first, and who the game's save says is away, as places in
// the party. In the list a traveler is 1, 2, 4 or 8 (travelerNumber in scene-effects.mjs).
const list = run => AWAY.map(a => vars(run)[factVariable(project.id, a)] || 0).filter(Boolean).map(n => Math.log2(n) + 1);
const gone = run => run.Characters.map((c, i) => c.AbandonState && c.AbandonState !== 'NotPresent' ? i + 1 : 0).filter(Boolean);
// How a traveler is in the game's save, asked the way a choice asks: alive, dead or here (alive and not away).
const person = (run, n) => { const c = run.Characters[n.person - 1], dead = !stat(c, 'Health') || !!c.DeathStatChange; return n.state === 'dead' ? dead : !dead && (n.state === 'alive' || !c.AbandonState); };
const names = (run, l) => l.map(i => run.Characters[i - 1].Name).join(', ') || 'nobody';
const steps = []; let last = null;
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  if (line.startsWith('save ')) { const j = JSON.parse(line.slice(5)); const run = Object.values(j.TrailRun || {})[0]; if (run && last && journey(run) === journey(last)) { console.log('note an achievement was saved, not the journey'); continue; } last = run ?? last; if (steps.length) steps.at(-1).saves.push(last); continue; }
  const p = line.match(/^page (\d+) day (\d+) money (\d+) party (\d+) wagon (\S+) options (\d+)/), k = line.match(/^pick (\d+) (\d+)/), bought = line.match(/^shop (\d+)/);
  const g = line.match(/^game (\d+) money (-?\d+) (.*)/), said = line.match(/^gametext (\d+) (.*)/);
  if (g) { const v = g[3].split(' '); (steps.at(-1).game ||= []).push({...decodePage(+g[1]), money: +g[2], ...Object.fromEntries(v.flatMap((x, i) => i % 2 ? [] : [[x, +v[i + 1]]]))}); }
  if (said) steps.at(-1).game.at(-1).text = said[2];
  const h = line.match(/^hunt (\d+) (begins|ends) (.*?) bag (.*)/); // the bag as Name=count@place
  if (h) { const bag = {}; for (const [, k, n] of h[4].matchAll(/(\w+)=(\d+)@/g)) { const kind = /ammo|ammunition|bullet/i.test(k) ? 'ammo' : /pelt/i.test(k) ? 'pelts' : /^meat/i.test(k) ? 'meat' : ''; if (kind) bag[kind] = (bag[kind] || 0) + +n; } const v = h[3].split(' '); (steps.at(-1).hunt ||= {...decodePage(+h[1])})[h[2]] = {...Object.fromEntries(v.flatMap((x, i) => i % 2 ? [] : [[x, +v[i + 1]]])), bag}; }
  const m = line.match(/^made (\d+) (begins|ends) (\w+)(?: seconds (\d+))?/);
  if (m) Object.assign(steps.at(-1).made ||= {...decodePage(+m[1])}, {how: m[3], [m[2]]: +m[4] || 1});
  if (bought && steps.length) steps.at(-1).bought = (steps.at(-1).bought || 0) + +bought[1]; // the probe shopped after this scene
  if (p && +p[1] < 10000) steps.push({scene: +p[1], day: +p[2], money: +p[3], party: +p[4], before: last, saves: []});
  else if (p) Object.assign(steps.at(-1), {result: decodePage(+p[1]), moneyAfter: +p[3], partyAfter: +p[4]});
  else if (k && +k[1] < 10000) steps.at(-1).pick = +k[2];
}
// Somebody can have left or come back earlier on the same morning. The save from before does not know that yet.
const personNow = (run, n, since = []) => {
  const move = since.filter(e => (e.kind === 'leave' || e.kind === 'return') && e.person === n.person).at(-1);
  return n.state === 'here' && move ? move.kind === 'return' && person(run, {...n, state: 'alive'}) : person(run, n);
};
// Whether a choice failed when the game showed no text after it: the way without a text, or the one that leads
// to the page that came next.
const silent = (o, next) => {
  const ways = o?.chance ? outcomes(o) : [], mute = ways.filter(x => !x.result);
  if (mute.length < 2) return ways.indexOf(mute[0]) === 1;
  return ways[0].to !== ways[1].to && !!next && project.scenes[next.scene - 1].id === ways[1].to;
};
// Scenes that come right away share one morning and one save: the last of them is compared with the save, for all.
let carry = null;
for (const [i, s] of steps.entries()) {
  const scene = project.scenes[s.scene - 1], o = scene.options[s.pick], failed = s.result ? !!s.result.failed : silent(o, steps[i + 1]);
  console.log(`\n${scene.title} (day ${s.day}): ${o ? o.label : 'Continue'}${o?.chance ? failed ? ' - fails' : ' - works' : ''}   [${o ? choiceText(o, project.facts, partyOf(project)) : ''}]`);
  if (!o) { need(!scene.options.length && !s.result, 'the last page has only Continue'); continue; }
  if (o.chance?.kind === 'if' && o.chance.need.kind === 'party' && s.before) { const n = s.before.Characters.filter(c => !c.AbandonState).length; need(failed === !(o.chance.need.op === 'below' ? n < o.chance.need.value : n >= o.chance.need.value), 'party of ' + n + ' counted right'); }
  if (o.chance?.kind === 'if' && o.chance.need.kind === 'person' && s.before) need(failed === !personNow(s.before, o.chance.need, carry?.effects), needText(o.chance.need, project.facts, [], partyOf(project)) + ': ' + (failed ? 'no' : 'yes'));
  for (const n of (o.needs || []).filter(n => n.kind === 'person')) if (s.before) need(personNow(s.before, n, carry?.effects), 'the choice was open, ' + needText(n, project.facts, [], partyOf(project)));
  const goesOn = !!steps[i + 1] && !!project.scenes[steps[i + 1].scene - 1].now, chained = carry;
  if (goesOn) need(!s.saves.length && steps[i + 1].day === s.day, 'the next scene comes on the same morning, without a save in between');
  const out = outcomes(o)[+failed], after = s.saves.at(-1), first = s.saves[0], before = chained ? chained.before : s.before;
  need(!!out.result === !!s.result && (!s.result || s.result.choice === s.pick), out.result ? 'the text after the choice was shown' : 'no text after this choice');
  if (!before || !after && !goesOn) { console.log('note no save on both sides'); carry = null; continue; }
  // A minigame, page by page: what each round took and paid, what the page said, and how it ended.
  let left = chained ? chained.money : item(before, 'Money'), used = 0;
  const hunts = o.chance?.game === 'hunt', made = o.chance?.kind === 'game' && !!GAMES[o.chance.game].made;
  need(!!s.made?.ends === made, s.made?.ends ? `the game made in Unreal was played, ${s.made.ends} seconds` : 'no game made in Unreal here');
  if (s.made?.ends) need(s.made.scene === s.scene && s.made.choice === s.pick && failed === (s.made.how === 'lost'), `it was ${s.made.how}, so the choice ${failed ? 'fails' : 'works'}`);
  need(!!s.game === (o.chance?.kind === 'game' && !hunts && !made), s.game ? 'the minigame was played, ' + s.game.length + ' pages' : 'no table game here');
  need(!!s.hunt?.ends === hunts, s.hunt?.ends ? 'the hunt was played, ' + s.hunt.ends.seconds + ' seconds, ' + s.hunt.ends.shots + ' shots of the probe' : 'no hunt here');
  if (s.hunt?.ends) {
    // The bag is read on the page after the hunt, so it has what the story gives there too.
    const {begins: a, ends: b} = s.hunt, kept = o.chance.keep, gift = {ammo: 'ItemAmmo', meat: 'Meat', pelts: 'ItemPeltLarge'};
    const more = k => (b.bag[k] || 0) - (a.bag[k] || 0) - out.effects.filter(e => e.kind === 'item' && e.item === gift[k]).reduce((n, e) => n + e.value, 0);
    used = -more('ammo');
    need(s.hunt.scene === s.scene && s.hunt.choice === s.pick, 'it was this choice\'s hunt');
    need(failed === !b.meat, `the hunt gave ${b.meat} pounds and ${b.pelts} pelts, so the choice ${failed ? 'fails' : 'works'}`);
    need(more('meat') === (kept ? b.carried : 0) && more('pelts') === (kept && b.meat ? b.pelts : 0), `the bag has ${more('meat')} pounds of meat and ${more('pelts')} pelts more${kept ? '' : ' (they do not keep any)'}`);
    need(used >= 0 && used <= a.bag.ammo && (b.shots > 0 || !used), `the hunt used ${used} of ${a.bag.ammo} ammunition`);
  }
  if (s.game) {
    const c = o.chance, wrong = [], tally = {};
    s.game.forEach((g, i) => {
      const was = s.game[i - 1], fail = m => wrong.push('page ' + g.game + ': ' + m);
      if (g.game !== i + 1 || g.choice !== s.pick || g.scene !== s.scene) fail('is not the next page');
      if (!c.stake) { if (c.game === 'slots' && i && g.Pulls !== i) fail('pull ' + g.Pulls); return; }
      if (c.game !== 'slots') {
        // Cards: a hand takes a stake when it is dealt, and pays when it is over. The wheel: every page is a spin.
        const paid = i ? g.In - was.In : g.In, got = i ? g.Out - was.Out : g.Out, bet = WHEEL.bets.find(b => b.number === g.Bet), on = WHEEL.bets.find(b => g.Stop <= b.upTo);
        const right = !i ? !paid && !got : c.game === 'wheel' ? paid === c.stake && got === (bet && bet === on ? bet.times * c.stake : 0) : [0, c.stake].includes(paid) && [0, c.stake, 2 * c.stake].includes(got);
        const what = c.game === 'wheel' ? got ? 'a win on ' + g.Bet : 'nothing' : got === 2 * c.stake ? 'a hand won' : got ? 'money back' : g.You > 21 ? 'too many' : g.Dealer > 16 ? 'a hand lost' : 'a card or a deal';
        if (i) tally[what] = (tally[what] || 0) + 1;
        if (c.game === 'blackjack' && got === 2 * c.stake && !(g.You <= 21 && (g.Dealer > 21 || g.You > g.Dealer))) fail('pays with ' + g.You + ' against ' + g.Dealer);
        if (c.game === 'blackjack' && g.You > 21 && got) fail('pays for ' + g.You);
        if (!right) fail('in +' + paid + ', out +' + got + ', bet ' + g.Bet + ', wheel ' + g.Stop + ', cards ' + g.You + ' against ' + g.Dealer);
        if (g.money !== left + g.Out - g.In) fail('$' + g.money + ', expected $' + (left + g.Out - g.In));
        return;
      }
      const row = i && SLOTS.pays.find(p => g.Roll <= p.upTo), pays = row ? row.times * c.stake : 0;
      if (i) { tally[row ? row.name : 'nothing'] = (tally[row ? row.name : 'nothing'] || 0) + 1; if (g.In !== was.In + c.stake || g.Out !== was.Out + pays) fail(`dice ${g.Roll}: in ${was.In} -> ${g.In}, out ${was.Out} -> ${g.Out}`); }
      if (g.money !== left + g.Out - g.In) fail(`$${g.money}, expected $${left + g.Out - g.In}`);
      // The probe's text is the money and the buttons: the sentence of an event page is in neither of its text widgets.
      if (g.text && !g.text.includes('$' + g.money.toLocaleString('en-US'))) fail('shows ' + g.text.slice(0, 80) + ', not $' + g.money);
      if (i && g.text?.includes('Paid in') && (!g.text.includes(`Paid in so far: $${g.In}. Paid out: $${g.Out}.`) || !g.text.includes(row ? `${row.name}! The machine pays $${pays}.` : 'Nothing.'))) fail('says ' + g.text.slice(0, 200));
    });
    const end = s.game.at(-1), won = c.stake ? end.Out > end.In : (c.game !== 'slots' || end.Pulls === end.Good) && end.Luck <= c.percent;
    need(!wrong.length, wrong.slice(0, 5).join('; ') || (c.stake ? `every round took $${c.stake} and paid what the dice say: ${Object.entries(tally).map(([k, n]) => n + ' x ' + k.toLowerCase()).join(', ')}; in $${end.In}, out $${end.Out}` : `${c.game === 'slots' ? end.Pulls + ' free pulls' : 'one free spin'}, dice ${end.Luck} of 100`));
    need(failed === !won, 'the game ended as ' + (won ? 'won' : 'lost') + ', and so did the choice');
    if (c.stake) left += end.Out - end.In;
  }
  const money = out.effects.filter(e => e.kind === 'money').reduce((n, e) => Math.max(0, n + e.value), left) - (s.bought || 0);
  const effects = [...(chained?.effects || []), ...out.effects], gone0 = (chained?.used || 0) + used;
  if (goesOn) {
    need(steps[i + 1].money === money, `$${steps[i + 1].money} on the next page (expected $${money})`);
    carry = {before, money, effects, used: gone0}; continue;
  }
  carry = null;
  need(item(after, 'Money') === money, `money ${item(before, 'Money')} -> ${item(after, 'Money')} (expected ${money})`);
  for (const e of effects) {
    const same = effects.filter(x => x.kind === e.kind && (e.kind === 'item' ? x.item === e.item : e.kind === 'fact' ? x.fact === e.fact : e.kind === 'wagon'));
    if (same.length > 1 && same.at(-1) !== e) continue; // one line for several of a kind
    if (e.kind === 'item') { // Things are compared with the first save after the pages, before a shop or a repacked wagon. Food may be less by what the party has eaten since.
      const a = item(before, e.item), b = item(first, e.item), w = same.reduce((n, x) => Math.max(0, n + x.value), a - (e.item === 'ItemAmmo' ? gone0 : 0)), ate = FOOD.includes(e.item) ? eaten(first) - eaten(before) : 0;
      need(b <= w && b >= Math.max(0, w - ate), `${e.item} ${a} -> ${b} (expected ${w}${ate ? ', less the ' + ate + ' pounds eaten since' : ''})`);
    }
    if (e.kind === 'fact') { const v = factVariable(project.id, e.fact), a = vars(before)[v] || 0, b = vars(after)[v], w = same.reduce((n, x) => (x.op === 'add' ? n : 0) + x.value, a); need(b === w, `remembers ${project.facts.find(f => f.id === e.fact).name}: ${a} -> ${b} (expected ${w})`); }
    if (e.kind === 'wagon') { const a = wagon(before), b = wagon(first); if (same.every(x => Math.sign(x.value) === Math.sign(e.value))) need(e.value < 0 ? b > a : b <= a, `wagon damage ${a} -> ${b} (${e.value})`); }
    if (e.kind === 'time') console.log(`note clock ${time(before) / 3600} h -> ${time(after) / 3600} h; the scene adds ${e.value} h`);
  }
  const moves = effects.filter(e => e.kind === 'leave' || e.kind === 'return');
  if (moves.length) {
    // Replayed on the list from before; a random traveler (0) can be anyone who left in the save.
    let want = list(before); const now = list(after);
    for (const e of moves) {
      if (e.kind === 'return') want = e.person ? want.filter(i => i !== e.person) : want.slice(1);
      else if (!e.person) { if (want.length < before.Characters.filter(c => c.AbandonState !== 'NotPresent').length - 1) want = [0, ...want]; }
      else if (!want.includes(e.person)) want = [e.person, ...want];
    }
    need(now.length === want.length && want.every((i, n) => !i || i === now[n]), `away: ${names(before, list(before))} -> ${names(after, now)} (expected ${want.map(i => i ? after.Characters[i - 1].Name : 'anyone').join(', ') || 'nobody'})`);
    need([...now].sort().join() === gone(after).join(), 'the game has the same people away: ' + (away(after).join(', ') || 'nobody'));
  }
  const moved = after.Characters.flatMap((c, n) => Object.keys(STATS).filter(k => stat(c, k) !== stat(before.Characters[n], k)).map(k => `${n + 1}.${k} ${stat(before.Characters[n], k)}->${stat(c, k)}`));
  console.log('note stats changed: ' + (moved.join(', ') || 'none') + (out.morale ? ` (choice: morale ${out.morale})` : ''));
}
if(parsed.quest==='ZZStudioFamily'){
  need(steps.length===project.scenes.length,'complete family demo');
  for(const s of steps){
    const saved=s.saves.at(-1);
    need(!!s.before && !!saved,'before and after saves for scene '+s.scene);
    if(saved)need(slots.every(k=>unpack(vars(saved)[k])),'all six pair records after scene '+s.scene);
  }
  const final=last && vars(last);
  need(final && slots.every(k=>unpack(final[k])) && final[factVariable(project.id,'kept')]===1 && final[factVariable(project.id,'nerve')]===2,'family and both facts in final save');
}
need(steps.length > 0, steps.length + ' scenes played');
process.exitCode = bad ? 1 : 0;
