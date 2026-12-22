// Offline test of choices that matter (public/scene-rules.mjs, scene-effects.mjs): compiles
// work/choices-demo.json as a scene journey and as campaign scenes, plays the compiled event a few
// hundred times with random picks and dice, and compares money, items, stats, facts, party and wagon
// with the model in choice-model.mjs after every scene. Also the rules' error messages.
//   node work/scene-effects-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {compileJourney, validate} from '../journeys.mjs';
import {compileCampaignStory, installStoryQuest, registerFacts, EVENT, DBFILE, TABLE, STORY_QUEST} from '../campaign-story.mjs';
import {compileCampaign, YEARS} from '../native-campaign.mjs';
import {isolateState} from '../save-state.mjs';
import {factVariable, AWAY} from '../scene-effects.mjs';
import * as R from '../public/scene-rules.mjs';
import {world, decodePage, apply, open} from './choice-model.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const cache = 'cache/extracted', load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const stockDb = load(path.join(cache, DBFILE)), demo = load('work/choices-demo.json');
fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/effects-'));
const forms = new Set(); // node forms used, compared with the stock events below

function play(sd, strings, w, save, {scenario = 'S_OregonTrail', pick, rand, log}) {
  // In events a traveler is a number from 1; 0 is nobody.
  const L = {}, party = () => w.chars.map((_, i) => i + 1).filter(i => !w.left.includes(i - 1));
  const ev = v => {
    if (typeof v === 'string' && v.startsWith('$')) return L[v.slice(1)] ?? ev(sd.Locals[v.slice(1)]);
    if (!Array.isArray(v)) return v;
    const [op, a, b] = v;
    switch (op) {
      case 'Not': return !ev(a); case 'And': return ev(a) && ev(b); case 'Or': return ev(a) || ev(b);
      case 'Equal': return ev(a) === ev(b); case 'Greater': return ev(a) > ev(b); case 'GreaterOrEqual': return ev(a) >= ev(b);
      case 'Less': return ev(a) < ev(b); case 'LessOrEqual': return ev(a) <= ev(b);
      case 'Add': return ev(a) + ev(b); case 'Sub': return ev(a) - ev(b);
      case 'RandomInt': return a + Math.floor(rand() * (b - a + 1));
      case 'GetQuestValue': assert.equal(a, sd.Quest); return save[b] ?? 0;
      case 'IsScenarioType': return scenario === a;
      case 'CountItem': return a === 'Money' ? w.money * 100 : w.items[a] || 0;
      case 'GetCharacterStat': return w.chars[ev(b) - 1][a];
      case 'GroupAlive': return party();
      case 'GroupSubtract': { const x = [ev(b)].flat(); return ev(a).filter(i => !x.includes(i)); }
      case 'CountGroup': return ev(a).length;
      case 'SelectCharacterIndexFromGroup': return ev(b)[a];
      case 'SelectCharacterFromGroup': { const g = ev(a); assert(g.length, 'picks from an empty group'); return g[Math.floor(rand() * g.length)]; }
      case 'SelectCharacterWithMaxStatFromGroup': return ev(b).reduce((m, i) => w.chars[i - 1][a] > w.chars[m - 1][a] ? i : m);
      default: throw Error('expression ' + op);
    }
  };
  let id = sd.Nodes['IfElse#4'].SuccessNext, steps = 0;
  while (id && +id.split('#')[1] >= 19999) {
    assert(++steps < 500);
    const n = sd.Nodes[id], type = id.split('#')[0]; assert(n, 'missing node ' + id);
    forms.add(type + ':' + Object.keys(n).filter(k => !['EditorPosition', 'Next', 'SuccessNext'].includes(k)).sort());
    id = n.Next;
    if (type === 'IfElse') { if (ev(n.Condition)) id = n.SuccessNext; }
    else if (type === 'SetLocal') L[n.VariableName] = ev(n.Value);
    else if (type === 'SetQuestVariable') save[n.QuestVariable] = ev(n.SetDataFunc);
    else if (type === 'SetInventory') for (const [item, v, mode] of n.Items) { const x = ev(v); if (item === 'Money') w.money = mode === 'Set' ? x / 100 : w.money + x / 100; else w.items[item] = mode === 'Set' ? x : (w.items[item] || 0) + x; assert((item === 'Money' ? w.money : w.items[item]) >= 0, 'took more ' + item + ' than there is'); }
    else if (type === 'SetStat') for (const i of [ev(n.Character)].flat()) w.chars[i - 1][n.Stat] = Math.max(0, Math.min(6, w.chars[i - 1][n.Stat] + ev(n.Value)));
    else if (type === 'DamageWagon') w.wagon += n.SlotCount;
    else if (type === 'RepairWagon') w.wagon = Math.max(0, w.wagon - n.SlotCount);
    else if (type === 'AddTime') w.hours += n.Value;
    else if (type === 'PartyAbandon') w.left.push(log.gone = ev(n.Character) - 1);
    else if (type === 'PartyRejoin') { const i = w.left.indexOf(ev(n.Character) - 1); assert(i >= 0, 'only somebody who is away comes back'); w.left.splice(i, 1); }
    else if (type === 'SkillCheck') { log.tester = ev(n.PartyMember); if (rand() < .5) id = n.OnFailed; }
    else if (type === 'MenuSelect') {
      const page = L.StudioCampaignScene, options = n.MenuOptions.map(o => ({text: strings.get(o.Text), on: !o.Condition || ev(o.Condition), hidden: !o.DisplayIfDisabled, id: o.NextNode}));
      assert(strings.get(n.Text) && options.every(o => o.text), 'texts exist'); assert(options.some(o => o.on), 'never stuck');
      log.pages.push({page, text: strings.get(n.Text), options});
      if (page >= 10000) { assert.equal(options.length, 1); id = options[0].id; }
      else { const on = options.filter(o => o.on), o = on[pick(on.length)]; log.choice = options.indexOf(o); log.who = null; id = o.id; }
    } else throw Error('node ' + type);
  }
  log.who = L.StudioWho - 1; log.last = L.StudioCampaignScene;
}

const texts = dir => new Map([...fs.readFileSync(path.join(dir, TABLE), 'utf8').matchAll(/^((?:Journey|Camp)\w+),"((?:[^"]|"")*)",,,,,,/gm)].map(m => [m[1], m[2].replace(/""/g, '"')]));
function check(name, scenario, compile) {
  const dir = path.join(root, name); fs.mkdirSync(dir);
  compile(dir); isolateState(dir, cache); assert(installStoryQuest(dir, cache)); assert.equal(registerFacts(dir), demo.facts.length + AWAY.length);
  const sd = load(path.join(dir, EVENT)), strings = texts(dir), db = load(path.join(dir, DBFILE));
  for (const f of demo.facts) assert(db.QuestVariables[STORY_QUEST + '#' + factVariable(demo.id, f.id)], f.name + ' is a variable of the story quest');
  for (const [t, rows] of Object.entries(stockDb)) if (rows && typeof rows === 'object') for (const k in rows) assert.deepEqual(db[t][k], rows[k]);
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const seen = new Set();
  for (let run = 0; run < 400; run++) {
    const start = {money: [0, 5, 12, 40, 400, 2000][run % 6], party: 1 + run % 4}, real = world(start), model = world(start), save = {}, ended = [];
    let at = demo.scenes[0].id;
    for (let day = 0; day < 12; day++) {
      const log = {pages: []};
      play(sd, strings, real, save, {scenario, rand, log, pick: n => Math.floor(rand() * n)});
      if (!log.pages.length) { ended.push(day); continue; }
      assert(!ended.length, 'finished stays finished');
      const s = demo.scenes.find(x => x.id === at), first = log.pages[0], o = s.options[log.choice];
      assert.equal(first.page, demo.scenes.indexOf(s) + 1);
      assert.equal(first.text, [s.location, s.title, s.setup].join('\n'));
      assert.deepEqual(first.options.map(x => x.on), s.options.map(x => open(x, model)), 'who may choose what');
      // Which way it went: the result page's number; both ways of every demo chance have one.
      const failed = log.last >= 10000 && decodePage(log.last).failed;
      if (log.last >= 10000) { assert.equal(decodePage(log.last).choice, log.choice); assert.equal(log.pages[1].text, R.outcomes(o)[+failed].result); }
      assert.equal(log.pages.length, R.outcomes(o)[+failed].result ? 2 : 1);
      seen.add(s.id + '/' + log.choice + (failed ? '-' : '+'));
      at = apply(o, failed, model, {who: log.who, gone: log.gone});
      for (const k of ['money', 'wagon', 'hours', 'left']) assert.deepEqual(real[k], model[k], k + ' after ' + s.title);
      for (const k of new Set([...Object.keys(real.items), ...Object.keys(model.items)])) assert.equal(real.items[k] || 0, model.items[k] || 0, k);
      for (const f of demo.facts) assert.equal(save[factVariable(demo.id, f.id)] || 0, model.facts[f.id] || 0, f.name);
      real.chars.forEach((c, i) => { for (const k in R.STATS) assert.equal(c[k], model.chars[i][k], k + ' of traveler ' + (i + 1)); });
    }
    assert(ended.length >= 2);
  }
  const every = demo.scenes.flatMap(s => s.options.flatMap((o, k) => R.outcomes(o).map((_, i) => s.id + '/' + k + (i ? '-' : '+'))));
  assert.deepEqual(every.filter(x => !seen.has(x)), [], 'every outcome was played');
  console.log(name + ': 400 runs, all ' + every.length + ' outcomes match the model');
}
try {
  check('journey', 'S_OregonTrail', dir => compileJourney(demo, dir, cache));
  check('campaign', 'ZZTest', dir => compileCampaignStory({...demo, routes: []}, dir, cache, {scenario: 'ZZTest', ids: new Map(), routeIds: new Map()}));

  // A story in 1971 for two: the campaign's own towns, roads and shops are still open, the empty places
  // are filled the way the game's own journeys for two do it, and the stock rows stay as they are.
  { const dir = path.join(root, 'modern'), p = load('work/modern-demo.json'); fs.mkdirSync(dir);
    Object.assign(p.campaign, {visual: 'S_Default', cardArt: ''}); p.legs.forEach((l, i) => { l.visual = 'Leg' + (i + 1); delete l.map; });
    const camp = compileCampaign(p, dir, cache, path.join(dir, 'ledger')), db = load(path.join(dir, DBFILE));
    let dated = 0;
    for (const [t, rows] of Object.entries(db)) if (rows && typeof rows === 'object') for (const [k, v] of Object.entries(rows)) if (stockDb[t]?.[k]) assert.deepEqual(v, stockDb[t][k]); else if (v && 'EndYear' in v) { if (v.EndYear < 1900) continue; dated++; assert(v.EndYear > p.campaign.year, t + ' ' + k + ' is over by ' + p.campaign.year); } // earlier ends: a later period follows
    assert(dated > 5); assert.equal(db.Scenarios[camp.scenario].StartYear, 1971);
    assert.deepEqual([1, 2, 3, 4].map(i => db.ScenarioCharacters[camp.scenario]['Character' + i + 'Status']), ['Healthy', 'Healthy', 'NotPresent', 'NotPresent']);
    assert.deepEqual([1, 2, 3, 4].map(i => stockDb.ScenarioCharacters.S_FurTrade['Character' + i + 'Status']).slice(-1), ['NotPresent']);
    p.campaign.year = YEARS[1] + 1; assert.throws(() => compileCampaign(p, path.join(root, 'late'), cache, path.join(root, 'late-ledger')), /Start year/);
    console.log('1971 for two: ' + dated + ' dated rows stay open, two empty places'); }

  // Every node has a set of fields the stock events use for that node.
  const stockForms = new Set();
  const events = path.join(cache, 'TheOregonTrail/Content/Events');
  for (const f of fs.readdirSync(events, {recursive: true})) if (f.endsWith('.json')) for (const [k, n] of Object.entries(JSON.parse(fs.readFileSync(path.join(events, f), 'utf8').replace(/^\uFEFF/, '')).Nodes || {})) stockForms.add(k.split('#')[0] + ':' + Object.keys(n).filter(x => !['EditorPosition', 'Next', 'SuccessNext', 'Comment', 'CommentBubblePinned', 'CommentBubbleVisible'].includes(x)).sort());
  assert.deepEqual([...forms].filter(f => !stockForms.has(f)), [], 'node forms the game uses itself');
  console.log('all ' + forms.size + ' node forms occur in the stock events');

  // The rules say what is wrong, on the server and in the editor alike.
  const bad = (change, message) => { const p = structuredClone(demo); change(p); assert.throws(() => validate(p), message); };
  bad(p => { p.scenes[0].options[0].effects[0].value = 0; }, /Money changes/);
  bad(p => { p.scenes[0].options[0].effects[1].item = 'Gun'; }, /Choose an item/);
  bad(p => { p.scenes[0].options[0].effects[2].fact = 'gone'; }, /what to remember/);
  bad(p => { p.scenes[2].options[0].chance.percent = 100; }, /1 to 99 percent/);
  bad(p => { p.scenes[2].options[0].chance.to = 'nowhere'; }, /Check choices/);
  bad(p => { p.scenes[3].options[0].chance.stat = 'Health'; }, /skill check/);
  bad(p => { p.scenes[1].options.length = 1; p.scenes[1].options[0].chance.effects[0].value = -30; }, /Leave one open/);
  bad(p => { p.scenes[0].options[0].needs = [{kind: 'stat', stat: 'Morale', op: 'is', value: 5}]; }, /at least or less than/);
  bad(p => { p.facts[1].id = 'kept'; }, /ids of remembered/);
  bad(p => { p.scenes[0].options[0].effects = Array(9).fill({kind: 'leave'}); }, /at most 8/);
  bad(p => { p.scenes[6].options.forEach(o => { o.to = 'robbed'; }); }, /No path/);
  // A scene reached only when something fails is not an orphan.
  { const p = structuredClone(demo); p.scenes.push({id: 'jail', title: 'Jail', setup: 'Bars.', options: []}); p.scenes[3].options[0].chance.to = 'jail'; validate(p); }
  assert.deepEqual(R.costs(demo.scenes[1].options[0]), [{kind: 'money', op: 'atLeast', value: 30}]);
  assert.deepEqual(R.costs(demo.scenes[8].options[0]), []);
  console.log('rules: messages and costs ok; "' + R.choiceText(demo.scenes[2].options[0], demo.facts) + '"');
} finally { fs.rmSync(root, {recursive: true, force: true}); }
