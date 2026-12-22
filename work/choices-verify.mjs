// Checks a lab run of work/choices-lab.mjs: replays the pages and choices the probe recorded through
// the model (choice-model.mjs) and compares every step with the saves the real game made around it.
//   node work/choices-verify.mjs <dir>/win.json <lab>/campaign-report.txt.saves
// Works for a campaign's own project file too (work/modern-demo.json).
import fs from 'node:fs';
import {slots,unpack} from '../family-state.mjs';
import {STATS, outcomes, choiceText} from '../public/scene-rules.mjs';
import {factVariable} from '../scene-effects.mjs';
import {decodePage} from './choice-model.mjs';
const [spec, file] = process.argv.slice(2), parsed = JSON.parse(fs.readFileSync(spec, 'utf8')), project = parsed.project ?? parsed;
let bad = 0;
const need = (ok, msg) => { console.log((ok ? 'ok  ' : 'BAD ') + msg); if (!ok) bad++; };
const item = (run, name) => run.Inventory.filter(i => i.Item === name).reduce((n, i) => n + i.Count, 0);
const time = run => run.DateTime[1], wagon = run => run.WagonDamage.reduce((a, b) => a + b, 0);
const vars = run => run.Quests?.[parsed.quest ?? "ZZStudioStory"]?.Variables || {};
const stat = (c, k) => c.Stats?.[k]?.[0];
const away = run => run.Characters.filter(c => c.AbandonState && c.AbandonState !== 'NotPresent').map(c => c.Name + ' ' + c.AbandonState);
const steps = []; let last = null;
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  if (line.startsWith('save ')) { const j = JSON.parse(line.slice(5)); last = Object.values(j.TrailRun || {})[0] ?? last; if (steps.length) steps.at(-1).saves.push(last); continue; }
  const p = line.match(/^page (\d+) day (\d+) money (\d+) party (\d+) wagon (\S+) options (\d+)/), k = line.match(/^pick (\d+) (\d+)/);
  if (p && +p[1] < 10000) steps.push({scene: +p[1], day: +p[2], money: +p[3], party: +p[4], before: last, saves: []});
  else if (p) Object.assign(steps.at(-1), {result: decodePage(+p[1]), moneyAfter: +p[3], partyAfter: +p[4]});
  else if (k && +k[1] < 10000) steps.at(-1).pick = +k[2];
}
for (const [i, s] of steps.entries()) {
  const scene = project.scenes[s.scene - 1], o = scene.options[s.pick], failed = !!s.result?.failed;
  console.log(`\n${scene.title} (day ${s.day}): ${o ? o.label : 'Continue'}${o?.chance ? failed ? ' - fails' : ' - works' : ''}   [${o ? choiceText(o, project.facts) : ''}]`);
  if (!o) { need(!scene.options.length && !s.result, 'the last page has only Continue'); continue; }
  if (o.chance?.kind === 'if' && o.chance.need.kind === 'party' && s.before) { const n = s.before.Characters.filter(c => !c.AbandonState).length; need(failed === !(o.chance.need.op === 'below' ? n < o.chance.need.value : n >= o.chance.need.value), 'party of ' + n + ' counted right'); }
  const out = outcomes(o)[+failed], after = s.saves.at(-1), before = s.before;
  need(!!out.result === !!s.result && (!s.result || s.result.choice === s.pick), out.result ? 'the text after the choice was shown' : 'no text after this choice');
  if (!before || !after) { console.log('note no save on both sides'); continue; }
  const money = out.effects.filter(e => e.kind === 'money').reduce((n, e) => Math.max(0, n + e.value), item(before, 'Money'));
  need(item(after, 'Money') === money, `money ${item(before, 'Money')} -> ${item(after, 'Money')} (expected ${money})`);
  for (const e of out.effects) {
    if (e.kind === 'item') { const a = item(before, e.item), b = item(after, e.item), w = Math.max(0, a + e.value); need(b === w, `${e.item} ${a} -> ${b} (expected ${w})`); }
    if (e.kind === 'fact') { const v = factVariable(project.id, e.fact), a = vars(before)[v] || 0, b = vars(after)[v], w = (e.op === 'add' ? a : 0) + e.value; need(b === w, `remembers ${project.facts.find(f => f.id === e.fact).name}: ${a} -> ${b} (expected ${w})`); }
    if (e.kind === 'wagon') { const a = wagon(before), b = wagon(after); need(e.value < 0 ? b > a : b <= a, `wagon damage ${a} -> ${b} (${e.value})`); }
    if (e.kind === 'time') console.log(`note clock ${time(before) / 3600} h -> ${time(after) / 3600} h; the scene adds ${e.value} h`);
    if (e.kind === 'leave') need(away(after).length === away(before).length + 1, 'somebody left: ' + (away(after).join(', ') || 'nobody'));
    if (e.kind === 'return') need(away(after).length === Math.max(0, away(before).length - 1), 'away afterwards: ' + (away(after).join(', ') || 'nobody'));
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
