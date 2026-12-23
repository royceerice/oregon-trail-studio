// Builds the minigames of unreal/games with Unreal Engine 4.27, without opening the editor:
//   node work/unreal-games.mjs [proof] [--only sync,build,make,cook]
// Copies unreal/OregonTrailGames into the owner's Unreal project, compiles the add-on when its source changed, makes the
// Blueprints from the game's text file, cooks them and puts what belongs into a pack in cache/unreal-games/<game>.
// The stand-ins for the game's own classes are never copied out.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
process.chdir(path.join(import.meta.dirname, '..'));
const args = process.argv.slice(2), onlyAt = args.indexOf('--only'), only = onlyAt < 0 ? null : args.splice(onlyAt, 2)[1].split(',');
const game = args[0] || 'proof', spec = ['.mjs', '.json'].map(e => path.resolve('unreal/games/' + game + e)).find(f => fs.existsSync(f)), source = path.resolve('unreal/OregonTrailGames');
const installed = 'C:/ProgramData/Epic/UnrealEngineLauncher/LauncherInstalled.dat';
const engine = process.env.UE427 || (fs.existsSync(installed) && JSON.parse(fs.readFileSync(installed, 'utf8')).InstallationList.find(e => e.AppName === 'UE_4.27')?.InstallLocation) || 'G:/offload games/UE_4.27';
if (!fs.existsSync(engine + '/Engine/Binaries/Win64/UE4Editor-Cmd.exe')) throw Error('Unreal Engine 4.27 not found. Set UE427 to its folder.');
const project = process.env.UE427_PROJECT || path.join(os.homedir(), 'Documents/Unreal Projects/OregonTrailGames'), uproject = path.join(project, 'OregonTrailGames.uproject');
const out = path.resolve('cache/unreal-games/' + game), editor = engine + '/Engine/Binaries/Win64/UE4Editor-Cmd.exe', quiet = ['-unattended', '-nullrhi', '-nosplash', '-nopause', '-stdout', '-FullStdOutLogOutput'];
const run = (name, file, a, good) => {
  if (only && !only.includes(name)) return;
  const t = Date.now(), r = spawnSync(file, a, {encoding: 'utf8', maxBuffer: 1 << 28}), log = path.join(out, name + '.txt');
  fs.mkdirSync(out, {recursive: true}); fs.writeFileSync(log, (r.stdout || '') + (r.stderr || ''));
  const ok = good ? good(r) : r.status === 0;
  console.log(name, ok ? 'ok' : 'FAILED (' + r.status + ')', Math.round((Date.now() - t) / 1000) + ' s', log);
  if (!ok) { console.log((r.stdout || '').split('\n').filter(l => /error|StudioForge:/i.test(l)).slice(0, 30).join('\n').slice(0, 6000)); process.exit(1); }
};
const data = spec.endsWith('.json') ? JSON.parse(fs.readFileSync(spec, 'utf8')) : (await import(pathToFileURL(spec))).default(out), mine = [...(data.textures || []), ...data.blueprints].map(b => b.path), all = [...(data.standins || []), ...data.blueprints];
if (!only || only.includes('sync')) { fs.cpSync(source, project, {recursive: true}); console.log('sync ok', project); }
run('build', engine + '/Engine/Binaries/DotNET/UnrealBuildTool.exe', ['OregonTrailGamesEditor', 'Win64', 'Development', '-Project=' + uproject, '-WaitMutex', '-NoHotReload']);
if (!only || only.includes('make')) {
  for (const b of [...(data.textures || []), ...all]) fs.rmSync(path.join(project, 'Content', b.path.replace('/Game/', '') + '.uasset'), {force: true});
  fs.mkdirSync(out, {recursive: true}); fs.writeFileSync(path.join(out, 'spec.json'), JSON.stringify({textures: data.textures, blueprints: all}, null, 1));
}
run('make', editor, [uproject, '-run=StudioForge', '-spec=' + path.join(out, 'spec.json').replaceAll('\\', '/'), ...quiet], r => /StudioForge: finished with 0 problems/.test(r.stdout));
const cooked = path.join(project, 'Saved/Cooked/WindowsNoEditor/OregonTrailGames/Content');
run('cook', editor, [uproject, '-run=Cook', '-TargetPlatform=WindowsNoEditor', '-Unversioned', ...mine.map(p => '-Package=' + p), ...quiet], () => mine.every(p => fs.existsSync(path.join(cooked, p.replace('/Game/', '') + '.uexp'))));
if (!only || only.includes('cook')) for (const p of mine) for (const ext of ['.uasset', '.uexp', '.ubulk']) {
  const rel = p.replace('/Game/', '') + ext, from = path.join(cooked, rel), to = path.join(out, 'TheOregonTrail/Content', rel);
  if (fs.existsSync(from)) { fs.mkdirSync(path.dirname(to), {recursive: true}); fs.copyFileSync(from, to); console.log(rel, fs.statSync(to).size); }
}
