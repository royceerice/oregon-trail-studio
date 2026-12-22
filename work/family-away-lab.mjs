// Families and somebody who is away, in the real game (isolated lab, never the live install). One pack of the real
// Studio build holds the family features and a small story: a traveler leaves, a morning passes without them, they come
// back, and one more morning follows. Every morning the test player opens the family menu
// and writes down who the event has in which place and which pairs it offers. Then this compares them with the saves
// the game made: everybody keeps their place, and exactly the pairs of the people who are here are offered.
//   node work/family-away-lab.mjs     about four minutes
// The main check needs no menu: a pair's numbers are first written on the first morning both are here. So as long as
// somebody is away from the first morning on, the saves hold the numbers of the other pairs only, each its own.
// campaign-verify.mjs expects all six pairs every day and complains: that is right here.
// One lab run at a time: look for before-campaign.pack in the lab folder first (test-campaign.ps1 does too).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {slots as records, keys, unpack, seed} from '../family-state.mjs';
import {DEFAULT_REL_CONFIG} from '../relationships.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
let lab = 'work/native-lab';
if (!fs.existsSync(lab)) lab = path.join(path.dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir']).toString().trim()), 'work/native-lab');
const inUse = () => fs.existsSync(path.join(lab, 'before-campaign.pack'));
assert(!inUse(), 'The lab is in use.');

const PLACE = 2; // the place in the party of the one who leaves
// The story: two scenes of work/choices-demo.json and two quiet mornings.
const demo = JSON.parse(fs.readFileSync('work/choices-demo.json', 'utf8')), scene = id => structuredClone(demo.scenes.find(s => s.id === id));
const quiet = (id, title, to) => ({id, title, location: 'Camp', setup: 'A quiet morning.', options: [{label: 'Go on', to, morale: 0}]});
const project = {...demo, title: 'Somebody is away', scenes: [scene('gone'), quiet('without', 'One fewer', 'back'), scene('back'), quiet('all', 'Everybody again', '')]};
project.id = 'family-away-' + Date.now().toString(36); // the lab keeps saves between runs
for (const o of project.scenes[0].options) o.to = 'without';
for (const o of project.scenes.find(s => s.id === 'back').options) for (const x of [o, o.chance]) if (x) x.to = 'all';

fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/family-away-')), work = path.resolve('work');
fs.mkdirSync(path.join(root, 'TheOregonTrail/Content/Paks/~mods'), {recursive: true});
const server = spawn(process.execPath, ['server.mjs'], {env: {...process.env, PORT: '3541', GAME_DIR: root, STUDIO_WORKSPACE: path.join(root, 'workspace')}, stdio: ['ignore', 'pipe', 'inherit']});
const api = async (p, body) => { const r = await (await fetch('http://localhost:3541' + p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})).json(); assert(r.ok, p + ': ' + r.error); return r; };
try {
  await new Promise((r, no) => { server.stdout.once('data', r); server.once('exit', () => no(Error('The test server did not start. Is port 3541 in use?'))); });
  await api('/api/relationships', {enabled: true, hubMode: 'always'});
  await api('/api/studio-projects', {...project, profile: 'Default', action: 'stage'});
  fs.copyFileSync((await api('/api/build-mod', {})).outPak, path.join(root, 'built.pak'));
} finally { server.kill(); }
// Two changes to the morning event of the lab's copy. The story sends away whoever PLACE names, not somebody by chance:
// only behind somebody in the middle could the others move up. And each of the game's groups is written down on its own.
{
  const stage = path.join(root, 'stage'), file = path.join(stage, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json');
  execFileSync('tools/repak.exe', ['unpack', '-q', '--output', stage, path.join(root, 'built.pak')]);
  const event = JSON.parse(fs.readFileSync(file, 'utf8')), chance = Object.values(event.Nodes).filter(n => n.VariableName === 'StudioGone' && n.Value?.[0] === 'SelectCharacterFromGroup');
  assert.equal(chance.length, 1, 'one node picks who leaves'); chance[0].Value = 1 << PLACE - 1;
  Object.assign(event.Locals, {ProbeAlive: ['GroupAlive'], ProbeDead: ['GroupDead'], ProbeAbandoned: ['GroupAbandoned']});
  fs.writeFileSync(file, JSON.stringify(event, null, 2));
  execFileSync('tools/repak.exe', ['pack', '--version', 'V11', stage, path.join(root, 'away.pak')]);
}
fs.writeFileSync(path.join(root, 'away.json'), JSON.stringify({project, picks: {}, quest: 'ZZStudioFamily'}, null, 1));
fs.writeFileSync(path.join(root, 'away-expect.txt'), ['scenario=S_OregonTrail', 'towns=', 'legs=', 'storystock=1', 'storyquest=ZZStudioFamily', 'familyhub=1', 'eventinfo=1', 'speed=4',
  'story=' + project.scenes.map((s, i) => s.title + '|' + (i + 1) + '|*').join(';'), 'storydays=' + (project.scenes.length + 5), 'storychoices=1', 'picks=', ''].join('\n'));

// The test player as committed, which leaves the family menu at once. Here it writes down the places, looks at the
// pairs and leaves from there. The game counts hidden options too: "More choices" is always the sixth of the first page
// (family-pages.mjs), and "Hit the trail" the second of the last one.
let sim = execFileSync('git', ['show', 'HEAD:work/campaign-sim.lua'], {maxBuffer: 1e8}).toString();
const put = (from, to) => { assert.equal(sim.split(from).length, 2, 'campaign-sim.lua has changed: ' + from); sim = sim.replace(from, () => to); };
// It knows the family menu by the numbers of pair 1-2. While 2 is away there are none, so it looks for those of 1-3.
put(`gm:GetEventVariable(FName("LifePair0"))>0`, `gm:GetEventVariable(FName("LifePair1"))>0`);
put(`    gm:SetMenuOption(text:find("Secret affair",1,true) and 3 or 2)\n`, `    local v={};for _,k in ipairs({"FamSlot0","FamSlot1","FamSlot2","FamSlot3","ProbeAlive","ProbeDead","ProbeAbandoned"}) do table.insert(v,k.."="..tostring(gm:GetEventVariable(FName(k)))) end
    log("family places day "..story.hubDay.." "..table.concat(v," "))
    gm:SetMenuOption(0)\n`);
put(`  if text:find("Hit the trail",1,true) and text:find("Family tree",1,true) then\n`, `  if text:find("More choices",1,true) or text:find("First page",1,true) then
   local page=gm:GetDaysTotal()..(text:find("First page",1,true) and " last" or " first")
   if story.pairPage~=page then story.pairPage=page;story.pairAge=0 end
   story.pairAge=story.pairAge+1
   if story.pairAge%20==5 then
    local pairs={}
    for part in (text.." / "):gmatch("(.-) / ") do if part:find(" & ",1,true) and not part:find("HUB",1,true) then table.insert(pairs,part) end end
    log("family pairs day "..page.." | "..(table.concat(pairs," | "):gsub("<[^>]*>","")))
    gm:SetMenuOption(page:find("last") and 1 or 5)
   end
   return
  end
  if text:find("Hit the trail",1,true) and text:find("Family tree",1,true) then\n`);
fs.writeFileSync(path.join(root, 'sim.lua'), sim);
fs.writeFileSync(path.join(root, 'run.ps1'), fs.readFileSync('work/test-campaign.ps1', 'utf8').replace('$PSScriptRoot/campaign-sim.lua', root + '/sim.lua').replaceAll('$PSScriptRoot', work));

const kept = path.join(lab, 'campaign-report.txt.family-save'), before = fs.existsSync(kept) ? fs.readFileSync(kept) : null; // another test's, put back below
assert(!inUse(), 'The lab is in use.');
const game = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(root, 'run.ps1'), '-Pack', path.join(root, 'away.pak'), '-Expect', path.join(root, 'away-expect.txt'), '-Phases', 'story', '-Seconds', '240'], {encoding: 'utf8'});
if (before) fs.writeFileSync(kept, before);
const log = game.stdout + game.stderr;
fs.writeFileSync(path.join(root, 'away.log'), log);
fs.copyFileSync(path.join(lab, 'campaign-report.txt.saves'), path.join(root, 'away.saves'));
console.log(path.join(root, 'away.log'));
assert(/^story chose 1 in Everybody again /m.test(log), 'The run did not get to the last scene.');

// Who is away, from the first save after the first choice.
const lines = fs.readFileSync(path.join(root, 'away.saves'), 'utf8').split('\n'), picked = lines.flatMap((l, i) => l.startsWith('pick ') ? [i] : []);
const party = at => { const s = lines.slice(at).find(l => l.startsWith('save ')); return s && Object.values(JSON.parse(s.slice(5)).TrailRun)[0].Characters.slice(0, 4).map(c => ({name: c.Name, away: c.AbandonState === 'Away'})); };
const people = party(picked[0]), gone = people.findIndex(c => c.away);
assert(gone === PLACE - 1 && people.filter(c => c.away).length === 1, 'one traveler left: ' + JSON.stringify(people));
const day = title => +log.match(new RegExp('^story page \\d+ ' + title + ' at .* day (\\d+) ', 'm'))?.[1];
const [left, back] = [day('An empty blanket'), day('A figure on the road')];
console.log(`${people.map(c => c.name).join(', ')}: ${people[gone].name}, number ${gone + 1}, left on day ${left} and came back on day ${back}`);
let seen = 0, wrong = 0;
const need = (ok, what) => { console.log((ok ? 'ok ' : 'WRONG ') + what); if (!ok) wrong++; };
{
  const wanted = keys.map(k => seed(DEFAULT_REL_CONFIG, k).bond), found = {away: new Set(), back: new Set()};
  for (const l of lines.slice(picked[0])) if (l.startsWith('save ')) {
    const run = Object.values(JSON.parse(l.slice(5)).TrailRun)[0], own = run.Quests.ZZStudioFamily.Variables;
    found[run.Characters[gone].AbandonState === 'Away' ? 'away' : 'back'].add(records.map((r, i) => own[r] ? keys[i].split('_').map(n => +n + 1).join('-') + ' bond ' + unpack(own[r]).bond : '').filter(Boolean).join(', '));
  }
  const list = who => keys.flatMap((k, i) => who && k.includes(String(gone)) ? [] : [k.split('_').map(n => +n + 1).join('-') + ' bond ' + wanted[i]]).join(', ');
  need([...found.away].join(' / ') === list(true), 'pairs written down while away: ' + [...found.away].join(' / '));
  need([...found.back].join(' / ') === list(false), 'pairs written down afterwards: ' + [...found.back].join(' / '));
}
for (const m of log.matchAll(/^family places day (\d+) (.*)$/gm)) {
  const d = +m[1], v = Object.fromEntries(m[2].split(' ').map(x => x.split('=')).map(([k, n]) => [k, +n])), away = d >= left && d < back;
  const slots = [0, 1, 2, 3].map(i => v['FamSlot' + i]), offered = [...new Set([...log.matchAll(new RegExp('^family pairs day ' + d + ' \\w+ \\|(.*)$', 'gm'))].flatMap(x => x[1].split(' | ').map(s => s.trim()).filter(Boolean)))].sort();
  const here = people.filter((_, i) => !(away && i === gone)).map(c => c.name), want = here.flatMap((a, i) => here.slice(i + 1).map(b => a + ' & ' + b)).sort();
  need(String(slots) === '1,2,4,8', `day ${d}, ${away ? people[gone].name + ' away' : 'everybody here'}: places ${slots}`);
  if (d > left && d < back) { seen++; need(v.ProbeAlive === 15 - (1 << gone) && v.ProbeDead === 0 && v.ProbeAbandoned === 1 << gone, `   groups: alive ${v.ProbeAlive}, dead ${v.ProbeDead}, abandoned ${v.ProbeAbandoned}`); }
  need(String(offered) === String(want), `day ${d}: pairs ${offered.join(', ') || 'none seen'}`);
}
need(seen > 0, 'a family menu was seen while somebody was away');
if (wrong) process.exitCode = 1;
