// Checks a lab run of work/choices-lab.mjs: replays the pages and choices the probe recorded through
// the model (choice-model.mjs) and compares every step with the saves the real game made around it.
//   node work/choices-verify.mjs <dir>/win.json <lab>/campaign-report.txt.saves
// Works for a campaign's own project file too (work/modern-demo.json).
import fs from 'node:fs';
import {slots,unpack} from '../family-state.mjs';
import {STATS, outcomes, choiceText, needText, partyOf} from '../public/scene-rules.mjs';
import {factVariable, AWAY} from '../scene-effects.mjs';
import {decodePage} from './choice-model.mjs';
import {SLOTS} from '../public/table-games.mjs';
const [spec, file] = process.argv.slice(2), parsed = JSON.parse(fs.readFileSync(spec, 'utf8')), project = parsed.project ?? parsed;
let bad = 0;
const need = (ok, msg) => { console.log((ok ? 'ok  ' : 'BAD ') + msg); if (!ok) bad++; };
const item = (run, name) => run.Inventory.filter(i => i.Item === name).reduce((n, i) => n + i.Count, 0);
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
  if (line.startsWith('save ')) { const j = JSON.parse(line.slice(5)); last = Object.values(j.TrailRun || {})[0] ?? last; if (steps.length) steps.at(-1).saves.push(last); continue; }
  const p = line.match(/^page (\d+) day (\d+) money (\d+) party (\d+) wagon (\S+) options (\d+)/), k = line.match(/^pick (\d+) (\d+)/), bought = line.match(/^shop (\d+)/);
  const g = line.match(/^game (\d+) money (-?\d+) (.*)/), said = line.match(/^gametext (\d+) (.*)/);
  if (g) { const v = g[3].split(' '); (steps.at(-1).game ||= []).push({...decodePage(+g[1]), money: +g[2], ...Object.fromEntries(v.flatMap((x, i) => i % 2 ? [] : [[x, +v[i + 1]]]))}); }
  if (said) steps.at(-1).game.at(-1).text = said[2];
  if (bought && steps.length) steps.at(-1).bought = (steps.at(-1).bought || 0) + +bought[1]; // the probe shopped after this scene
  if (p && +p[1] < 10000) steps.push({scene: +p[1], day: +p[2], money: +p[3], party: +p[4], before: last, saves: []});
  else if (p) Object.assign(steps.at(-1), {result: decodePage(+p[1]), moneyAfter: +p[3], partyAfter: +p[4]});
  else if (k && +k[1] < 10000) steps.at(-1).pick = +k[2];
}
for (const [i, s] of steps.entries()) {
  const scene = project.scenes[s.scene - 1], o = scene.options[s.pick], failed = !!s.result?.failed;
  console.log(`\n${scene.title} (day ${s.day}): ${o ? o.label : 'Continue'}${o?.chance ? failed ? ' - fails' : ' - works' : ''}   [${o ? choiceText(o, project.facts, partyOf(project)) : ''}]`);
  if (!o) { need(!scene.options.length && !s.result, 'the last page has only Continue'); continue; }
  if (o.chance?.kind === 'if' && o.chance.need.kind === 'party' && s.before) { const n = s.before.Characters.filter(c => !c.AbandonState).length; need(failed === !(o.chance.need.op === 'below' ? n < o.chance.need.value : n >= o.chance.need.value), 'party of ' + n + ' counted right'); }
  if (o.chance?.kind === 'if' && o.chance.need.kind === 'person' && s.before) need(failed === !person(s.before, o.chance.need), needText(o.chance.need, project.facts, [], partyOf(project)) + ': ' + (failed ? 'no' : 'yes'));
  for (const n of (o.needs || []).filter(n => n.kind === 'person')) if (s.before) need(person(s.before, n), 'the choice was open, ' + needText(n, project.facts, [], partyOf(project)));
  const out = outcomes(o)[+failed], after = s.saves.at(-1), before = s.before;
  need(!!out.result === !!s.result && (!s.result || s.result.choice === s.pick), out.result ? 'the text after the choice was shown' : 'no text after this choice');
  if (!before || !after) { console.log('note no save on both sides'); continue; }
  // A minigame, page by page: what each round took and paid, what the page said, and how it ended.
  let left = item(before, 'Money');
  need(!!s.game === (o.chance?.kind === 'game'), s.game ? 'the minigame was played, ' + s.game.length + ' pages' : 'no minigame here');
  if (s.game) {
    const c = o.chance, wrong = [], tally = {};
    s.game.forEach((g, i) => {
      const was = s.game[i - 1], fail = m => wrong.push('page ' + g.game + ': ' + m);
      if (g.game !== i + 1 || g.choice !== s.pick || g.scene !== s.scene) fail('is not the next page');
      if (!c.stake) { if (i && g.Pulls !== i) fail('pull ' + g.Pulls); return; }
      const row = i && SLOTS.pays.find(p => g.Roll <= p.upTo), pays = row ? row.times * c.stake : 0;
      if (i) { tally[row ? row.name : 'nothing'] = (tally[row ? row.name : 'nothing'] || 0) + 1; if (g.In !== was.In + c.stake || g.Out !== was.Out + pays) fail(`dice ${g.Roll}: in ${was.In} -> ${g.In}, out ${was.Out} -> ${g.Out}`); }
      if (g.money !== left + g.Out - g.In) fail(`$${g.money}, expected $${left + g.Out - g.In}`);
      // The probe's text is the money and the buttons: the sentence of an event page is in neither of its text widgets.
      if (g.text && !g.text.includes('$' + g.money.toLocaleString('en-US'))) fail('shows ' + g.text.slice(0, 80) + ', not $' + g.money);
      if (i && g.text?.includes('Paid in') && (!g.text.includes(`Paid in so far: $${g.In}. Paid out: $${g.Out}.`) || !g.text.includes(row ? `${row.name}! The machine pays $${pays}.` : 'Nothing.'))) fail('says ' + g.text.slice(0, 200));
    });
    const end = s.game.at(-1), won = c.stake ? end.Out > end.In : end.Pulls === end.Good && end.Luck <= c.percent;
    need(!wrong.length, wrong.slice(0, 5).join('; ') || (c.stake ? `every round took $${c.stake} and paid what the dice say: ${Object.entries(tally).map(([k, n]) => n + ' x ' + k.toLowerCase()).join(', ')}; in $${end.In}, out $${end.Out}` : `${end.Pulls} free pulls, dice ${end.Luck} of 100`));
    need(failed === !won, 'the game ended as ' + (won ? 'won' : 'lost') + ', and so did the choice');
    if (c.stake) left += end.Out - end.In;
  }
  const money = out.effects.filter(e => e.kind === 'money').reduce((n, e) => Math.max(0, n + e.value), left) - (s.bought || 0);
  need(item(after, 'Money') === money, `money ${item(before, 'Money')} -> ${item(after, 'Money')} (expected ${money})`);
  for (const e of out.effects) {
    if (e.kind === 'item') { const a = item(before, e.item), b = item(after, e.item), w = Math.max(0, a + e.value); need(b === w, `${e.item} ${a} -> ${b} (expected ${w})`); }
    if (e.kind === 'fact') { const v = factVariable(project.id, e.fact), a = vars(before)[v] || 0, b = vars(after)[v], w = (e.op === 'add' ? a : 0) + e.value; need(b === w, `remembers ${project.facts.find(f => f.id === e.fact).name}: ${a} -> ${b} (expected ${w})`); }
    if (e.kind === 'wagon') { const a = wagon(before), b = wagon(after); need(e.value < 0 ? b > a : b <= a, `wagon damage ${a} -> ${b} (${e.value})`); }
    if (e.kind === 'time') console.log(`note clock ${time(before) / 3600} h -> ${time(after) / 3600} h; the scene adds ${e.value} h`);
  }
  const moves = out.effects.filter(e => e.kind === 'leave' || e.kind === 'return');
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
