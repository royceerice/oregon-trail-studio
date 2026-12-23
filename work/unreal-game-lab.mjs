// Puts a minigame made in Unreal (work/unreal-games.mjs) into a copy of a finished staged trial, for the isolated lab:
//   node work/unreal-game-lab.mjs work/campaign-trial-X [proof]
// The story's morning event names the game's Blueprint (VisualScriptName) and calls it right before the first staged
// scene (CallScript). The scene can only come after the page's button was pressed: the probe looks for the page, takes a
// picture and presses it (expect gamepage, gamebutton, gamepress in work/campaign-sim.lua).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
process.chdir(path.join(import.meta.dirname, '..'));
const base = process.argv[2], game = process.argv[3] || 'proof', made = 'cache/unreal-games/' + game + '/TheOregonTrail';
const spec = JSON.parse(fs.readFileSync('unreal/games/' + game + '.json', 'utf8')), play = spec.play;
if (!fs.existsSync(made)) throw Error('Build the game first: node work/unreal-games.mjs ' + game);
const trial = fs.mkdtempSync('work/campaign-trial-'), stage = path.join(trial, 'stage');
fs.cpSync(path.join(base, 'stage'), stage, {recursive: true}); fs.cpSync(made, path.join(stage, 'TheOregonTrail'), {recursive: true});
const file = path.join(stage, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'), ev = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
if (ev.VisualScriptName) throw Error('The morning event already names ' + ev.VisualScriptName);
ev.VisualScriptName = play.blueprint;
const scene = Object.values(ev.Nodes).filter(v => v.VariableName === 'StudioCampaignScene' && v.Value > 2e9).sort((a, b) => a.Value - b.Value)[0];
ev.Nodes['CallScript#999999'] = {EditorPosition: [0, 0], FunctionName: play.function, Next: scene.Next}; scene.Next = 'CallScript#999999';
fs.writeFileSync(file, JSON.stringify(ev, null, 2));
execFileSync('tools/repak.exe', ['pack', '--version', 'V11', stage, path.join(trial, 'StudioCampaign_P.pak')]);
const expect = fs.readFileSync(path.join(base, 'campaign-expect.txt'), 'utf8').split(/\r?\n/).filter(l => l && !/^(story(days|save)|stage\w+|probeclass|game\w+)=/.test(l));
fs.writeFileSync(path.join(trial, 'campaign-expect.txt'), [...expect, 'storydays=1', 'stagemax=260', 'probeclass=' + play.blueprint + '_C', 'gamepage=' + play.page + '_C', 'gamebutton=' + play.button, 'gamepress=60', ''].join('\n'));
console.log(trial);
