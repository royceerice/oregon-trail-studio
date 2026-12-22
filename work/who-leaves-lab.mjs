// Naming who leaves and who comes back, in the real game (isolated lab, never the live install):
//   1. builds work/who-leaves-demo.json and plays it with the first choices: all three leave, Rusty is
//      sent away again while he is away, he comes back from the middle, then whoever left last, ...
//   2. takes the game's own save from the morning before "Rusty first", when all three are away, and goes
//      on from it in a fresh process with other choices.
// After each run choices-verify.mjs compares every step with the saves the game made.
//   node work/who-leaves-lab.mjs [trial folder of an earlier build]     about two to five minutes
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
let trial = process.argv[2];
if (!trial) {
  // An id of its own for every build: the lab keeps saves of a campaign between runs.
  const own = {...JSON.parse(fs.readFileSync('work/who-leaves-demo.json', 'utf8')), id: 'who-leaves-' + Date.now().toString(36)}, file = 'work/trial/' + own.id + '.json';
  fs.mkdirSync('work/trial', {recursive: true}); fs.writeFileSync(file, JSON.stringify(own));
  trial = JSON.parse(execFileSync(process.execPath, ['work/native-campaign-lab.mjs', file, '--db-only']).toString().match(/\{[^]*\}/)[0]).trial;
  fs.renameSync(file, path.join(trial, 'project.json'));
}
const demo = path.join(trial, 'project.json'), project = JSON.parse(fs.readFileSync(demo, 'utf8'));
const report = path.join(lab, 'campaign-report.txt'), expect = fs.readFileSync(path.join(trial, 'campaign-expect.txt'), 'utf8');
console.log(trial);

// The scenes met from `from` on when these choices are taken (scene title -> number of the choice).
const route = (from, picks) => { const out = []; for (let s = project.scenes[from]; s; s = project.scenes.find(x => x.id === s.options[(picks[s.title] || 1) - 1]?.to)) out.push(s.title + '|' + (project.scenes.indexOf(s) + 1) + '|*'); return out.join(';'); };
function run(name, from, picks, before = '') {
  const file = path.join(trial, name + '-expect.txt'), saves = path.join(trial, name + '.saves');
  fs.writeFileSync(file, expect.replace(/^story=.*$/m, 'story=' + route(from, picks)) + 'picks=' + Object.entries(picks).map(([t, k]) => t + ':' + k).join(';') + '\n' + (before ? 'loadsave=1\n' : ''));
  const game = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'work/test-campaign.ps1', '-Pack', path.join(trial, 'StudioCampaign_P.pak'), '-Expect', file, '-Phases', 'story', '-Seconds', '240'], {encoding: 'utf8'});
  fs.writeFileSync(path.join(trial, name + '.log'), game.stdout + game.stderr);
  fs.writeFileSync(saves, (before ? 'save ' + before + '\n' : '') + fs.readFileSync(report + '.saves', 'utf8'));
  const failed = [...(game.stdout + game.stderr).matchAll(/^(FAIL .*|error .*|FAILED:[^]*?)$/gm)].map(m => m[0]);
  console.log(`\n===== ${name}: the game run ${game.status || failed.length ? 'did NOT pass ' + failed.join(' / ') : 'passed'} (${path.join(trial, name + '.log')})`);
  const check = spawnSync(process.execPath, ['work/choices-verify.mjs', demo, saves], {encoding: 'utf8'});
  console.log(check.stdout + check.stderr);
  if (game.status || failed.length || check.status) process.exitCode = 1;
  return fs.readFileSync(saves, 'utf8').split('\n');
}

const lines = run('first', 0, {});
const page = lines.findIndex(l => l.startsWith('page 3 '));
const before = lines.slice(0, Math.max(0, page)).findLast(l => l.startsWith('save '))?.slice(5);
assert(before, 'No save before "Rusty first": the first run did not get that far.');
const kept = path.join(trial, 'lab-save-before.json');
if (fs.existsSync(report + '.save')) fs.copyFileSync(report + '.save', kept); // another test's save, put back below
fs.writeFileSync(report + '.save', before);
try { run('loaded', 2, {'Rusty first': 2, 'The song': 1}, before); }
finally { if (fs.existsSync(kept)) fs.copyFileSync(kept, report + '.save'); }
