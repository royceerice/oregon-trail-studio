// Minigames in the real game (isolated lab, never the live install), with work/games-demo.json: a slot machine for
// $5, one for $100 until the money is gone, and one with free pulls. With --demo=hunt-demo two of the game's own
// hunts, one where the party is and one in the snow. The probe plays; choices-verify.mjs then checks
// every pull against the money, the dice and the text the game showed.
//   node work/games-lab.mjs [trial folder of an earlier build] [--demo=hunt-demo] [--rounds=40] [--name=slots] [--seconds=300] [--names] [--shots=99,0] [--look] [--gameplay=won,lost]
// With --demo=chase-demo the games made in Unreal (unreal/games); --gameplay says how the first, the second … ends.
// One lab run at a time: it stops when before-campaign.pack is in the lab folder (test-campaign.ps1 does too).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
let lab = 'work/native-lab';
if (!fs.existsSync(lab)) lab = path.join(path.dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir']).toString().trim()), 'work/native-lab');
const busy = () => { console.log('The lab is in use, nothing was played. Try again later.'); process.exit(3); };
if (fs.existsSync(path.join(lab, 'before-campaign.pack'))) busy();
const args = process.argv.slice(2), opt = (k, d) => args.find(a => a.startsWith('--' + k + '='))?.split('=')[1] || d;
let trial = args.find(a => !a.startsWith('--'));
if (!trial) {
  // An id of its own for every build: the lab keeps saves of a campaign between runs.
  const own = {...JSON.parse(fs.readFileSync(`work/${opt('demo', 'games-demo')}.json`, 'utf8')), id: 'games-' + Date.now().toString(36)}, file = 'work/trial/' + own.id + '.json';
  fs.mkdirSync('work/trial', {recursive: true}); fs.writeFileSync(file, JSON.stringify(own));
  trial = JSON.parse(execFileSync(process.execPath, ['work/native-campaign-lab.mjs', file, '--db-only']).toString().match(/\{[^]*\}/)[0]).trial;
  fs.renameSync(file, path.join(trial, 'project.json'));
}
const name = opt('name', 'slots'), demo = path.join(trial, 'project.json'), project = JSON.parse(fs.readFileSync(demo, 'utf8'));
const file = path.join(trial, name + '-expect.txt'), saves = path.join(trial, name + '.saves'), shots = path.resolve(trial, 'shots-' + name);
fs.mkdirSync(shots, {recursive: true});
fs.writeFileSync(file, fs.readFileSync(path.join(trial, 'campaign-expect.txt'), 'utf8').replace(/^story=.*$/m, 'story=' + project.scenes.map((s, i) => s.title + '|' + (i + 1) + '|*' + (s.now ? '|now' : '')).join(';')).trimEnd() + '\nrounds=' + opt('rounds', '40') + '\ngameplay=' + opt('gameplay', 'won') + '\n' + (args.includes('--names') ? 'huntnames=1\n' : '') + (args.includes('--look') ? 'huntlook=1\n' : '') + (opt('shots') ? 'huntshots=' + opt('shots') + '\n' : ''));
// --gameplay=keys: real key presses, sent to the window of the lab's own game (a hidden one: test-campaign.ps1 -Window; no pictures then).
if (/keys/.test(opt('gameplay', ''))) spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'work/lab-keys.ps1', '-Lab', lab, '-Seconds', opt('seconds', '300')], {stdio: ['ignore', fs.openSync(path.join(trial, name + '-keys.txt'), 'w'), 'inherit']});
const game = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'work/test-campaign.ps1', '-Pack', path.join(trial, 'StudioCampaign_P.pak'), '-Expect', file, '-Phases', 'story', '-Seconds', opt('seconds', '300'), ...[/keys/.test(opt('gameplay', '')) ? '-Window' : '-Offscreen'], '-ShotDir', shots.split('\\').join('/')], {encoding: 'utf8', maxBuffer: 1 << 28});
fs.writeFileSync(path.join(trial, name + '.log'), game.stdout + game.stderr);
// The trace in the lab belongs to somebody else when the runner refused to start.
if (/campaign test interrupted|in use by a Studio render/.test(game.stderr)) { console.log(trial + ' is built.'); busy(); }
fs.copyFileSync(path.join(lab, 'campaign-report.txt.saves'), saves);
const failed = [...(game.stdout + game.stderr).matchAll(/^(FAIL .*|error .*|FAILED:[^]*?)$/gm)].map(m => m[0]);
console.log(trial + ': the game run ' + (game.status || failed.length ? 'did NOT pass ' + failed.join(' / ') : 'passed'));
const check = spawnSync(process.execPath, ['work/choices-verify.mjs', demo, saves], {encoding: 'utf8'});
console.log(check.stdout + check.stderr);
if (game.status || failed.length || check.status) process.exitCode = 1;
