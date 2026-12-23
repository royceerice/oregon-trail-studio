// Photographs the game's road and town looks in the isolated lab, for the previews in the campaign editor.
//
//   node work/scenery-tour.mjs            the next batch of looks without a picture
//   node work/scenery-tour.mjs Desert CT_LakeTahoe ...   these looks (again)
//   options: --batch N (towns in one lab run, default 8)   --list (what is missing)   --keep (leave the trial folder)
//            --miles N (length of the roads)   --steps 0.25,0.5 (where along a road to take frames; the last one counts)
//            --clock N (how much faster the game's clock runs between frames, default 6)
//            --empty (without the party and its wagon, for the stage editor: pictures go to cache/scenery/empty)
//            --wear (let the wagon wear out; without it the roads cause no wear, see native-campaign-lab.mjs)
//
// One lab run at a time: do not start this while another lab test runs. Each batch is a campaign without maps
// or story whose towns and roads each have another look. The probe (work/campaign-sim.lua, tour=1) takes a frame
// without the HUD in every town and on every road. Pictures go to cache/scenery/<road|town>-<look>.jpg.
// They are pictures of the game: they stay on this computer and are never committed (cache/ is ignored).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ROADS, TOWNS} from '../scenery.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const args = process.argv.slice(2), opt = n => args.includes('--' + n);
const value = (n, usual) => args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : usual;
const size = +value('batch', 8), miles = +value('miles', 90), steps = value('steps', '0.88'), clock = +value('clock', 6);
const named = args.filter((a, i) => !a.startsWith('--') && !/^--(batch|miles|steps|clock)$/.test(args[i - 1] || ''));
const out = opt('empty') ? 'cache/scenery/empty' : 'cache/scenery', file = (kind, id) => path.join(out, kind + '-' + id + '.jpg');
fs.mkdirSync(out, {recursive: true});
for (const id of named) if (!Object.hasOwn(ROADS, id) && !Object.hasOwn(TOWNS, id)) throw Error('No such look: ' + id);
const wanted = (kind, list) => Object.keys(list).filter(id => named.length ? named.includes(id) : !fs.existsSync(file(kind, id)));
const roads = wanted('road', ROADS), towns = wanted('town', TOWNS);
console.log('missing: ' + towns.length + ' towns, ' + roads.length + ' roads');
if (opt('list')) { console.log(towns.join(' ') + '\n' + roads.join(' ')); process.exit(); }
if (!roads.length && !towns.length) process.exit();

// A chain of towns: the first ones wear the wanted town looks, the roads between them the wanted road looks.
// A road leaves a town the game itself joins it to, where there is one: other pairs may meet at different heights.
const db = JSON.parse(fs.readFileSync('cache/extracted/TheOregonTrail/Content/DB/GameDB.json', 'utf8'));
const lookOf = new Map(Object.entries(db.LocationVisuals).map(([k, v]) => [k.split('#')[0], v.VisualLink]));
const joined = new Set(Object.values(db.Routes).map(r => lookOf.get(r.Start) + '>' + r.DepartureVisualLink));
const T = new Set(towns), W = new Set(roads), chain = [];
for (const road of roads) { const t = [...T].find(t => joined.has(t + '>' + road)); if (t) { chain.push([t, road]); T.delete(t); W.delete(road); } }
for (const [t, w] of [[...T], [...W]].reduce((a, b) => Array.from({length: Math.max(a.length, b.length)}, (_, i) => [a[i], b[i]]))) chain.push([t, w]);
chain.length = Math.min(chain.length, size);
const some = chain.map(c => c[0]), way = chain.map(c => c[1]), n = chain.length;
const trail = Array.from({length: n + 1}, (_, i) => ({id: 't' + i, name: 'Stop ' + (i + 1), arrival: '', store: {type: 'none'}, scenery: some[i] || 'FortKearnyClearing', x: 5 + i * 90 / n, y: 50}));
const routes = Array.from({length: n}, (_, i) => ({id: 'r' + i, from: 't' + i, to: 't' + (i + 1), miles, road: 'Road ' + (i + 1), ...(way[i] ? {scenery: way[i]} : {})}));
const project = {
  id: 'studio-scenery-tour', mode: 'campaign', title: 'Scenery Tour', description: 'Photographs looks.', trail, routes, scenes: [],
  legs: [{id: 'leg', name: 'Tour', end: 't' + n, map: {towns: Object.fromEntries(trail.map(t => [t.id, {x: t.x, y: t.y}])), base: 'Leg1'}}],
  campaign: {start: 't0', finish: 't' + n, year: 1850, month: 'June', day: 10, hour: 8, money: 500, supplies: [{item: 'Flour', count: 400}, {item: 'ItemClothes', count: 8}], wagon: 'MurphyTypeWagon', oxen: 4,
    pace: 'Steady', ration: 'Filling', difficulty: 'Easy', store: '', party: [['Ada', 'F'], ['Ben', 'M'], ['Cora', 'F'], ['Dan', 'M']].map(([name, gender]) => ({name, gender, class: 'Banker', trait1: 'Wily', trait2: 'Brilliant'})), objective: 'See it all.', success: 'Seen.'},
};
const src = path.join('work', 'trial', 'scenery-tour.json');
fs.mkdirSync(path.dirname(src), {recursive: true});
fs.writeFileSync(src, JSON.stringify(project));
const built = JSON.parse(execFileSync('node', ['work/native-campaign-lab.mjs', src, '--db-only', ...(opt('wear') ? [] : ['--no-wear'])], {encoding: 'utf8'}).match(/\{\n[\s\S]*\}/)[0]);
fs.rmSync(src);
const expect = path.join(built.trial, 'tour-expect.txt'), shots = path.join(built.trial, 'shots');
fs.writeFileSync(expect, fs.readFileSync(path.join(built.trial, 'campaign-expect.txt'), 'utf8').trimEnd() + '\ntour=1\nnomap=1\nroadshots=' + steps + '\nclock=' + clock + '\n' + (opt('empty') ? 'empty=1\n' : ''));
const t0 = Date.now();
const run = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'work/test-campaign.ps1', '-Pack', built.pack, '-Expect', expect, '-Phases', 'story', '-Seconds', String(60 + n * (25 + Math.ceil(miles * 0.6))), '-Offscreen', '-ShotDir', shots], {encoding: 'utf8'});
const log = run.stdout + run.stderr;
fs.writeFileSync(path.join(built.trial, 'tour.log'), log);

// The k-th requested frame is the k-th picture.
const count = {town: 0, road: 0}; // the chain is travelled in order
const look = what => {
  const kind = what.match(/^(town|road) /)?.[1];
  if (kind === 'road') { if (what.split(' ')[2] === steps.split(',')[0]) count.road++; return {kind, id: way[count.road - 1]}; }
  return kind && {kind, id: some[count.town++]};
};
const asked = [...log.matchAll(/^requested frame (.*?)\r?$/gm)].map(m => look(m[1]));
const jobs = asked.map((l, i) => l?.id && fs.existsSync(path.join(shots, `story-${i + 1}.png`)) ? [path.resolve(shots, `story-${i + 1}.png`), path.resolve(file(l.kind, l.id))] : null).filter(Boolean);
// The world part of an off-screen frame has alpha 0: read the colours without it. 640 wide, JPEG.
const ps = `param($list)
Add-Type -AssemblyName System.Drawing
$enc=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq 'image/jpeg'}
$q=New-Object System.Drawing.Imaging.EncoderParameters 1;$q.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality),([long]82)
foreach($l in Get-Content -Encoding UTF8 $list){$a,$b=$l -split '\\|'
 $i=[System.Drawing.Bitmap]::FromFile($a);$r=New-Object System.Drawing.Rectangle 0,0,$i.Width,$i.Height
 $d=$i.LockBits($r,'ReadOnly','Format32bppRgb');$c=New-Object System.Drawing.Bitmap $i.Width,$i.Height,$d.Stride,([System.Drawing.Imaging.PixelFormat]::Format32bppRgb),$d.Scan0
 $o=New-Object System.Drawing.Bitmap 640,([int](640*$i.Height/$i.Width)),([System.Drawing.Imaging.PixelFormat]::Format24bppRgb);$g=[System.Drawing.Graphics]::FromImage($o);$g.InterpolationMode='HighQualityBicubic'
 $g.DrawImage($c,0,0,$o.Width,$o.Height);$g.Dispose();$o.Save($b,$enc,$q);$o.Dispose();$c.Dispose();$i.UnlockBits($d);$i.Dispose()}`;
if (jobs.length) {
  fs.writeFileSync(path.join(built.trial, 'jpg.ps1'), ps);
  fs.writeFileSync(path.join(built.trial, 'jpg.txt'), jobs.map(j => j.join('|')).join('\n') + '\n');
  execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(built.trial, 'jpg.ps1'), path.join(built.trial, 'jpg.txt')]);
}
const missed = [...some.map(id => ['town', id]), ...way.map(id => ['road', id])].filter(([k, id]) => id && !jobs.some(j => j[1] === path.resolve(file(k, id))));
console.log(`${jobs.length} pictures in ${Math.round((Date.now() - t0) / 1000)} s` + (missed.length ? '; not taken: ' + missed.map(m => m.join(' ')).join(', ') : ''));
for (const m of log.match(/^(FAIL|error).*$/gm) || []) console.log(m);
if (missed.length || opt('keep')) console.log('trial folder kept: ' + built.trial);
else fs.rmSync(built.trial, {recursive: true});
process.exitCode = missed.length ? 1 : 0;
