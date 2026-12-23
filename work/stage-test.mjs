// Checks of a scene's stage without the game: the rules (public/stage-rules.mjs), the camera against pixels measured
// in the game's frames, the timeline, the game's nodes (stage-nodes.mjs), the table of places (stage-assets.mjs) and
// the poses read from the game's files (stage-sprites.mjs).
//   node work/stage-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as R from '../public/stage-rules.mjs';
import {compileCampaign} from '../native-campaign.mjs';
import {compileCampaignAssets} from '../native-campaign-assets.mjs';
import {compileCampaignStory} from '../campaign-story.mjs';
import {addPlaceRows, PLACE_TABLE} from '../stage-assets.mjs';
import {characterPoses, poseFrames} from '../stage-sprites.mjs';
import {readPackage, dataTableRows, simplify} from '../map-asset.mjs';
import {prepareCampaign} from './lab-expect.mjs';
process.chdir(path.join(import.meta.dirname, '..'));

const cache = 'cache/extracted', pak = ['work', '../oregon-trail-modder/work'].map(d => d + '/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak').find(f => fs.existsSync(f));
const read = () => { const p = {story: [], ...JSON.parse(fs.readFileSync('work/stage-demo.json', 'utf8'))}; prepareCampaign(p); return p; };

// ---- the camera: where people stood in 800 pixel wide frames of the game
{
  const l = R.lens(R.VIEWS.road);
  for (const [x, y, px] of [[275, -10, 467], [50, -10, 513], [700, 100, 385], [900, 100, 347], [1250, 100, 283], [1100, 250, 315], [550, -100, 412]])
    assert(Math.abs(R.project(l, x, y).x * 800 - px) <= 2.5, 'place ' + x + ',' + y);
  // and in a 1280 wide frame of the closer camera: the farmer at 700, -100 and the wagon
  assert(Math.abs(R.project(R.lens(R.VIEWS.near), 700, -100).x * 1280 - 496.5) < 4);
  for (const v of Object.values(R.VIEWS)) for (const [x, y] of [[700, -200], [1500, 200], [-300, -500]]) {
    const q = R.project(R.lens(v), x, y), b = R.unproject(R.lens(v), q.x, q.y);
    assert(Math.abs(b.x - x) <= 10 && Math.abs(b.y - y) <= 10, v.name + ' ' + x + ',' + y + ' came back as ' + JSON.stringify(b));
  }
}
// ---- the rules
{
  const p = read(), s = p.scenes[0];
  for (const x of p.scenes) assert.deepEqual(R.stageProblems(p, x), []);
  assert.deepEqual(R.castProblems(p), []);
  const bad = (step, text) => assert.match(R.stageProblems(p, {stage: [step]}).join('|'), text, JSON.stringify(step));
  bad({do: 'say', who: 'mae', text: 'Hi'}, /step 1: Mae is not on the stage/);
  bad({do: 'say', who: 'p1', text: ' '}, /write what is said/);
  bad({do: 'say', who: 'p3', text: 'Hi'}, /choose who/); // a party of two
  bad({do: 'say', who: 'party', text: 'Hi'}, /only one person/);
  bad({do: 'enter', who: 'p1', at: {x: 1, y: 1}}, /travelers are always there/);
  bad({do: 'enter', who: 'mae', at: {x: 9000, y: 0}}, /choose where Mae stands/);
  bad({do: 'walk', who: 'p1', to: '#x'}, /where to/);
  bad({do: 'fade', to: 'black'}, /left black/);
  bad({do: 'camera', view: 'constructor'}, /choose a view/);
  bad({do: 'wait', time: 99}, /0 to 20 seconds/);
  bad({do: 'dance'}, /Unknown stage step/);
  assert.match(R.stageProblems(p, {stage: Array(41).fill({do: 'wait', time: 1})})[0], /at most 40/);
  assert.match(R.castProblems({cast: [{id: 'a', name: '', look: 'Dog'}]})[0], /Name everybody/);
  assert.match(R.castProblems({cast: [{id: 'p1', name: 'X', look: 'Dog'}]})[0], /ids/);
  // somebody leaves the cast, a traveler leaves the party
  const q = read(); R.castRemoved(q, 'mae'); assert(!q.scenes.some(x => (x.stage || []).some(d => d.who === 'mae')) && q.cast.length === 2);
  const t = [{stage: [{do: 'say', who: 'p1', text: 'a'}, {do: 'say', who: 'p3', text: 'b'}]}]; R.travelerRemoved(t, 1); assert.deepEqual(t[0].stage, [{do: 'say', who: 'p2', text: 'b'}]);
  assert.equal(R.stepText(s.stage[4], p), 'Mae: “Road is closed.”');
}
// ---- long lines: a bubble holds three lines, so they come as several, one after another
{
  const long = 'This one has more than one hundred and fifty letters, so it is cut into pieces. Whether all of it can be read is what we are here to find out, my friend.';
  for (const how of ['say', 'shout', 'think']) { const b = R.bubbles({text: long, how}); assert(b.length > 1); assert.equal(b.join(' '), long); assert(b.every(x => x.length <= 86), how + ' ' + JSON.stringify(b)); }
  assert.deepEqual(R.bubbles({text: 'Hi.'}), ['Hi.']); assert.equal(R.bubbles({text: ''}).length, 1);
  assert.equal(R.bubbles({text: 'x'.repeat(200)}).length, 1, 'one endless word stays one');
  assert.match(R.stageProblems(read(), {stage: [{do: 'say', who: 'p1', text: long, wait: false}]})[0], /takes \d bubbles/);
  const p = read(), l = R.timeline(p, {stage: [{do: 'say', who: 'p1', text: long, time: 6}]}), seen = new Set(); for (let t = 0.05; t < 6; t += 0.1) seen.add(R.moment(p, l.marks, t).people.p1.bubble.text);
  assert.equal([...seen].join(' '), long); assert.equal(l.length, 6);
}
// ---- the timeline
{
  const p = read(), s = p.scenes[0], l = R.timeline(p, s), step = k => l.marks.find(m => m.d.do === k), at = t => R.moment(p, l.marks, t);
  assert(step('camera').start === step('enter').start, 'without waiting, the next step starts together');
  const walk = l.marks[3], say = l.marks[4];
  assert(walk.end - walk.start > 4.5 && walk.end - walk.start < 4.8, 'from the left to 700 takes 4.7 seconds'); assert.equal(say.start, walk.end);
  const mid = at((walk.start + walk.end) / 2).people.mae; assert.equal(mid.pose, 'Walk'); assert.equal(mid.face, 'Right'); assert(mid.x < 3000 && mid.x > 700);
  assert.equal(at(say.start + .1).people.mae.bubble.text, 'Road is closed.'); assert(!at(say.end + .1).people.mae.bubble);
  assert.equal(at(1e9).people.p1.x, 520); assert.equal(at(1e9).people.p2.x, R.HOME.p2.x); assert(!at(1e9).people.p3, 'the party has two');
  const d = R.timeline(p, p.scenes[1]); assert.equal(R.moment(p, d.marks, 1).black, 1); assert.equal(R.moment(p, d.marks, 1e9).black, 0);
  const e = R.timeline(p, p.scenes[2]); assert.equal(R.moment(p, e.marks, 1e9).people.mae.shown, false); assert.equal(R.moment(p, e.marks, 1e9).people.p1.x, R.HOME.p1.x);
}
// ---- the game's nodes and the table of places
const trial = fs.mkdtempSync(path.join('work', 'trial', 'stage-test-'));
try {
  const build = (p, name) => { const stage = path.join(trial, name), camp = compileCampaign(p, stage, cache, path.join(trial, name + '-ids')); compileCampaignAssets(p, camp, stage, cache, {pak}); const story = compileCampaignStory(p, stage, cache, camp); return {stage, story}; };
  const p = read(), {stage} = build(p, 'a'), text = fs.readFileSync(path.join(stage, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'), 'utf8').replace(/^\uFEFF/, ''), N = JSON.parse(text).Nodes;
  const FIRE = R.placeName(R.propSpot(p.scenes[0].stage[0])); assert.equal(p.scenes[0].stage[0].prop, 'campfire'); assert.deepEqual(R.propSpot({do: 'prop', prop: 'horse', at: {x: 1, y: 2}}), {x: 1, y: 2});
  // the objects that are little levels: where they stood in 800 pixel wide frames, by the place asked for
  for (const [prop, v, x, px] of [['campfire', 'near', 520 + 245, 268], ['campfire', 'near', 1010 + 245, 117], ['sign', 'near', 550 + 645, 232], ['sign', 'near', 40 + 645, 337], ['well', 'near', 900 + 860, 72], ['well', 'near', 150 + 860, 245], ['gate', 'road', 1300 + 1055, 62], ['log', 'road', 700 + 1125, 165]]) {
    const at = R.propAt({do: 'prop', prop, at: {x, y: 0}}), q = R.project(R.lens(R.VIEWS[v]), at.x, at.y); assert(Math.abs(q.x * 800 - px) < 12, prop + ' ' + x + ': ' + (q.x * 800).toFixed(0) + ', seen at ' + px); }
  assert.match(R.stageProblems(p, {stage: [{do: 'effect', effect: 'fight', at: {x: 1, y: 1}}]})[0], /needs somebody/);
  const kinds = {}; for (const k in N) { const t = k.split('#')[0]; kinds[t] = (kinds[t] || 0) + 1; }
  const all = t => Object.entries(N).filter(([k]) => k.startsWith(t + '#')).map(x => x[1]);
  for (const [k, v] of Object.entries(N)) for (const f of ['Next', 'SuccessNext', 'FailureNext']) if (typeof v[f] === 'string') assert(N[v[f]], k + ' leads to the missing ' + v[f]);
  const mine = all('AddEventNPCInstant').filter(x => /^StudioActor/.test(x.VariableName)); assert.equal(mine.length, 4, 'one for every entrance');
  assert(mine.every(x => x.SpawnModel && ['Farmer_F', 'Trapper_M', 'Dog'].includes(x.Visual)));
  assert(all('DisplaySpeechBubble').some(x => x.Style === 'AngryLeft') && all('DisplaySpeechBubble').some(x => x.Style === 'NormalBigLeft'));
  assert(all('AddPropInstant').some(x => x.Visual === 'PropCampfire' && x.Position === FIRE));
  assert.equal(all('AddProp').length, 0, 'AddProp would let the wagon drive on');
  assert(all('RemoveProp').some(x => x.Position === FIRE), 'the next scene of the morning takes it away again');
  assert(all('SetUIState').filter(x => x.Type === 'FadeToBlack' && x.Duration === 10).length >= 2);
  const table = d => dataTableRows(readPackage(path.join(d, PLACE_TABLE + '.uasset'), path.join(d, PLACE_TABLE + '.uexp'))).rows.map(r => [r.name, Object.values(simplify(r.props))[0]]);
  const before = table(cache), after = table(stage);
  assert.deepEqual(after.slice(0, before.length), before, 'the game’s own places stay as they are');
  assert.deepEqual(new Map(after).get('StudioAtX700YM120P'), {x: 700, y: -120, z: 0});
  const wanted = new Set(R.stagePlaces(p).map(R.placeName)); assert.equal(after.length, before.length + wanted.size);
  for (const v of [...all('WalkTo'), ...all('SetCharacterMove'), ...mine]) if (/^StudioAt/.test(v.Position)) assert(wanted.has(v.Position));
  assert.equal(addPlaceRows(stage, R.stagePlaces(p)), null, 'a second story with the same places adds nothing');
  // a story without a stage touches neither the table nor the event's directions
  const q = read(); for (const s of q.scenes) delete s.stage; const b = build(q, 'b');
  assert(!fs.existsSync(path.join(b.stage, PLACE_TABLE + '.uexp')));
  assert(!/StudioActor|StudioStage/.test(fs.readFileSync(path.join(b.stage, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'), 'utf8')));
  const wrong = read(); wrong.cast[0].look = 'Nobody_F'; assert.throws(() => build(wrong, 'c'), /has no look Nobody_F for Mae/);
  const pose = read(); pose.scenes[0].stage.push({do: 'pose', who: 'dog', pose: 'Celebrate'}); assert.throws(() => build(pose, 'd'), /Biscuit has no pose/);
  const legs = read(); legs.scenes[0].stage.push({do: 'walk', who: 'dog', to: 'left'}); assert.throws(() => build(legs, 'e'), /Biscuit cannot walk/);
  console.log('stage nodes:', kinds.WalkTo, 'walks,', kinds.DisplaySpeechBubble, 'bubbles,', wanted.size, 'places');
} finally { fs.rmSync(trial, {recursive: true}); }
// ---- pictures
{
  const all = characterPoses(cache, pak); assert.equal(Object.keys(all).length, 154); assert(all.Farmer_F.Celebrate && all.Dog.Idle && !all.Dog.Walk);
  const f = poseFrames(all.Farmer_F.Walk, cache, pak); assert(f.frames.length >= 6 && f.fps === 8 && f.frames.every(x => x.u1 > x.u0 && x.v1 > x.v0 && x.top > x.bottom));
}
console.log('stage: all checks passed');
