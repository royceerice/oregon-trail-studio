// What a story knows about who is alive, dead or away, in the real game (isolated lab, never the live install),
// with work/deaths-demo.json:
//   away      a normal play: Ellen goes ahead and is away when the story asks about her
//   rusty     goes on from the save of the first morning with Rusty dead, who has no scene for it
//   two       the same with Clark (the leader) and Ellen dead: each of their scenes comes, one a morning
// A dead traveler is written into the save the way the game does it itself (docs/FINDINGS.md): health 0 and
// DeathStatChange. Everything else in the save stays letter for letter. After each run choices-verify.mjs compares
// every choice with the saves the game made. Every page is photographed (greyed-out choices): shots-<name>.
//   node work/deaths-lab.mjs [trial folder of an earlier build] [away|rusty|two]     about two minutes a run
// One lab run at a time: look for before-campaign.pack in the lab folder first (test-campaign.ps1 does too).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
let lab = 'work/native-lab';
if (!fs.existsSync(lab)) lab = path.join(path.dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir']).toString().trim()), 'work/native-lab');
assert(!fs.existsSync(path.join(lab, 'before-campaign.pack')), 'The lab is in use.');
let [trial, only] = process.argv.slice(2);
if (!trial) {
  // An id of its own for every build: the lab keeps saves of a campaign between runs.
  const own = {...JSON.parse(fs.readFileSync('work/deaths-demo.json', 'utf8')), id: 'deaths-' + Date.now().toString(36)}, file = 'work/trial/' + own.id + '.json';
  fs.mkdirSync('work/trial', {recursive: true}); fs.writeFileSync(file, JSON.stringify(own));
  trial = JSON.parse(execFileSync(process.execPath, ['work/native-campaign-lab.mjs', file, '--db-only']).toString().match(/\{[^]*\}/)[0]).trial;
  fs.renameSync(file, path.join(trial, 'project.json'));
}
const demo = path.join(trial, 'project.json'), project = JSON.parse(fs.readFileSync(demo, 'utf8'));
const report = path.join(lab, 'campaign-report.txt'), expect = fs.readFileSync(path.join(trial, 'campaign-expect.txt'), 'utf8');
console.log(trial);

// scenes: the titles in the order they have to come. picks: scene title -> number of the choice, 1 without one.
function run(name, scenes, picks, before = '') {
  const file = path.join(trial, name + '-expect.txt'), saves = path.join(trial, name + '.saves'), shots = path.resolve(trial, 'shots-' + name);
  fs.mkdirSync(shots, {recursive: true});
  const story = scenes.map(t => { const i = project.scenes.findIndex(s => s.title === t); assert(i >= 0, t); return t + '|' + (i + 1) + '|*'; }).join(';');
  fs.writeFileSync(file, expect.replace(/^story=.*$/m, 'story=' + story).trimEnd() + '\npicks=' + Object.entries(picks).map(([t, k]) => t + ':' + k).join(';') + '\n' + (before ? 'loadsave=1\n' : ''));
  if (before) fs.writeFileSync(report + '.save', before);
  const game = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'work/test-campaign.ps1', '-Pack', path.join(trial, 'StudioCampaign_P.pak'), '-Expect', file, '-Phases', 'story', '-Seconds', '240', '-Offscreen', '-ShotDir', shots.replaceAll('\\', '/')], {encoding: 'utf8'});
  fs.writeFileSync(path.join(trial, name + '.log'), game.stdout + game.stderr);
  fs.writeFileSync(saves, (before ? 'save ' + before.replace(/\r?\n/g, ' ') + '\n' : '') + fs.readFileSync(report + '.saves', 'utf8'));
  const failed = [...(game.stdout + game.stderr).matchAll(/^(FAIL .*|error .*|FAILED:[^]*?)$/gm)].map(m => m[0]);
  console.log(`\n===== ${name}: the game run ${game.status || failed.length ? 'did NOT pass ' + failed.join(' / ') : 'passed'} (${path.join(trial, name + '.log')})`);
  const check = spawnSync(process.execPath, ['work/choices-verify.mjs', demo, saves], {encoding: 'utf8'});
  console.log(check.stdout + check.stderr);
  if (game.status || failed.length || check.status) process.exitCode = 1;
}
// The save with these travelers dead.
function dead(save, ...names) {
  for (const name of names) {
    const at = save.indexOf(`"Name": "${name}"`), health = save.indexOf('"Health": [', at); assert(at > 0 && health > at && save.lastIndexOf(`"Name": "${name}"`) === at, name + ' is in the save once');
    save = save.slice(0, health) + save.slice(health).replace(/^"Health": \[\s*[\d.]+/, '"Health": [0.0');
    save = save.slice(0, at) + save.slice(at).replace(/("SafeName": "[^"]*",)/, '$1 "DeathStatChange": "Dysentery",');
  }
  const people = Object.values(JSON.parse(save).TrailRun)[0].Characters;
  for (const c of people) assert.equal(c.Stats.Health[0] === 0 && c.DeathStatChange === 'Dysentery', names.includes(c.Name), c.Name);
  return save;
}

const wanted = name => !only || only === name;
if (wanted('away')) run('away', ['A head count', 'A short walk', 'Who is here', 'Six o’clock', 'Where it ends'], {'A head count': 3, 'Who is here': 2});
if (['rusty', 'two'].some(wanted)) {
  const lines = fs.readFileSync(path.join(trial, 'away.saves'), 'utf8').split('\n'), first = lines.slice(0, lines.findIndex(l => l.startsWith('page '))).findLast(l => l.startsWith('save '))?.slice(5);
  assert(first, 'The run "away" left no save of the first morning.');
  const kept = fs.existsSync(report + '.save') ? fs.readFileSync(report + '.save') : null; // another test's save, put back below
  try {
    if (wanted('rusty')) run('rusty', ['A head count', 'A short walk', 'Who is here', 'Where it ends'], {'A head count': 3, 'Who is here': 4}, dead(first, 'Rusty'));
    if (wanted('two')) run('two', ['Without Clark', 'Without Ellen', 'Who is here', 'Six o’clock', 'Where it ends'], {'Who is here': 3, 'Six o’clock': 2}, dead(first, 'Clark', 'Ellen'));
  } finally { if (kept) fs.writeFileSync(report + '.save', kept); }
}
