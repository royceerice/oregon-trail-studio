// Lab proof that a story event can start a Blueprint that only our own pack brings, the way in for minigames made in
// Unreal: copies the game's BP_EventBase as /Game/Blueprints/Events/BP_StudioProof into a finished trial, names it in
// the morning event (VisualScriptName) and calls it before the first staged scene (CallScript EventContinue). The
// scene plays at once, because EventContinue tells the game to go on. With --hold the copy's EventEnd is emptied and called
// instead: a function that never tells the game to go on, so the scene must never come.
//   node work/native-campaign-lab.mjs work/stage-demo.json --no-wear, then: node work/script-hook-lab.mjs <trial> [--hold]
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {readPackage, writePackage, renameName} from '../map-asset.mjs';
process.chdir(path.join(import.meta.dirname, '..'));
const trial = process.argv[2], hold = process.argv.includes('--hold'), call = hold ? 'EventEnd' : 'EventContinue', pak = ['work', '../oregon-trail-modder/work'].map(d => d + '/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak').find(f => fs.existsSync(f));
const from = 'BP_EventBase', to = 'BP_StudioProof', dir = 'TheOregonTrail/Content/Blueprints/Events/', src = path.join(trial, 'script-source'), stage = path.join(trial, 'stage');
execFileSync('tools/repak.exe', ['unpack', '-q', '-f', '-o', src, '-i', dir + from + '.*', pak]);
const p = readPackage(path.join(src, dir + from + '.uasset'), path.join(src, dir + from + '.uexp'));
for (const n of p.names.filter(n => n.includes(from))) renameName(p, n, n.replace(from, to));
if (hold) { // the bytecode of EventEnd (18 bytes in memory, 14 in the file) becomes: return nothing, end
  const e = p.exports.find(e => e.name === 'EventEnd' && p.className(e) === 'Function'), d = p.data(e), i = d.indexOf(Buffer.from('120000000e00000046', 'hex'));
  if (i < 0) throw Error('EventEnd looks different');
  e.data = Buffer.concat([d.subarray(0, i), Buffer.from('0300000003000000040b53', 'hex'), d.subarray(i + 8 + 14)]);
}
const out = writePackage(p); fs.mkdirSync(path.join(stage, dir), {recursive: true});
fs.writeFileSync(path.join(stage, dir + to + '.uasset'), out.uasset); fs.writeFileSync(path.join(stage, dir + to + '.uexp'), out.uexp);
const file = path.join(stage, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'), ev = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
ev.VisualScriptName = to;
const scene = Object.entries(ev.Nodes).filter(([k, v]) => k.startsWith('SetLocal#') && v.VariableName === 'StudioCampaignScene' && v.Value > 2e9).sort((a, b) => a[1].Value - b[1].Value)[0][1];
ev.Nodes['CallScript#999999'] = {EditorPosition: [0, 0], FunctionName: call, Next: scene.Next}; scene.Next = 'CallScript#999999';
fs.writeFileSync(file, JSON.stringify(ev, null, 2));
fs.rmSync(path.join(trial, 'StudioCampaign_P.pak')); execFileSync('tools/repak.exe', ['pack', '--version', 'V11', stage, path.join(trial, 'StudioCampaign_P.pak')]);
fs.appendFileSync(path.join(trial, 'campaign-expect.txt'), 'probeclass=' + to + '_C\n');
console.log('names', p.names.filter(n => n.includes(to)).join(' ')); console.log('calls', call, 'before scene', scene.Value - 2e9);
