// Offline test of choices that matter (public/scene-rules.mjs, scene-effects.mjs): compiles
// work/choices-demo.json as a scene journey and as campaign scenes, plays the compiled event a few
// hundred times with random picks and dice, and compares money, items, stats, facts, party and wagon
// with the model in choice-model.mjs after every scene. The same with work/who-leaves-demo.json, where
// choices name who leaves and who comes back, and what happens when that person is dead, away already or
// leading the party. And with work/deaths-demo.json, where travelers die at random between the scenes: choices
// that ask who is alive, and the scenes that come for a death. Also the rules' error messages.
//   node work/scene-effects-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {compileJourney, validate} from '../journeys.mjs';
import {compileCampaignStory, installStoryQuest, registerFacts, EVENT, DBFILE, TABLE, STORY_QUEST} from '../campaign-story.mjs';
import {compileCampaign, YEARS} from '../native-campaign.mjs';
import {isolateState} from '../save-state.mjs';
import {factVariable, travelerNumber, AWAY} from '../scene-effects.mjs';
import * as R from '../public/scene-rules.mjs';
import {world, decodePage, apply, open} from './choice-model.mjs';
import * as G from '../public/table-games.mjs';
import {compileMadeGames} from '../unreal-minigames.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const cache = 'cache/extracted', load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const stockDb = load(path.join(cache, DBFILE)), demo = load('work/choices-demo.json'), family = load('work/who-leaves-demo.json'), deaths = load('work/deaths-demo.json'), games = load('work/games-demo.json'), hunt = load('work/hunt-demo.json'), chase = load('work/chase-demo.json');
for (const s of chase.scenes) delete s.now; // this test plays one scene a morning
fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/effects-'));
const forms = new Set(); // node forms used, compared with the stock events below

function play(sd, strings, w, save, {scenario = 'S_OregonTrail', pick, rand, log}) {
  // As in the game: travelers are 1, 2, 4 and 8, a group is their sum, and 0 is nobody. who(n) is the place
  // from 0 of the one traveler n means.
  const L = {}, members = g => [1, 2, 4, 8].filter(b => g & b), who = n => { assert([1, 2, 4, 8].includes(n) && Math.log2(n) < w.chars.length, n + ' is not one traveler'); return Math.log2(n); };
  const party = () => w.chars.reduce((g, _, i) => w.left.includes(i) || w.dead?.includes(i) ? g : g | 1 << i, 0);
  const ev = v => {
    if (typeof v === 'string' && v.startsWith('$')) return L[v.slice(1)] ?? ev(sd.Locals[v.slice(1)]);
    if (!Array.isArray(v)) return v;
    const [op, a, b] = v;
    switch (op) {
      case 'Not': return !ev(a); case 'And': return ev(a) && ev(b); case 'Or': return ev(a) || ev(b);
      case 'Equal': return ev(a) === ev(b); case 'Greater': return ev(a) > ev(b); case 'GreaterOrEqual': return ev(a) >= ev(b);
      case 'Less': return ev(a) < ev(b); case 'LessOrEqual': return ev(a) <= ev(b);
      case 'Add': return ev(a) + ev(b); case 'Sub': return ev(a) - ev(b); case 'Mul': return ev(a) * ev(b);
      case 'RandomInt': { const x = rand(); log.rolls?.push(x); return a + Math.floor(x * (b - a + 1)); }
      case 'GetQuestValue': assert.equal(a, sd.Quest); return save[b] ?? 0;
      case 'IsScenarioType': return scenario === a;
      case 'CountItem': return a === 'Money' ? w.money * 100 : w.items[a] || 0;
      case 'GetCharacterStat': return w.chars[who(ev(b))][a];
      case 'GroupAlive': return party();
      // As the lab showed: somebody who is away is not alive for IsCharacterAlive.
      case 'IsCharacterAlive': return !!(ev(a) & party());
      case 'GroupDead': return w.dead.reduce((n, i) => n | 1 << i, 0);
      case 'GroupIntersect': return ev(a) & ev(b);
      case 'GroupSubtract': return ev(a) & ~ev(b);
      case 'CountGroup': return members(ev(a)).length;
      case 'SelectCharacterIndexFromGroup': return members(ev(b))[a] || 0;
      case 'SelectCharacterFromGroup': { const g = members(ev(a)); assert(g.length, 'picks from an empty group'); return g[Math.floor(rand() * g.length)]; }
      case 'SelectCharacterWithMaxStatFromGroup': return members(ev(b)).reduce((m, i) => w.chars[who(i)][a] > w.chars[who(m)][a] ? i : m);
      default: throw Error('expression ' + op);
    }
  };
  let id = sd.Nodes['IfElse#4'].SuccessNext, steps = 0;
  while (id && +id.split('#')[1] >= 19999) {
    assert(++steps < 20000);
    const n = sd.Nodes[id], type = id.split('#')[0]; assert(n, 'missing node ' + id);
    forms.add(type + ':' + Object.keys(n).filter(k => !['EditorPosition', 'Next', 'SuccessNext'].includes(k)).sort());
    id = n.Next;
    if (type === 'IfElse') { if (ev(n.Condition)) id = n.SuccessNext; }
    else if (type === 'SetLocal') L[n.VariableName] = ev(n.Value);
    else if (type === 'SetQuestVariable') save[n.QuestVariable] = ev(n.SetDataFunc);
    else if (type === 'SetInventory') for (const [item, v, mode] of n.Items) { const x = ev(v); if (item === 'Money') w.money = mode === 'Set' ? x / 100 : w.money + x / 100; else w.items[item] = mode === 'Set' ? x : (w.items[item] || 0) + x; assert((item === 'Money' ? w.money : w.items[item]) >= 0, 'took more ' + item + ' than there is'); }
    else if (type === 'SetStat') for (const i of members(ev(n.Character)).map(who)) w.chars[i][n.Stat] = Math.max(0, Math.min(6, w.chars[i][n.Stat] + ev(n.Value)));
    else if (type === 'DamageWagon') w.wagon += n.SlotCount;
    else if (type === 'RepairWagon') w.wagon = Math.max(0, w.wagon - n.SlotCount);
    else if (type === 'AddTime') w.hours += n.Value;
    else if (type === 'PartyAbandon') { const i = who(ev(n.Character)); assert(members(party()).slice(1).map(who).includes(i), 'only somebody who is here, and not the leader, leaves'); w.left.push(i); log.gone.push(i); }
    else if (type === 'PartyRejoin') { const i = w.left.indexOf(who(ev(n.Character))); assert(i >= 0, 'only somebody who is away comes back'); w.left.splice(i, 1); }
    else if (type === 'SkillCheck') { log.tester = ev(n.PartyMember); if (rand() < .5) id = n.OnFailed; }
    else if (type === 'MenuSelect') {
      const said = [n.Text].flat(), shows = strings.get(said[0])?.replace(/\{(\w+)\}/g, (all, k) => { const v = said.slice(1).find(x => x[0] === k); assert(v, all + ' has no value'); return ev(v[1]); });
      const page = L.StudioCampaignScene, options = n.MenuOptions.map(o => ({text: strings.get(o.Text), on: !o.Condition || ev(o.Condition), hidden: !o.DisplayIfDisabled, id: o.NextNode}));
      assert(shows && options.every(o => o.text), 'texts exist'); assert(options.some(o => o.on), 'never stuck');
      // On a minigame's pages: a round more often than not, so that long games come up too.
      // The two answers after a game made in Unreal: its page takes one of them (SetMenuOption), never the player.
      if (log.made?.open) { assert.equal(page, log.made.page); assert.equal(options.length, 2); assert(options.every(o => o.on)); log.made.open = false; id = options[+!log.made.won].id; continue; }
      if (page >= 100000) { const on = options.filter(o => o.on), k = on.length > 1 && rand() < .25 ? on.length - 1 : Math.floor(rand() * Math.max(1, on.length - 1)); log.game.push({page, text: shows, options, chose: options.indexOf(on[k]), money: w.money}); id = on[k].id; continue; }
      log.pages.push({page, text: shows, options});
      if (page >= 10000) { assert.equal(options.length, 1); id = options[0].id; }
      else { const on = options.filter(o => o.on), o = on[pick(on.length)]; log.choice = options.indexOf(o); log.who = null; log.rolls = []; id = o.id; }
    } else if (type === 'AudioActionUI') log.sounds++;
    else if (type === 'DisplayBlankPage') {}
    else if (type === 'CallScript') { assert.equal(sd.VisualScriptName, 'BP_StudioGames'); log.made = {open: true, won: rand() < .5, name: n.FunctionName, page: L.StudioCampaignScene}; }
    // The game's hunting: some meat or none, more than one person can carry now and then. It needs a bullet.
    else if (type === 'HuntingMinigame') {
      assert((w.items.ItemAmmo || 0) > 0, 'a hunt needs ammunition'); who(ev(n.PartyMember));
      const kills = Math.floor(rand() * 6), [, food] = G.ANIMALS[n.PrimaryAnimalType]; L[n.MeatAquiredReturnVariable] = kills * food; L[n.PeltsAquiredReturnVariable] = kills;
      log.hunt = {kills, food: kills * food, most: Math.max(50, Math.floor(w.chars[who(ev(n.PartyMember))].Stamina) * 25), page: L.StudioCampaignScene};
    }
    else throw Error('node ' + type);
  }
  log.who = L.StudioWho ? who(L.StudioWho) : null; log.last = L.StudioCampaignScene;
}

const texts = dir => new Map([...fs.readFileSync(path.join(dir, TABLE), 'utf8').matchAll(/^((?:Journey|Camp)\w+),"((?:[^"]|"")*)",,,,,,/gm)].map(m => [m[1], m[2].replace(/""/g, '"')]));
function check(name, scenario, demo, compile, parties = [1, 2, 3, 4], dying = 0) {
  const dir = path.join(root, name); fs.mkdirSync(dir);
  compile(dir); isolateState(dir, cache); assert(installStoryQuest(dir, cache)); assert.equal(registerFacts(dir), demo.facts.length + (/"(leave|return)"/.test(JSON.stringify(demo.scenes)) ? AWAY.length : 0) + R.afterDeath(demo).length);
  const sd = load(path.join(dir, EVENT)), strings = texts(dir), db = load(path.join(dir, DBFILE));
  for (const f of demo.facts) assert(db.QuestVariables[STORY_QUEST + '#' + factVariable(demo.id, f.id)], f.name + ' is a variable of the story quest');
  for (const [t, rows] of Object.entries(stockDb)) if (rows && typeof rows === 'object') for (const k in rows) assert.deepEqual(db[t][k], rows[k]);
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const seen = new Set(), answered = new Set(); let early = 0, pulls = 0, longest = 0, hunts = 0, heavy = 0, mades = 0;
  for (let run = 0; run < 400; run++) {
    const start = {money: [0, 5, 12, 40, 400, 2000][run % 6], party: parties[run % parties.length], ...(run % 3 && demo.scenes.some(s => s.options.some(o => o.chance?.game === 'hunt')) ? {items: {ItemAmmo: 20}} : {})}, real = world(start), model = world(start), save = {}, ended = [];
    let at = demo.scenes[0].id;
    for (let day = 0; day < 12; day++) {
      const log = {pages: [], gone: [], game: [], sounds: 0}, here = real.chars.map((_, i) => i).filter(i => !real.left.includes(i) && !real.dead.includes(i));
      // Somebody dies overnight: their scene is the next one, unless the story is over.
      if (rand() < dying && here.length > 1) {
        const i = here[Math.floor(rand() * here.length)], to = R.afterDeath(demo).find(x => x.person === i + 1)?.to;
        real.dead.push(i); model.dead.push(i);
        if (to && at) { at = to; answered.add(i); } else if (to) early++;
      }
      play(sd, strings, real, save, {scenario, rand, log, pick: n => Math.floor(rand() * n)});
      if (!log.pages.length) { ended.push(day); continue; }
      assert(!ended.length, 'finished stays finished');
      const s = demo.scenes.find(x => x.id === at), first = log.pages[0], o = s.options[log.choice];
      assert.equal(first.page, demo.scenes.indexOf(s) + 1);
      assert.equal(first.text, [s.location, s.title, s.setup].filter(Boolean).join('\n'));
      if (!s.options.length) { assert.deepEqual(first.options.map(x => x.text), ['Continue']); at = ''; continue; } // the last page
      assert.deepEqual(first.options.map(x => x.on), s.options.map(x => open(x, model)), 'who may choose what');
      // Which way it went: the result page's number; both ways of every demo chance have one.
      const failed = log.made ? !log.made.won : log.last >= 10000 && decodePage(log.last).failed; // a chase can go badly without a text
      if (log.last >= 10000) { assert.equal(decodePage(log.last).choice, log.choice); assert.equal(log.pages[1].text, R.outcomes(o)[+failed].result); }
      assert.equal(log.pages.length, R.outcomes(o)[+failed].result ? 2 : 1);
      seen.add(s.id + '/' + log.choice + (failed ? '-' : '+'));
      // A minigame: the same dice and buttons give the same pages, money and end in the Studio's own version.
      let money = 0, items = {};
      if (o.chance?.game === 'hunt') {
        const h = log.hunt; assert.equal(failed, !h.kills); assert.deepEqual(decodePage(h.page), {scene: demo.scenes.indexOf(s) + 1, choice: log.choice, failed: false, hunt: true}); hunts++;
        if (o.chance.keep && h.kills) items = {Meat: Math.min(h.food, h.most), ItemPeltLarge: h.kills}; if (h.food > h.most) heavy++;
      } else if (G.GAMES[o.chance?.game]?.made) {
        const m = log.made; assert.equal(failed, !m.won); assert.equal(m.name, G.GAMES[o.chance.game].made(o.chance)); assert.deepEqual(decodePage(m.page), {scene: demo.scenes.indexOf(s) + 1, choice: log.choice, failed: false, made: true}); mades++;
      } else if (o.chance?.kind === 'game') {
        const g = G.begin(o.chance), dice = [...log.rolls], from = model.money;
        for (const [i, shown] of log.game.entries()) {
          const t = G.turn(g, from, () => dice.shift());
          assert.deepEqual([shown.text, shown.options.map(x => [x.text, x.on])], [t.page, t.options.map(x => [x.text, x.open])]);
          assert.equal(shown.money, from + g.net); assert.deepEqual(decodePage(shown.page), {...decodePage(R.outcomes(o).length ? 10000 * (log.choice + 1) + demo.scenes.indexOf(s) + 1 : 0), game: i + 1});
          G.pick(g, t.options[shown.chose]); pulls++;
        }
        assert.equal(G.turn(g, from, () => dice.shift()).end, !failed); money = g.net; longest = Math.max(longest, log.game.length);
      } else assert.equal(log.game.length, 0);
      at = apply(o, failed, model, {who: log.who, gone: log.gone, money, items});
      for (const k of ['money', 'wagon', 'hours', 'left', 'dead']) assert.deepEqual(real[k], model[k], k + ' after ' + s.title);
      for (const k of new Set([...Object.keys(real.items), ...Object.keys(model.items)])) assert.equal(real.items[k] || 0, model.items[k] || 0, k);
      for (const f of demo.facts) assert.equal(save[factVariable(demo.id, f.id)] || 0, model.facts[f.id] || 0, f.name);
      // The quest variables name exactly those who are away, whoever left last first.
      assert.deepEqual(AWAY.map(a => save[factVariable(demo.id, a)] || 0), AWAY.map((_, i) => i < model.left.length ? travelerNumber(model.left.at(-1 - i) + 1) : 0), 'who is away after ' + s.title);
      real.chars.forEach((c, i) => { for (const k in R.STATS) assert.equal(c[k], model.chars[i][k], k + ' of traveler ' + (i + 1)); });
    }
    assert(ended.length >= 2);
  }
  const every = demo.scenes.flatMap(s => s.options.flatMap((o, k) => R.outcomes(o).map((_, i) => s.id + '/' + k + (i ? '-' : '+'))));
  assert.deepEqual(every.filter(x => !seen.has(x)), [], 'every outcome was played');
  if (dying) assert(answered.size === R.afterDeath(demo).length && early, 'every death was answered, and one after the end was not');
  console.log(name + ': 400 runs, all ' + every.length + ' outcomes match the model' + (pulls ? ', ' + pulls + ' pages of minigames, up to ' + longest + ' in one game' : '') + (hunts ? ', ' + hunts + ' hunts, ' + heavy + ' with more than one can carry' : '') + (mades ? ', ' + mades + ' games made in Unreal' : ''));
  if (hunts) assert(heavy);
  return {sd, strings};
}
try {
  const asCampaign = p => dir => compileCampaignStory({...p, routes: []}, dir, cache, {scenario: 'ZZTest', ids: new Map(), routeIds: new Map()});
  check('journey', 'S_OregonTrail', demo, dir => compileJourney(demo, dir, cache));
  check('campaign', 'ZZTest', demo, asCampaign(demo));
  check('games', 'ZZTest', games, asCampaign(games));
  check('hunts', 'ZZTest', hunt, asCampaign(hunt));
  // Games made in Unreal: the event names their Blueprint, and the pack gets the files (stand-ins here: nothing is built).
  { const built = path.join(root, 'unreal-games/test/TheOregonTrail/Content/Blueprints/Events'); fs.mkdirSync(built, {recursive: true}); fs.writeFileSync(path.join(built, 'BP_StudioGames.uasset'), 'x');
    process.env.STUDIO_GAMES = 'test'; const here = path.join(root, 'extracted'); assert.deepEqual(compileMadeGames(chase, root, here).map(f => f[0]), ['TheOregonTrail/Content/Blueprints/Events/BP_StudioGames.uasset']); assert.deepEqual(compileMadeGames(hunt, root, here), []);
    process.env.STUDIO_GAMES = 'none'; assert.throws(() => compileMadeGames(chase, root, here), /not built on this computer/); delete process.env.STUDIO_GAMES;
    const {sd} = check('chases', 'ZZTest', chase, asCampaign(chase)); assert.equal(sd.VisualScriptName, 'BP_StudioGames');
    assert.deepEqual([...new Set(Object.values(sd.Nodes).map(n => n.FunctionName).filter(f => /^PlayChase/.test(f)))].sort(), ['PlayChase1', 'PlayChase2', 'PlayChase3']); }

  // Named travelers: random picks first, then what cannot happen in the play-through.
  { const {sd, strings} = check('who leaves', 'ZZTest', family, asCampaign(family), [4]);
    const away = save => AWAY.map(a => save[factVariable(family.id, a)] || 0), named = (more = {}) => Object.assign(world({party: 4}), more);
    const go = (w, save, choice) => { const log = {pages: [], gone: []}; play(sd, strings, w, save, {scenario: 'ZZTest', rand: () => 0, log, pick: () => choice}); return log; };
    // Rusty is dead: the others leave, he does not, and the page and the fact come all the same.
    { const w = named({dead: [2]}), save = {}, log = go(w, save, 0);
      assert.deepEqual(w.left, [1, 3]); assert.deepEqual(away(save), [8, 2, 0]); assert.equal(log.pages.length, 2); assert.equal(save[factVariable(family.id, 'dinner')], 1);
      go(w, save, 0); assert.deepEqual(w.left, [1, 3], 'a dead traveler is not sent away'); assert.equal(w.money, 395, 'the rest of the choice happens');
      go(w, save, 0); assert.deepEqual(w.left, [1, 3], 'nor does one come back'); assert.deepEqual(away(save), [8, 2, 0]); }
    // Clark is dead and Ellen leads: she stays, so somebody is always left to drive.
    { const w = named({dead: [0]}), save = {}; go(w, save, 0); assert.deepEqual(w.left, [2, 3]); assert.deepEqual(away(save), [8, 4, 0]); }
    // Ellen is away for the game's own breakdown event: the story neither sends her away again nor brings her back.
    { const w = named({left: [1]}), save = {}; go(w, save, 0); assert.deepEqual(w.left, [1, 2, 3]); assert.deepEqual(away(save), [8, 4, 0]); }
    console.log('named, but dead, away already or leading by now: stays, and the story goes on'); }

  // Travelers who die between the scenes.
  { const {sd, strings} = check('deaths', 'ZZTest', deaths, asCampaign(deaths), [4], .25);
    const go = (w, save, choice = 0) => { const log = {pages: [], gone: []}; play(sd, strings, w, save, {scenario: 'ZZTest', rand: () => 0, log, pick: () => choice}); return log; };
    const page = log => deaths.scenes[log.pages[0]?.page - 1]?.id;
    // Two in one night: one scene each, in the order of the party. Neither comes again.
    { const w = Object.assign(world({party: 4}), {dead: [0, 1]}), save = {}; assert.equal(page(go(w, save)), 'no-clark'); assert.equal(page(go(w, save)), 'no-ellen'); assert.equal(page(go(w, save)), 'who'); assert.equal(page(go(w, save)), 'back'); assert.equal(page(go(w, save)), 'end'); assert.equal(page(go(w, save)), undefined); }
    // Rusty has no scene: the story goes on where it was, and only the choices know.
    { const w = Object.assign(world({party: 4}), {dead: [2]}), log = go(w, {}, 1); assert.equal(page(log), 'count'); assert.equal(log.pages[1].text, 'Nobody tells a joke.'); }
    // Away is not dead: Ellen can be talked about, but not to.
    { const w = Object.assign(world({party: 4}), {left: [1]}), save = {}; assert.equal(page(go(w, save, 1)), 'count'); go(w, save, 1); assert.deepEqual(go(w, save).pages[0].options.map(o => o.on), [false, true, false, true]); }
    // The play-through does the same, and nobody dies twice, last or after the end.
    { const steps = [{choice: 0}, {death: 2}, {choice: 0}, {death: 2}], r = R.playStory(deaths, steps, {party: 4}); assert.equal(r.scene.id, 'who'); assert.deepEqual(r.done.map(d => d.scene.id), ['count', 'walk', 'no-ellen']); assert.deepEqual(r.world.dead, [1]); assert.equal(r.world.facts.mourned, 1);
      assert.equal(R.playStory(deaths, [{death: 1}, {death: 2}, {death: 3}, {death: 4}], {party: 4}).done.length, 3); }
    console.log('deaths: each answered once, in order, never after the end; away is not dead'); }

  // A story in 1971 for two: the campaign's own towns, roads and shops are still open, the empty places
  // are filled the way the game's own journeys for two do it, and the stock rows stay as they are.
  { const dir = path.join(root, 'modern'), p = load('work/modern-demo.json'); fs.mkdirSync(dir);
    Object.assign(p.campaign, {visual: 'S_Default', cardArt: ''}); p.legs.forEach((l, i) => { l.visual = 'Leg' + (i + 1); delete l.map; });
    const camp = compileCampaign(p, dir, cache, path.join(dir, 'ledger')), db = load(path.join(dir, DBFILE));
    let dated = 0;
    for (const [t, rows] of Object.entries(db)) if (rows && typeof rows === 'object') for (const [k, v] of Object.entries(rows)) if (stockDb[t]?.[k]) assert.deepEqual(v, stockDb[t][k]); else if (v && 'EndYear' in v) { if (v.EndYear < 1900) continue; dated++; assert(v.EndYear > p.campaign.year, t + ' ' + k + ' is over by ' + p.campaign.year); } // earlier ends: a later period follows
    assert(dated > 5); assert.equal(db.Scenarios[camp.scenario].StartYear, 1971);
    // Without this everybody dies in the night to November 16 (seen in the game).
    assert(db.ContractModifiers[db.Scenarios[camp.scenario].Modifiers + '#OverrideWinterStartDate'], 'the campaign switches the game\'s winter off');
    assert.equal(db.Scenarios.S_OregonTrail.Modifiers, '<None>', 'the game\'s own journeys keep their winter');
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
  const game = (more, effects) => p => { const o = p.scenes[2].options[0]; if (effects) o.effects = effects; o.chance = {...o.chance, effects: [], kind: 'game', game: 'slots', stake: 5, percent: 50, ...more}; };
  bad(game({game: 'chess'}), /Choose a minigame/); bad(game({stake: 101}), /1 to 100 whole dollars a round/); bad(game({stake: 0, percent: 0}), /1 to 99 percent/);
  bad(game({game: 'hunt', stake: 0, animal: 'Cow'}), /Choose an animal/); bad(game({game: 'hunt', stake: 0, animal: 'Deer', place: 'Moon'}), /Choose where/); bad(game({game: 'hunt', stake: 5, animal: 'Deer'}), /not played for money/); bad(game({game: 'chase', stake: 0, level: 'Fast'}), /Choose how hard the chase is/); bad(game({game: 'blackjack', stake: 0}), /Blackjack is played for money: say what a hand costs/);
  for (const [k, [, food]] of Object.entries(G.ANIMALS)) assert.deepEqual([stockDb.HuntingAnimals[k].Food, stockDb.HuntingAnimals[k].Pelts], [food, 1], k);
  for (const k in G.PLACES) assert(!k || stockDb.GeneratedHuntingArenas[k + 'HuntingArena'], k);
  bad(game({effects: [{kind: 'money', value: -20}]}), /can be gone after a minigame/);
  { const p = structuredClone(demo); game({})(p); validate(p); assert.deepEqual(R.gates(p.scenes[2].options[0]), [{kind: 'money', op: 'atLeast', value: 5}]); assert.equal(R.chanceText(p.scenes[2].options[0].chance), 'Slot machine, $5 a pull'); }
  { let s = 7; const rand = () => (s = s * 16807 % 2147483647) / 2147483647, n = 20000; // what a pull pays back, and the luck of a free game
    let net = 0, won = 0; for (let i = 0; i < n; i++) { net += G.finish({game: 'slots', stake: 1}, 1, rand, 1).money; won += !G.finish({game: 'slots', stake: 0, percent: 35}, 0, rand).failed; }
    // The other two for money, played on until 5 pages: what comes back of a dollar.
    const returns = game => { let put = 0, got = 0; for (let i = 0; i < n; i++) { const c = {game, stake: 1}, p = G.begin(c); for (;;) { const t = G.turn(p, 9999, rand); if ('end' in t) break; G.pick(p, t.options.at(-1).text === 'Walk away' && p.pages > 5 ? t.options.at(-1) : t.options[G.GAMES[game].auto(p, t, rand)]); } put += p.vars.In || 0; got += p.vars.Out || 0; } return got / put; };
    const bj = returns('blackjack'), wh = returns('wheel'); assert(bj > .88 && bj < 1 && wh > .82 && wh < .95, 'back of a dollar: ' + [bj, wh]); console.log('back of a dollar: slot machine ' + (1 + net / n).toFixed(2) + ', blackjack ' + bj.toFixed(2) + ', wheel ' + wh.toFixed(2));
    const back = 1 + net / n; assert(back > .85 && back < .97, 'a slot machine pays back ' + back); assert(Math.abs(won / n - .35) < .02, 'luck of 35 percent came out as ' + won / n); }
  bad(p => { p.scenes[2].options[0].chance.to = 'nowhere'; }, /Check choices/);
  bad(p => { p.scenes[3].options[0].chance.stat = 'Health'; }, /skill check/);
  bad(p => { p.scenes[1].options.length = 1; p.scenes[1].options[0].chance.effects[0].value = -30; }, /Leave one open/);
  bad(p => { p.scenes[0].options[0].needs = [{kind: 'stat', stat: 'Morale', op: 'is', value: 5}]; }, /at least or less than/);
  bad(p => { p.facts[1].id = 'kept'; }, /ids of remembered/);
  bad(p => { p.scenes[0].options[0].effects = Array(9).fill({kind: 'leave'}); }, /at most 8/);
  bad(p => { p.scenes[6].options.forEach(o => { o.to = 'robbed'; }); }, /No path/);
  const wrong = (change, message) => { const p = structuredClone(family); change(p); assert.throws(() => validate(p), message); };
  wrong(p => { p.scenes[0].options[0].effects[0].person = 1; }, /^Error: Seven o’clock: The leader \(Clark\) can never leave/);
  wrong(p => { p.scenes[0].options[0].effects[0].person = 5; }, /Choose who leaves: that person is no longer in the party/);
  wrong(p => { p.scenes[2].options[0].effects[0].person = '3'; }, /^Error: Rusty first: Choose who comes back/);
  wrong(p => { p.campaign.party = []; }, /Only a campaign with a fixed party can say who leaves/);
  bad(p => { p.scenes[6].options[0].effects[0].person = 2; }, /^Error: An empty blanket: Only a campaign with a fixed party/);
  // Who a choice really moved, for the play-through: chance picks Rusty first, so sending him away does nothing.
  { const w = world({party: 4}); R.apply(family.scenes[0].options[2], false, w, {gone: [2, 1, 3]}); assert.deepEqual([w.left, w.moved], [[2], [2, null]]);
    R.apply(family.scenes[2].options[1], false, w); assert.deepEqual([w.left, w.moved], [[], [null, 2]]); }
  // Taking Rusty out of the party: Audrey moves up a place, and choices that named him ask for somebody else.
  { const p = structuredClone(family), who = i => p.scenes[i].options.map(o => R.outcomes(o).map(x => x.effects.filter(e => 'person' in e).map(e => e.person)));
    p.campaign.party.splice(2, 1); R.personRemoved(p.scenes, 3);
    assert.deepEqual(who(0), [[[2, 0, 3]], [[0]], [[0]]]); assert.deepEqual(who(6), [[[0, 0], []], [[2, 0, 3]]]); assert.throws(() => validate(p), /no longer in the party/);
    assert.equal(R.choiceText(p.scenes[0].options[0], p.facts, R.partyOf(p)), 'Ellen leaves, ? leaves, Audrey leaves, Dinner +1'); }
  assert.equal(R.choiceText(family.scenes[1].options[1], family.facts, R.partyOf(family)), '50% luck · someone comes back · else Ellen leaves');
  const dead = (change, message) => { const p = structuredClone(deaths); change(p); if (message) assert.throws(() => validate(p), message); else validate(p); return p; };
  dead(p => {});
  dead(p => { p.scenes[0].options[0].needs[0].person = 5; }, /Choose which traveler: that person is no longer/);
  dead(p => { p.scenes[0].options[0].needs[0].state = 'ill'; }, /Choose what to ask about Rusty/);
  dead(p => { p.campaign.party = []; }, /Only a campaign with a fixed party/);
  dead(p => { p.campaign.party[1].death = 'gone'; }, /The scene for when Ellen dies was deleted/);
  dead(p => { delete p.campaign.party[1].death; }, /No path from opening to Without Ellen/);
  dead(p => { p.scenes[0].options.splice(2, 1); }); // alive or dead: one of the two is always open
  dead(p => { p.scenes[0].options.splice(2, 1); p.scenes[0].options[1].needs[0].person = 2; }, /Leave one open/);
  { const p = dead(() => {}); p.campaign.party.splice(1, 1); R.personRemoved(p.scenes, 2); assert.deepEqual([p.scenes[0].options[0].needs[0].person, p.scenes[0].options[2].chance.need.person, p.scenes[2].options[0].needs[0].person], [2, 2, 0]);
    assert.deepEqual(R.afterDeath(p), [{person: 1, to: 'no-clark'}, {person: 3, to: 'no-audrey'}]); }
  assert.equal(R.choiceText(deaths.scenes[0].options[2], deaths.facts, R.partyOf(deaths)), 'if Rusty is alive · Asked +1 · else Mourned +1');
  assert.equal(R.choiceText(deaths.scenes[2].options[0], deaths.facts, R.partyOf(deaths)), 'needs Ellen is with the party');
  // A scene reached only when something fails is not an orphan.
  { const p = structuredClone(demo); p.scenes.push({id: 'jail', title: 'Jail', setup: 'Bars.', options: []}); p.scenes[3].options[0].chance.to = 'jail'; validate(p); }
  assert.deepEqual(R.costs(demo.scenes[1].options[0]), [{kind: 'money', op: 'atLeast', value: 30}]);
  assert.deepEqual(R.costs(demo.scenes[8].options[0]), []);
  console.log('rules: messages and costs ok; "' + R.choiceText(demo.scenes[2].options[0], demo.facts) + '"');
} finally { fs.rmSync(root, {recursive: true, force: true}); }
