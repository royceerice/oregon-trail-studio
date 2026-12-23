// Story scenes for native campaigns (project mode "campaign"): the same scenes, acts and choices as a
// scene journey (journeys.mjs), played on the morning event in that campaign's runs only.
//
// The scenes are added to Trigger/E_StartDay (Globals.StartDayEvent) behind a switch on the campaign's
// own ScenarioType, put first after the stock gate (IfElse#4): in a run of this campaign only its
// scenes are considered, and the morning event ends after them (a staged daily journey, family events
// and other campaigns' scenes do not play there); in any other run the switch passes on to whatever
// was there before. Progress uses the same quest slot as journeys (save-state.mjs journeySlot):
// 0 is the opening scene, every other scene and "finished" a hash of the project and scene ids, so
// saves keep their place when scenes are added or edited.
//
// A scene that comes right away (scene.now) follows on the same morning: the choice before it saves that it is
// next, as always, and then goes on to its page. After quitting in between it plays on the next morning.
// A scene's place (scene.stop, a campaign town) holds it back until the party has reached that town:
// it is at that town or any town after it, or on a road leaving one of them (IsLocationCurrent /
// IsRoute on the keys compileCampaign gave them). Scenes with no place play on the next morning.
// The text shown is the town name, title and narration on separate lines, as for journeys. A scene
// without choices is a menu with one "Continue" (that form was seen drawn in the lab; a DisplayPage on
// the morning event was not, though that run could not tell the page from the lab's hidden screen).
//
// A traveler of the fixed party can have a scene for when they have died (party[i].death). It is asked first,
// every morning: once, in place of the scene that was due, and never after the story is over. Which deaths the
// story has answered is remembered like a fact, by the hash of '#dead' and the place in the party.
//
// Each scene also sets the morning event's local StudioCampaignScene to its number (1 = first scene in
// the project), which has no effect in game; the lab probe reads it (work/campaign-sim.lua, story phase).
// Strings go to ST_Events.csv with keys Camp<hash>_<n>, after the highest Order already there
// (from 190001). Node ids continue after the highest in the file (from 30000). Chains onto a staged
// E_StartDay.json / ST_Events.csv (a journey, the family quest or an earlier campaign).
// compileCampaignStory(project, stage, cache, camp) -> null (no scenes) | {files, scenes, switch}
// With stage null it only checks the scenes (used when staging).
// installStoryQuest(stage, cache) must run once after all of them (and after isolateState and
// installFamilyQuest), see below.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {validate} from './journeys.mjs';
import {journeySlot, storageQuest} from './save-state.mjs';
import {UNIVERSAL_EVENT_TAGS} from './relationships.mjs';
import {choiceCompiler, weatherNodes, personIs, factVariable, all, FACT} from './scene-effects.mjs';
import {stageCompiler, staged} from './stage-nodes.mjs';
import {afterDeath, targets} from './public/scene-rules.mjs';
import {USE_EVENT} from './own-items.mjs';

export const EVENT = 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json';
export const DBFILE = 'TheOregonTrail/Content/DB/GameDB.json';
export const STORY_QUEST = 'ZZStudioStory';
export const TABLE = 'TheOregonTrail/Content/StringTables/Events/ST_Events.csv';
const hash = x => createHash('sha256').update(x).digest('hex').slice(0, 12);

// Balanced Or of conditions (the event system's Or takes two).
function any(list) {
  if (list.length === 1) return list[0];
  const mid = list.length >> 1;
  return ['Or', any(list.slice(0, mid)), any(list.slice(mid))];
}

// Towns at or after `town` along the campaign's roads, and the roads leaving them.
export function downstream(project, town) {
  const towns = [town], seen = new Set(towns), roads = [];
  for (let i = 0; i < towns.length; i++) for (const r of project.routes) if (r.from === towns[i]) {
    roads.push(r);
    if (!seen.has(r.to)) { seen.add(r.to); towns.push(r.to); }
  }
  return {towns, roads};
}

// Appends rows to tables of GameDB.json's text; no row is changed or reordered.
function appendRows(raw, original, added) {
  for (const [table, rows] of Object.entries(added)) {
    const head = '\n  "' + table + '" : {', i = raw.indexOf(head), end = raw.indexOf('\n  }', i);
    assert(i >= 0 && i === raw.lastIndexOf(head) && end > i, 'GameDB.json has no single ' + table + ' table.');
    for (const key in rows) assert(!Object.hasOwn(original[table], key), 'GameDB.json already has ' + table + ' ' + key + '.');
    raw = raw.slice(0, end) + ',\n' + JSON.stringify(rows).slice(1, -1) + raw.slice(end);
  }
  const check = JSON.parse(raw);
  for (const [table, rows] of Object.entries(added)) {
    assert.deepEqual(check[table], {...original[table], ...rows});
    assert.deepEqual(Object.keys(check[table]).slice(0, Object.keys(original[table]).length), Object.keys(original[table]));
  }
  return raw;
}

// Things stories remember (scene-effects.mjs) are variables of the morning event's quest, whichever
// that is by now (the story quest or the family quest). Run last, after both are installed. Returns
// how many were added.
export function registerFacts(root) {
  const daily = path.join(root, EVENT);
  if (!fs.existsSync(daily)) return 0;
  const sd = JSON.parse(fs.readFileSync(daily, 'utf8')), used = new Set();
  JSON.stringify(sd.Nodes, (k, v) => { if (typeof v === 'string' && FACT.test(v)) used.add(v); return v; });
  // Using a story's own item can be remembered too (own-items.mjs). Those events are not part of the
  // quest, so they name it, and only now is it known which quest that is.
  const dir = path.join(root, path.dirname(DBFILE), '..', 'Events'), uses = [];
  for (const f of fs.readdirSync(dir).filter(f => USE_EVENT.test(f))) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8'), found = [...text.matchAll(/"(StudioFact[0-9a-f]{12})"/g)].map(m => m[1]);
    if (found.length) { for (const v of found) used.add(v); uses.push([path.join(dir, f), text]); }
  }
  if (!used.size) return 0;
  const file = path.join(root, DBFILE);
  assert(sd.Quest !== storageQuest && fs.existsSync(file), 'Remembered facts need the story quest.');
  for (const [f, text] of uses) fs.writeFileSync(f, text.split(JSON.stringify(storageQuest)).join(JSON.stringify(sd.Quest)));
  const raw = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, appendRows(raw, JSON.parse(raw), {QuestVariables: Object.fromEntries([...used].sort().map(v => [sd.Quest + '#' + v, {}]))}));
  return used.size;
}

// The morning event as a quest of its own. An event with a Quest runs only while that quest is
// active, and S01_Winter (where save-state.mjs keeps progress) is started only by Winter Migration
// (QuestStartEvents S01_Winter#Scenario/E_S1_Winter_Scenario): found in the lab, where no morning page
// of a S01_Winter morning event ever showed, even one put first. So, as family-quest.mjs does for the
// family quest, the staged morning event gets a quest started by the morning event itself
// (QuestStartEvents ZZStudioStory#Trigger/E_StartDay), re-armed every morning (EnableQuestEvent), with
// S01_Winter's variable names; its GetQuestValue reads follow. The quest, its start event and
// variables are appended to GameDB.json (no row changed or reordered). When the family quest is
// staged it has already done this with its own quest (sd.Quest is then not S01_Winter): nothing to do.
// Scene journeys (journeys.mjs) and story trails (trail-events.mjs) use the same morning event and
// need the same: server.mjs runs this for every build that stages the event.
// Returns true when it changed the stage.
export function installStoryQuest(root, cache) {
  const daily = path.join(root, EVENT);
  if (!fs.existsSync(daily)) return false;
  const sd = JSON.parse(fs.readFileSync(daily, 'utf8'));
  if (sd.Quest !== storageQuest) return false;
  const file = path.join(root, DBFILE);
  let raw = fs.readFileSync(fs.existsSync(file) ? file : path.join(cache, DBFILE), 'utf8');
  const original = JSON.parse(raw);
  const names = Object.keys(original.QuestVariables).filter(k => k.startsWith(storageQuest + '#')).map(k => k.split('#')[1]);
  assert(names.includes(journeySlot), 'Unsupported game version: no ' + storageQuest + '#' + journeySlot);
  const added = {
    Quests: {[STORY_QUEST]: {DisplayAsQuest: 0}},
    QuestStartEvents: {[STORY_QUEST + '#Trigger/E_StartDay']: {}},
    QuestVariables: Object.fromEntries(names.map(k => [STORY_QUEST + '#' + k, {}])),
  };
  raw = appendRows(raw, original, added);
  sd.Quest = STORY_QUEST;
  const start = 'EnableQuestEvent#18001';
  assert(!sd.Nodes[start], 'Event node conflict ' + start);
  sd.Nodes[start] = {EditorPosition: [0, 0], NextEvent: 'Trigger/E_StartDay', Next: sd.StartNode};
  sd.StartNode = start;
  const rewrite = (k, v) => Array.isArray(v) && v[0] === 'GetQuestValue' && v[1] === storageQuest ? [v[0], STORY_QUEST, v[2]] : v;
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, raw);
  fs.writeFileSync(daily, JSON.stringify(sd, rewrite, 2));
  return true;
}

export function compileCampaignStory(project, stage, cache, camp) {
  const scenes = project.scenes || [];
  if (!scenes.length) return null;
  validate(project);
  const townIds = new Set(project.trail.map(t => t.id));
  for (const s of scenes) assert(!s.stop || townIds.has(s.stop), 'Scene ' + (s.title || s.id) + ' happens at a town that is not in this campaign.');
  if (!stage) return {files: [], scenes: scenes.length};

  const read = file => fs.readFileSync(path.join(fs.existsSync(path.join(stage, file)) ? stage : cache, file), 'utf8');
  const sd = JSON.parse(read(EVENT)), csv = read(TABLE);
  sd.Tags = UNIVERSAL_EVENT_TAGS;
  sd.Quest ||= storageQuest;
  sd.DefaultStringTablePrefix = '';
  sd.Locals = {...sd.Locals, StudioCampaignScene: 0};
  const gate = sd.Nodes['IfElse#4'];
  assert(gate && JSON.stringify(gate.Condition) === JSON.stringify(['Not', ['IsScenarioType', 'S_Kaboom']]), 'Unexpected daily event layout.');

  const key = 'Camp' + hash(project.id);
  assert(!csv.includes('\n' + key + '_'), 'Campaign story strings already staged for ' + project.title);
  // Orders after the highest already in the table; node ids after the highest in the event.
  let order = Math.max(190001, ...csv.split(/\r?\n/).slice(1).map(l => +l.split(',').at(-3)).filter(Number.isSafeInteger).map(n => n + 1));
  let n = Math.max(30000, ...Object.keys(sd.Nodes).map(k => +k.split('#')[1]).filter(Number.isSafeInteger).map(x => x + 1));
  const rows = [];
  const str = t => {
    const k = key + '_' + rows.length;
    rows.push(k + ',"' + String(t).replace(/"/g, '""') + '",,,,,,' + order++ + ',BASE,');
    return k; // a plain key, as stock pages with no parameters have it
  };
  const node = (type, data) => {
    const id = type + '#' + n++;
    assert(!sd.Nodes[id], 'Event node conflict ' + id);
    sd.Nodes[id] = {EditorPosition: [0, 0], ...data};
    return id;
  };
  const stateFor = id => parseInt(hash(key + '_' + id).slice(0, 7), 16) + 100;
  const states = new Map(scenes.map((s, i) => [s.id, i ? stateFor(s.id) : 0]));
  assert.equal(new Set(states.values()).size, states.size, 'Conflicting scene keys.');
  const town = id => project.trail.find(t => t.id === id);
  const loc = id => { const k = camp.ids.get(id); assert(k, 'No key for town ' + id); return k; };
  const road = id => { const k = camp.routeIds.get(id); assert(k, 'No key for road ' + id); return k; };
  const reached = id => {
    const {towns, roads} = downstream(project, id);
    return any([...towns.map(t => ['IsLocationCurrent', loc(t)]), ...roads.map(r => ['IsRoute', road(r.id)])]);
  };
  // In this campaign's runs the morning ends after its scenes.
  const advance = (to, then) => node('SetQuestVariable', {QuestVariable: journeySlot, SetDataFunc: to ? states.get(to) : stateFor('finished'), ...(then ? {Next: then} : {})});
  // The first nodes of the scenes that come right away, named before they exist: any choice can lead to one.
  const entry = new Map(scenes.filter((s, i) => i && s.now).map(s => [s.id, 'SetLocal#' + n++]));
  // Stage directions (stage-nodes.mjs): a staged story clears the stage when its morning is over, and before a
  // scene that comes right away.
  const stagePlay = staged(project) ? stageCompiler({project, sd, node, str}) : null, tidy = stagePlay?.tidy();
  const clear = (s, then) => s.now ? stagePlay.hide(then, scenes.flatMap((x, i) => x.options.some(o => targets(o).includes(s.id)) ? [[x, i + 1]] : [])) : then;
  const option = choiceCompiler({project, sd, node, str, advance, resume: tidy ? {Next: tidy} : {}, enter: to => entry.get(to), items: camp.items});
  let next = {};
  for (const s of [...scenes].reverse()) {
    const Text = str([town(s.stop)?.name || s.location, s.title, s.setup].filter(Boolean).join('\n'));
    const page = s.options.length ? node('MenuSelect', {Text, MenuOptions: s.options.map((o, k) => option(o, scenes.indexOf(s) + 1, k))}) : node('MenuSelect', {Text, MenuOptions: [{EditorPosition: [0, 0], Text: str('Continue'), NextNode: advance('')}]});
    const state = ['Equal', ['GetQuestValue', storageQuest, journeySlot], states.get(s.id)];
    const first = {VariableName: 'StudioCampaignScene', Value: scenes.indexOf(s) + 1, Next: stagePlay ? weatherNodes(s, node, clear(s, stagePlay.play(s, scenes.indexOf(s) + 1, page))) : weatherNodes(s, node, page)};
    const mark = entry.get(s.id) || node('SetLocal', first);
    if (entry.has(s.id)) sd.Nodes[mark] = {EditorPosition: [0, 0], ...first};
    next = {Next: node('IfElse', {Condition: s.stop ? ['And', state, reached(s.stop)] : state, SuccessNext: mark, ...next})};
  }
  const scenesFrom = next.Next, slot = ['GetQuestValue', storageQuest, journeySlot];
  for (const {person, to} of afterDeath(project).reverse()) {
    const answered = factVariable(project.id, '#dead' + person);
    const go = node('SetQuestVariable', {QuestVariable: answered, SetDataFunc: 1, Next: advance(to, scenesFrom)});
    next = {Next: node('IfElse', {Condition: all([personIs(sd, person, 'dead'), ['Equal', ['GetQuestValue', storageQuest, answered], 0], ['Not', ['Equal', slot, stateFor('finished')]]]), SuccessNext: go, ...next})};
  }
  const sw = node('IfElse', {Condition: ['IsScenarioType', camp.scenario], SuccessNext: next.Next, ...(gate.SuccessNext ? {Next: gate.SuccessNext} : {})});
  gate.SuccessNext = sw;
  for (const [file, data] of [[EVENT, JSON.stringify(sd, null, 2)], [TABLE, csv + (csv.endsWith('\n') ? '' : '\r\n') + rows.join('\r\n') + '\r\n']]) {
    fs.mkdirSync(path.dirname(path.join(stage, file)), {recursive: true});
    fs.writeFileSync(path.join(stage, file), data);
  }
  return {files: [EVENT, TABLE], scenes: scenes.length, switch: sw, key};
}
