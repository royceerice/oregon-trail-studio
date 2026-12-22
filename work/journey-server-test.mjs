// API-level regression for classic journeys: scenes (daily, miles, trail stops, road choices) and story
// trails (independent), built by the real Studio build. Runs a disposable server on port 3498 with
// GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder (never the live install) and checks that
//   - the morning event is a quest of its own (campaign-story.mjs installStoryQuest), registered in the
//     pack's database with every stock row kept in order;
//   - the scenes play in order over simulated mornings, once each, and stay finished;
//   - a journey builds next to a campaign with scenes, on one shared quest;
//   - a build is refused when another installed pack replaces the database.
//   node work/journey-server-test.mjs [--keep]
// --keep leaves <mode>.pak and <mode>-expect.txt in the trial folder for work/test-campaign.ps1
// (-Phases story), plus daily-winter.pak: the same daily journey with only the quest put back to
// S01_Winter, as builds had it before. Its scenes must not play. stock.pak is the unmodified trail, to
// tell what the lab does on its own from what a journey does.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {prepareCampaign} from './lab-expect.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const keep = process.argv.includes('--keep');
const EVENT = 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json', DB = 'TheOregonTrail/Content/DB/GameDB.json';
const TABLE = 'TheOregonTrail/Content/StringTables/Events/ST_Events.csv', QUEST = 'ZZStudioStory';
const load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const stock = load(path.join('cache/extracted', DB));
fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/journey-'));
const mods = path.join(root, 'TheOregonTrail/Content/Paks/~mods');
const server = spawn(process.execPath, ['server.mjs'], {env: {...process.env, PORT:process.env.STUDIO_TEST_PORT||'3498', GAME_DIR: root, STUDIO_WORKSPACE: path.join(root, 'workspace')}, stdio: ['ignore', 'pipe', 'inherit']});
const api = async (p, body) => (await fetch('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'' + p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})).json();
const stage = async p => { const r = await api('/api/studio-projects', {story: [], scenes: [], ...p, profile: 'Default', action: 'stage'}); assert(r.ok, r.error); return r; };
const unpack = (pak, dir) => { fs.mkdirSync(path.dirname(dir), {recursive: true}); execFileSync('tools/repak.exe', ['unpack', '-q', '--output', dir, pak]); return dir; };
const texts = dir => new Map([...fs.readFileSync(path.join(dir, TABLE), 'utf8').matchAll(/^((?:Journey|Trail|Camp)\w+),"((?:[^"]|"")*)",,,,,,/gm)].map(m => [m[1], m[2].replace(/""/g, '"')]));

function checkQuest(dir) {
  const sd = load(path.join(dir, EVENT)), db = load(path.join(dir, DB));
  assert.equal(sd.Quest, QUEST);
  assert.deepEqual(sd.Nodes[sd.StartNode], {EditorPosition: [0, 0], NextEvent: 'Trigger/E_StartDay', Next: 'SetLocal#2'});
  assert(!JSON.stringify(sd.Nodes).includes('"GetQuestValue","S01_Winter"'), 'progress reads follow the quest');
  assert(db.Quests[QUEST] && db.QuestStartEvents[QUEST + '#Trigger/E_StartDay']);
  for (const [table, rows] of Object.entries(stock)) {
    if (Array.isArray(rows) || !rows || typeof rows !== 'object') { assert.deepEqual(db[table], rows, table); continue; }
    const keys = Object.keys(rows);
    assert.deepEqual(Object.keys(db[table]).filter(k => Object.hasOwn(rows, k)), keys, table + ' keeps its rows in order');
    for (const k of keys) assert.deepEqual(db[table][k], rows[k], table + ' ' + k);
  }
  for (const n of Object.values(sd.Nodes)) if (n.QuestVariable) assert(db.QuestVariables[QUEST + '#' + n.QuestVariable], 'registered variable ' + n.QuestVariable);
  return sd;
}
// One morning of the Studio's part of the event (the nodes after the stock gate) on a saved progress.
function morning(sd, strings, save, {route = 'Route01', miles = 0, scenario = 'S_OregonTrail', pick = 0} = {}) {
  const pages = [], locals = {...sd.Locals};
  const ev = v => {
    if (typeof v === 'string' && v.startsWith('$')) return locals[v.slice(1)];
    if (!Array.isArray(v)) return v;
    const [op, a, b] = v;
    switch (op) {
      case 'Not': return !ev(a);
      case 'And': return ev(a) && ev(b);
      case 'Or': return ev(a) || ev(b);
      case 'Equal': return ev(a) === ev(b);
      case 'Greater': return ev(a) > ev(b);
      case 'LessOrEqual': return ev(a) <= ev(b);
      case 'Add': return ev(a) + ev(b);
      case 'Sub': return ev(a) - ev(b);
      case 'GetQuestValue': assert.equal(a, sd.Quest); return save[b] ?? 0;
      case 'IsScenarioType': return scenario === a;
      case 'IsRoute': return route === a;
      case 'IsLocationCurrent': return false;
      case 'CountItem': return 99999;
      case 'GetLocationPreviousDistance': return miles;
      default: throw Error('condition ' + op);
    }
  };
  let id = sd.Nodes['IfElse#4'].SuccessNext, steps = 0;
  while (id && +id.split('#')[1] >= 19999) {
    assert(++steps < 2000);
    const n = sd.Nodes[id], type = id.split('#')[0];
    id = n.Next;
    if (type === 'IfElse') { if (ev(n.Condition)) id = n.SuccessNext; }
    else if (type === 'SetLocal') locals[n.VariableName] = ev(n.Value);
    else if (type === 'SetQuestVariable') save[n.QuestVariable] = ev(n.SetDataFunc);
    else if (type === 'MenuSelect') {
      assert.equal(typeof n.Text, 'string', 'page text is a plain key');
      assert(n.MenuOptions.length > 0, 'every page has a button');
      pages.push({number: locals.StudioCampaignScene, text: strings.get(n.Text), options: n.MenuOptions.map(o => strings.get(o.Text))});
      assert(pages.at(-1).text && pages.at(-1).options.every(Boolean), 'texts in ST_Events.csv');
      id = n.MenuOptions[Math.min(pick, n.MenuOptions.length - 1)].NextNode;
    } else assert(['SetStat', 'SetInventory'].includes(type), type);
  }
  return pages;
}
const expectFile = (name, lines) => fs.writeFileSync(path.join(root, name + '-expect.txt'), Object.entries({scenario: 'S_OregonTrail', towns: '', legs: '', storystock: 1, storyquest: QUEST, ...lines}).map(([k, v]) => k + '=' + v).join('\n') + '\n');

try {
  await new Promise((r, no) => { server.stdout.once('data', r); server.once('exit', () => no(Error('The test server did not start. Is its port in use?'))); });
  fs.mkdirSync(mods, {recursive: true});
  const demo = load('work/journey-demo.json');
  const build = async (name, project) => {
    await stage(project);
    const out = await api('/api/build-mod', {});
    assert(out.ok, out.error);
    if (keep && !name.includes('/')) fs.copyFileSync(out.outPak, path.join(root, name + '.pak'));
    const dir = unpack(out.outPak, path.join(root, name)), sd = checkQuest(dir);
    return {dir, sd, strings: texts(dir)};
  };
  const title = p => p.text.split('\n')[1];

  // Daily scenes: one each morning, the last with a Continue button, then nothing more.
  const daily = await build('daily', demo);
  let save = {}, seen = [];
  for (let day = 0; day < 6; day++) seen.push(morning(daily.sd, daily.strings, save));
  assert.deepEqual(seen.map(x => x.map(title)), [...demo.scenes.map(s => [s.title]), [], [], []]);
  assert.deepEqual(seen.flat().map(p => p.number), [1, 2, 3]);
  assert.deepEqual(seen.flat().map(p => p.options), [['Follow the light', 'Leave it be'], ['Tell a cheerful story', 'Say little'], ['Continue']]);
  assert.equal(seen[0][0].text, 'Millers Ferry\nThe lamp on the landing\nSomeone has left a lamp burning where the ferry used to land.');
  const finished = save.SearchCount, story = demo.scenes.map((s, i) => s.title + '|' + (i + 1) + '|*').join(';');
  save = {}; seen = [0, 1, 2].map(() => morning(daily.sd, daily.strings, save, {pick: 1}));
  assert.deepEqual(seen.map(x => x.map(title)), [[demo.scenes[0].title], [demo.scenes[2].title], []], 'second choice skips the keeper');
  assert.deepEqual(morning(daily.sd, daily.strings, {}, {scenario: 'S01_Winter'}), [], 'not in Winter Migration');
  expectFile('daily', {story, storyend: finished, storydays: 10});
  console.log('daily: scenes in order, both choices, stays finished (' + finished + ')');

  // Scenes at trail miles: 5, 25 and 45 miles out.
  const miles = await build('miles', {...demo, id: 'journey-demo-miles', mode: 'miles'});
  save = {};
  const at = m => morning(miles.sd, miles.strings, save, {miles: m}).map(title);
  assert.deepEqual([4, 5, 20, 25, 44, 50, 70].map(at), [[], [demo.scenes[0].title], [], [demo.scenes[1].title], [], [demo.scenes[2].title], []]);
  expectFile('miles', {story, storyend: save.SearchCount, storydays: 14, storymiles: demo.scenes.map((s, i) => s.title + '|' + [5, 25, 45][i]).join(';')});
  console.log('miles: each scene waits for its mile');

  // Travel stops in order and road choices: scenes made from the stops.
  for (const [mode, count] of [['trail', 3], ['routes', 3]]) {
    const b = await build(mode, {...demo, id: 'journey-demo-' + mode, mode});
    save = {}; let shown = 0;
    for (let d = 0; d < 8; d++) shown += morning(b.sd, b.strings, save, {miles: d * 10}).length;
    assert.equal(shown, count, mode);
    console.log(mode + ':', shown, 'stops shown');
  }

  // The app's own playable example against work/check.mjs.
  const example = {id: 'bell', title: 'The Bell at Ash Ford', mode: 'miles', map: {slot: ''}, trail: [{id: 'ash', name: 'Ash Ford', distance: 14, x: 74, y: 52}, {id: 'hill', name: 'Lantern Hill', distance: 8, x: 65, y: 39}],
    scenes: [{id: 'a', title: 'Three rings', stop: 'ash', setup: 'The bell rings again.', options: [{label: 'Take the skiff', to: 'b', morale: 1}, {label: 'Climb the ridge', to: 'c', morale: 0}]}, {id: 'b', title: 'The ferryman', stop: 'ash', setup: 'He gives you his bell.', options: []}, {id: 'c', title: 'High water', stop: 'hill', setup: 'The dock breaks loose.', options: []}]};
  await build('example/miles', example);
  execFileSync(process.execPath, ['work/check.mjs', path.join(root, 'example')], {stdio: 'inherit'});

  // Story trail with towns, shops and forks, against work/verify-events.mjs.
  const town = (id, name, x, more = {}) => ({id, name, x, y: 50, ...more});
  const roads = [['t1', 't2', 7], ['t2', 't3', 10], ['t1', 't3', 10]].map(([from, to, m], i) => ({id: 'r' + i, from, to, miles: m, road: 'Road'}));
  const trail = {id: 'trail-check', title: 'Trail check', mode: 'independent', map: {slot: ''}, trail: [town('t1', 'Town 1', 20), town('t2', 'Ash Ford', 50, {arrival: 'Ring the bell', shopItem: 'ItemCoffee', price: 3}), town('t3', 'Town 3', 80)], routes: roads};
  const t = await build('independent-check', trail);
  execFileSync(process.execPath, ['work/verify-events.mjs', t.dir], {stdio: 'inherit'});
  const inde = await build('independent', {...demo, id: 'journey-demo-trail', mode: 'independent', scenes: []});
  save = {};
  const legs = [[0], [10], [21], [30], [42]].map(([m]) => morning(inde.sd, inde.strings, save, {miles: m}));
  assert.deepEqual(legs.map(x => x.map(p => p.number)), [[1000, 1, 501], [], [2, 502], [], [3, 503]]);
  const pageName = n => n === 1000 ? 'Join the trail' : n > 500 ? 'Leaving ' + demo.trail[n - 501].name : 'Arriving at ' + demo.trail[n - 1].name;
  expectFile('independent', {story: legs.flat().map(p => pageName(p.number) + '|' + p.number + '|*').join(';'), storyend: save.SearchCount, storydays: 14, storymulti: 1, storymiles: 'Arriving at Old Mill|20;Arriving at Lookout Hill|40'});
  console.log('independent: invitation, arrivals and departures over', legs.length, 'mornings');

  // Next to a campaign with scenes: one quest, the campaign's switch first, the journey for other runs.
  await stage({...demo, id: 'journey-demo'});
  const camp = await stage(prepareCampaign(load('work/campaign-story-demo.json')));
  assert.deepEqual([camp.staged, camp.campaigns.length], ['journey-demo', 1]);
  const both = await api('/api/build-mod', {});
  assert(both.ok, both.error);
  const dir = unpack(both.outPak, path.join(root, 'both')), sd = checkQuest(dir), strings = texts(dir);
  save = {};
  assert.deepEqual([0, 1, 2, 3].map(() => morning(sd, strings, save).map(title)), [...demo.scenes.map(s => [s.title]), []]);
  const own = morning(sd, strings, {}, {scenario: both.nativeMap.campaigns[0].scenario});
  assert.equal(own.length, 1); assert(!demo.scenes.some(s => own[0].text.includes(s.title)), 'campaign runs play the campaign scenes');
  await api('/api/studio-projects', {action: 'unstage', id: camp.campaigns[0], profile: 'Default'});
  console.log('journey and campaign scenes share quest ' + QUEST);

  // Two database packs cannot be stacked: refused, with the installed pack named.
  const other = path.join(root, 'other'); fs.mkdirSync(path.dirname(path.join(other, DB)), {recursive: true});
  fs.copyFileSync(path.join('cache/extracted', DB), path.join(other, DB));
  execFileSync('tools/repak.exe', ['pack', '--version', 'V11', other, path.join(mods, 'Other_P.pak')], {stdio: 'ignore'});
  const refused = await api('/api/build-mod', {});
  assert(!refused.ok && /^Journey database conflict with Other_P\.pak/.test(refused.error), JSON.stringify(refused));
  fs.rmSync(path.join(mods, 'Other_P.pak'));
  console.log('refused next to another database pack:', refused.error);

  if (keep) {
    // Control: the daily journey exactly as built, except that the quest is S01_Winter again.
    const w = path.join(root, 'daily-winter'), old = load(path.join(daily.dir, EVENT));
    fs.cpSync(daily.dir, w, {recursive: true}); fs.rmSync(path.join(w, DB));
    const back = (k, v) => Array.isArray(v) && v[0] === 'GetQuestValue' && v[1] === QUEST ? [v[0], 'S01_Winter', v[2]] : v;
    old.Quest = 'S01_Winter'; const first = old.StartNode; old.StartNode = old.Nodes[first].Next; delete old.Nodes[first];
    fs.writeFileSync(path.join(w, EVENT), JSON.stringify(old, back, 2));
    execFileSync('tools/repak.exe', ['pack', '--version', 'V11', w, path.join(root, 'daily-winter.pak')], {stdio: 'ignore'});
    expectFile('daily-winter', {story, storynone: 'journey on quest S01_Winter', storydays: 6});
    fs.mkdirSync(path.dirname(path.join(root, 'stock', TABLE)), {recursive: true});
    fs.copyFileSync(path.join('cache/extracted', TABLE), path.join(root, 'stock', TABLE));
    execFileSync('tools/repak.exe', ['pack', '--version', 'V11', path.join(root, 'stock'), path.join(root, 'stock.pak')], {stdio: 'ignore'});
    expectFile('stock', {story, storynone: 'unmodified trail', storydays: 7});
    console.log('kept', path.relative('.', root));
  }
  console.log('journey server test passed');
} catch (e) { console.error(e); process.exitCode = 1; }
finally {
  server.kill();
  await new Promise(r => server.exitCode !== null || server.signalCode ? r() : server.once('exit', r));
  if (!keep || process.exitCode) fs.rmSync(root, {recursive: true, force: true, maxRetries: 5, retryDelay: 200});
}
