// Offline test of the story script importer (story-import.mjs): every script in docs/stories becomes a
// campaign project that passes campaignLegs, compileCampaign and compileCampaignStory (compiled for real
// into a throwaway folder, with the text of every scene in the string table), and can be played to an
// ending with the Story map's own rules. Then broken scripts, which must say what is wrong and in which scene.
//   node work/story-import-test.mjs [part of a file name | broken]
// Without an argument every script and the broken ones run as parts of their own, a few at a time.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {importStory, listScripts, readScript} from '../story-import.mjs';
import {startRoom} from './wagon-room.mjs';
import {campaignCatalog, campaignLegs, compileCampaign} from '../native-campaign.mjs';
import {compileCampaignStory, installStoryQuest, registerFacts, TABLE} from '../campaign-story.mjs';
import {validateCampaignArt, checkPinSpacing} from '../native-campaign-assets.mjs';
import * as R from '../public/scene-rules.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const cache = 'cache/extracted', folder = 'docs/stories', PLAYS = 3000, only = process.argv[2];
const read = f => fs.readFileSync(path.join(folder, f), 'utf8');
const files = fs.readdirSync(folder).filter(f => f.endsWith('.md') && f !== 'README.md');
if (!only) {
  assert.equal(files.length, 18);
  const parts = [...files, 'broken'], failed = [];
  await Promise.all(Array.from({length: Math.max(1, Math.min(4, os.availableParallelism() >> 1))}, async () => {
    for (let part; (part = parts.shift());) await new Promise(done => {
      const run = spawn(process.execPath, [fileURLToPath(import.meta.url), part]); let out = '';
      for (const s of [run.stdout, run.stderr]) s.on('data', d => { out += d; });
      run.on('close', code => { process.stdout.write(out); if (code) failed.push(part); done(); });
    });
  }));
  console.log(failed.length ? 'FAILED: ' + failed.join(', ') : 'story import test passed');
  process.exit(failed.length ? 1 : 0);
}
const game = campaignCatalog(cache).play, rows = JSON.parse(fs.readFileSync(path.join(cache, 'TheOregonTrail/Content/DB/GameDB.json'), 'utf8'));
fs.mkdirSync('work/trial', {recursive: true});
const root = fs.mkdtempSync(path.resolve('work/trial/import-'));
// The index promises how many chapters, scenes and choices each script has.
const index = new Map([...read('README.md').matchAll(/^\| \d+ \| \[[^\]]+\]\(([^)]+)\).*?\| (\d+) \| (\d+) \| (\d+) \|/gm)].map(m => [m[1], m.slice(2, 5).map(Number)]));
// The same dice in every run.
const additional = new Set([...read('README.md').split('## Additional scripts')[1].split('## How to read')[0].matchAll(/\]\(([^)]+\.md)\)/g)].map(m => m[1]));
let seed = 1971;
const rand = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 2147483648; };

try {
  assert.deepEqual([...index.keys()].sort(), [...files].sort(), 'every script is in the index');
  assert.deepEqual(listScripts(folder).map(s => s.file).sort(), [...files].sort());
  for (const file of files.filter(f => f.includes(only))) {
    const {ok, project: p, problems, notes} = importStory(read(file), {cache, file, id: 'import-test-' + file.slice(0, -3)});
    assert(ok, file + ': ' + problems.join('\n'));
    const count = [p.legs.length, p.scenes.length, p.scenes.reduce((n, s) => n + s.options.length, 0)];
    assert.deepEqual(count, index.get(file), file + ' has the chapters, scenes and choices the index says');
    assert.equal(campaignLegs(p).length, p.legs.length);
    // What staging also asks for (checkCampaign in server.mjs): portraits for the party, room for the pins.
    validateCampaignArt(p, {cache}); checkPinSpacing(p, campaignLegs(p));
    validateCampaignArt({...p, campaign: {...p.campaign, party: p.campaign.party.map(m => ({...m, gender: 'F'}))}}, {cache});

    // The starting supplies leave room for food (they once did not: a traveler starved in the lab). A party that starts
    // with food for less than two weeks can take at least one sack of flour from the first shop.
    const start = startRoom(p, rows, game);
    assert.deepEqual(start.left, file === 'the-last-full-tank.md' ? ['ItemTrap'] : [], file + ': everything has room at the start'); // the class brings the trap
    if (start.food < 14 * start.eats) assert(start.sacks > 0, file + `: ${start.food} pounds of food at the start and no room for flour`);

    const stage = path.join(root, file.slice(0, -3)); fs.mkdirSync(stage);
    const camp = compileCampaign(p, stage, cache, path.join(root, 'ledger'));
    const story = compileCampaignStory(p, stage, cache, camp);
    // Four places in the party: everybody brings the things of their class, an empty place brings nothing.
    const seats = [1, 2, 3, 4].map(i => ({away: camp.out.ScenarioCharacters[camp.scenario]['Character' + i + 'Status'] === 'NotPresent', items: camp.out.ScenarioCharacterTypes[camp.out.ScenarioCharacters[camp.scenario]['Character' + i]].AddCharacterItems}));
    assert.deepEqual(seats, [1, 2, 3, 4].map(i => i > p.campaign.party.length ? {away: true, items: 0} : {away: false, items: 1}), file + ' party of ' + p.campaign.party.length);
    assert.equal(story.scenes, p.scenes.length);
    assert(installStoryQuest(stage, cache));
    assert.equal(registerFacts(stage) >= p.facts.length, true, 'everything remembered is used');
    const csv = fs.readFileSync(path.join(stage, TABLE), 'utf8').replaceAll('""', '"');
    for (const s of p.scenes) {
      assert(csv.includes(s.setup), file + ' ' + s.number + ' text');
      assert(!/[*`]|→/.test(s.title + s.setup + s.options.flatMap(o => [o.label, ...R.outcomes(o).map(x => x.result)]).join('')), file + ' ' + s.number + ' still has script marks in its text');
      for (const o of s.options) for (const x of R.outcomes(o)) assert(csv.includes(x.result), file + ' ' + s.number + ' result');
    }
    fs.rmSync(stage, {recursive: true, force: true});

    // Everybody the script sends away or brings back is the same person in the project, choice by choice.
    const moves = o => R.outcomes(o).flatMap(x => x.effects).filter(e => e.kind === 'leave' || e.kind === 'return'), moved = new Set(); let moving = 0;
    for (const [i, s] of readScript(read(file)).scenes.entries()) for (const [k, o] of s.options.entries()) {
      const said = [...o.text.replace(/\*\*.+?\*\*/, '').matchAll(/([A-Z]\w*) (leaves|returns)\b/g)].map(m => [m[1], m[2]]), made = moves(p.scenes[i].options[k]);
      assert.equal(made.length, said.length, file + ' ' + s.number); moving += said.length;
      made.forEach((e, n) => { assert.equal(e.kind, said[n][1] === 'leaves' ? 'leave' : 'return'); assert(e.person > 1 && p.campaign.party[e.person - 1].name.split(' ').includes(said[n][0]), `${file} ${s.number}: ${said[n].join(' ')}, not traveler ${e.person}`); });
    }
    assert.equal(moving, {'blow.md': 8, 'salt-and-silver.md': 4, 'the-last-full-tank.md': 18, 'vegas-vacation.md': 19}[file] || 0, file + ' people who leave or come back');
    assert.deepEqual(notes.filter(n => n.level === 'warning').map(n => n.title), [], file + ' warnings');
    assert.deepEqual(p.campaign.script, {file, notes});
    const food = notes.find(n => /ood for the road$/.test(n.title)); assert(food, file + ' says how much food the journey takes');
    assert.equal(food.title, 'Food for the road', file + ': ' + food.text);
    console.log(file + ': ' + food.text.replace(/^At the normal pace this journey takes about/, 'food:'));

    // Played with random choices: always to an ending, and never stuck. An ending that chance does not find
    // is then aimed at, by taking whatever moves the remembered numbers its choices ask for.
    const byId = new Map(p.scenes.map(s => [s.id, s])), seen = new Set(), ends = new Map(); let most = 0, kept = [];
    const covered = new Set(), failures = new Set();
    const play = goal => {
      const w = R.world(R.playStart(p, game)), steps = []; let s = p.scenes[0];
      const worth = o => R.targets(o).includes(goal?.id) ? 99 : rand() * .9 + (goal ? R.outcomes(o).flatMap(x => x.effects).filter(e => e.kind === 'fact') : []).reduce((n, e) => {
        const g = goal.needs.find(x => x.fact === e.fact), d = e.op === 'set' ? e.value - (w.facts[e.fact] || 0) : e.value;
        return g ? n + (g.op === 'below' ? -d : d) / (o.chance ? 2 : 1) : n;
      }, 0);
      while (s.options.length) {
        const open = s.options.filter(o => R.allowed(o, w)); assert(open.length, file + ': stuck in ' + s.number);
        const o = open.map(o => [o, worth(o)]).sort((a, b) => b[1] - a[1])[0][0], step = {choice: s.options.indexOf(o), ...R.roll(o, w, game, rand)};
        (step.failed ? failures : covered).add(o);
        const left = [...w.left], from = s;
        steps.push(step); s = byId.get(R.apply(o, step.failed, w, step)); assert(s, file + ' stops without an ending'); seen.add(s.id);
        // Nobody is sent away twice or brought back from nowhere: what the script says always happens.
        for (const e of R.outcomes(o)[+step.failed].effects.filter(e => e.person)) {
          const who = `${file} ${from.number}: ${p.campaign.party[e.person - 1].name}`;
          assert.equal(left.includes(e.person - 1), e.kind === 'return', who + ' is ' + (e.kind === 'leave' ? 'already' : 'not') + ' away'); assert.equal(w.left.includes(e.person - 1), e.kind === 'leave', who); moved.add(e.kind + e.person);
        }
      }
      most = Math.max(most, steps.length + 1); ends.set(s.id, (ends.get(s.id) || 0) + 1); kept = [steps, s, w];
      return s.id;
    };
    for (let n = 0; n < PLAYS; n++) play();
    // Somebody dies on any morning of any play: their scene comes next, and it ends the story. A traveler who is
    // away cannot die, and the solo story has nobody to go on.
    const mourning = R.afterDeath(p), party = p.campaign.party;
    assert.deepEqual(mourning.map(x => x.person), party.length > 1 ? party.map((_, i) => i + 1) : [], file + ': a scene for everybody who can die');
    for (const {person, to} of mourning) {
      const s = byId.get(to); assert.equal(s.options.length, 0, file + ' ' + s.number + ' ends the story'); assert.equal(s.stop, '');
      let died = 0;
      for (let n = 0; n < 60; n++) {
        play(); const [steps] = kept, cut = Math.floor(rand() * steps.length), before = R.playStory(p, steps.slice(0, cut), R.playStart(p, game));
        const after = R.playStory(p, [...steps.slice(0, cut), {death: person}], R.playStart(p, game)), there = party.map((_, i) => i).filter(i => !before.world.left.includes(i));
        if (there.length > 1 && there.includes(person - 1)) { assert.equal(after.scene, s); assert.deepEqual(after.world.dead, [person - 1]); died++; }
        else assert.equal(after.scene, before.scene);
      }
      assert(died > 5, file + ': ' + party[person - 1].name + ' can die on many mornings'); seen.add(to);
    }
    play();
    // The play-through replays its steps from the start and must come to the same place.
    const again = R.playStory(p, kept[0], R.playStart(p, game));
    assert.equal(again.scene, kept[1]); assert.deepEqual(again.world, kept[2]);
    const endings = p.scenes.filter(s => !s.options.length && !mourning.some(x => x.to === s.id)), rare = endings.filter(s => !ends.has(s.id));
    for (const e of rare) {
      const needs = p.scenes.flatMap(s => s.options.filter(o => o.to === e.id).flatMap(o => [...(o.needs || []), ...(o.chance?.kind === 'if' ? [o.chance.need] : [])])).filter(n => n.kind === 'fact');
      let n = 0; while (n < PLAYS && play({id: e.id, needs}) !== e.id) n++;
    }
    assert.deepEqual(p.scenes.slice(1).filter(s => !seen.has(s.id)).map(s => s.number), [], file + ': scenes never reached');
    assert.equal(ends.size, endings.length);
    if (additional.has(file)) {
      assert.equal(additional.size, 8);
      const missed = p.scenes.flatMap(s => s.options.filter(o => !covered.has(o) ||
        (R.outcomes(o).length > 1 && !failures.has(o))).map(o => s.number + ' ' + o.label));
      assert.deepEqual(missed, [], file + ': choice outcomes never reached');
    }
    assert.equal(moved.size, new Set(p.scenes.flatMap(s => s.options.flatMap(moves)).map(e => e.kind + e.person)).size, file + ': everybody named has left and come back in the plays');
    console.log(`${file}: ${count.join(' / ')} chapters, scenes, choices · ${moving} times somebody named leaves or comes back · ${PLAYS} plays, up to ${most} scenes, all ${ends.size} endings, ${mourning.length} for a death${rare.length ? ' (' + rare.map(s => s.title).join(', ') + ' only when aimed at)' : ''}`);
  }

  if ('broken'.includes(only)) {
  // --- scripts with a mistake ----------------------------------------------------------------------
  const good = read('fear-and-loathing.md'), fails = (from, to, ...expected) => {
    assert.equal(good.split(from).length, 2, 'the test text is in the script once: ' + from);
    const r = importStory(good.replace(from, () => to), {cache});
    assert.equal(r.ok, false, 'accepted: ' + to); assert(!r.project);
    for (const e of expected) assert(r.problems.some(m => e.test(m)), `${to}\n  expected ${e}\n  got ${r.problems.join('\n      ')}`);
    return r.problems;
  };
  const samples = [
    fails('**1.3 A thumb in the heat** · Barstow', '**1.3 A thumb in the heat** · Barstw', /^Scene 1\.3 \(line \d+\): “Barstw” is not a town.*Did you mean Barstow\?/),
    fails('**1.3 A thumb in the heat** · Barstow', '**1.3 A thumb in the heat**', /^Scene 1\.3 \(line \d+\): I cannot read its first line/),
    fails('**1.3 A thumb in the heat** · Barstow', '1.3 A thumb in the heat · Barstow', /^Scene 1\.3 /),
    fails('**1.4 What we came for** · road', '**1.3 What we came for** · road', /^Scene 1\.3 is there twice/),
    fails('−$120, *Fast car* = 1', '−$120, *Fast cat* = 1', /^Scene 1\.1 .*\*Fast cat\* is not in the table.*Did you mean Fast car\?/),
    fails('−$120, *Fast car* = 1', '−$120, Moral +1', /^Scene 1\.1 .*“Moral” is not a stat.*Did you mean Morale\?/),
    fails('−$120, *Fast car* = 1', '−$120, Haze +1', /^Scene 1\.1 .*with stars around it: \*Haze\* \+1/),
    fails('−$120, *Fast car* = 1', '−$120, and the car is fast', /^Scene 1\.1 .*I do not understand “and the car is fast”/),
    fails('+1 [Mystery case], *Haze* +1', '+1 [Magic case], *Haze* +1', /^Scene 1\.1 .*\[Magic case\] has no row/),
    fails('−1 Water, *Wendell* = 1 → 1.3e', '−1 Watr, *Wendell* = 1 → 1.4', /^Scene 1\.3 .*“Watr” is not an item.*Did you mean Water\?/),
    fails('−1 Water, *Wendell* = 1 → 1.3e', '−1 Water, *Wendell* = 1 → 1.9', /^Scene 1\.3 .*leads to scene 1\.9, and there is no scene/),
    fails('−1 Water, *Wendell* = 1 → 1.3e', '→ 1.4, −1 Water', /^Scene 1\.3 .*arrow comes last/),
    fails('"Get in. It\'s quicker than dying."** → 1.3a', '"Get in. It\'s quicker than dying."** → 1.4', /^Scene 1\.3a “Wendell”: no choice leads here/),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', 'Luck 50%: *Gonzo* +1', /^Scene 2\.1 .*two ways is written like/),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', '*Gonzo* +1', /^Scene 2\.1 .*more than one result/),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', 'Charm check: *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*“Charm” cannot be checked/),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', 'Luck 100%: *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*Luck is 1 to 99/),
    // Minigames: a price goes with "Ahead", no price with luck, and only a game the Studio has.
    ...['`slots $5` Luck 50%', 'Ahead', '`slots` Ahead', '`poker $5` Ahead'].map(x => fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', x + ': *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*names its price and says "Ahead"/)),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', '`slots $5` Ahead: *Gonzo* +1', /^Scene 2\.1 .*names its price and says "Ahead"/),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', '`hunt Cow` Hit: *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*“Cow” is not an animal to hunt/),
    ...['`hunt Deer` Luck 40%', 'Hit', '`hunt Deer, night` Hit', '`hunt Coyote, snow, night` Hit', '`slots` Hit'].map(x => fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', x + ': *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*a hunt names its animal and says "Hit"/)),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', '`car chase, wild` Away: *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*“wild” is not how hard a chase can be\. There are easy, normal, hard/),
    ...['`car chase` Luck 40%', 'Away', '`car chase` Hit', '`hunt Deer` Away'].map(x => fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', x + ': *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*a car chase says "Away" and "otherwise"/)),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', '`slots $500` Ahead: *Gonzo* +1; otherwise *Angry hotel* +1', /^Scene 2\.1 .*costs 1 to 100 whole dollars/),
    fails('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', '`slots $5` Ahead: *Gonzo* +1; otherwise −$20', /^Scene 2\.1 .*or all they have/),
    fails('If *Fast car* at least 1: *Haze* +1, Morale +1 →', 'If the car is fast: *Haze* +1, Morale +1 →', /^Scene 1\.5 .*I do not understand the condition “the car is fast”/),
    fails('- **Pay the deposit and smile.** −$60', '- Pay the deposit and smile. −$60', /^Scene 1\.2 .*I cannot read this choice/),
    fails('and this time, you put it all in. **Ends the story.**', 'and this time, you put it all in.', /^Scene 5\.4e .*it has no choices/),
    fails('−$60, *Nina* = 1, +1 [Portrait]', 'Nina leaves', /^Scene 4\.2a? .*not in the party.*The party is Duke, Gonzo\./),
    fails('−$60, *Nina* = 1, +1 [Portrait]', 'Gonso leaves', /^Scene 4\.2a? \(line \d+\), choice .*“Gonso leaves” names somebody who is not in the party\. Did you mean Gonzo\?/),
    fails('−$60, *Nina* = 1, +1 [Portrait]', 'Duke returns', /^Scene 4\.2a? .*Duke is the leader, and the leader can never leave/),
    fails('Gonzo: Banker, Hedonist, Pugnacious', 'Gonzo: Lawyer, Hedonist, Pugnacious', /^Setup, Party .*Gonzo: “Lawyer” is not a class/),
    fails('Gonzo: Banker, Hedonist, Pugnacious', 'Gonzo: Banker, Hedonist', /^Setup, Party .*a class and two traits/),
    fails('| **When** | March 1971 |', '| **When** | A long time ago |', /^Setup, When .*write a year/),
    fails('Gonzo → 5.9a, Duke → 5.9b', 'Gonzo → 5.9c, Duke → 5.9b', /^Setup, If someone dies \(line \d+\): there is no scene 5\.9c/),
    fails('Gonzo → 5.9a, Duke → 5.9b', 'Gonso → 5.9a, Duke → 5.9b', /^Setup, If someone dies .*“Gonso → 5\.9a” names somebody who is not in the party\. Did you mean Gonzo\?/),
    fails('Gonzo → 5.9a, Duke → 5.9b', 'Gonzo → 5.4, Duke → 5.9b', /^Setup, If someone dies .*scene 5\.4 waits for Last Motel/),
    fails('Gonzo → 5.9a, Duke → 5.9b', 'Gonzo → 5.9a, Gonzo → 5.9b', /^Setup, If someone dies .*Gonzo is there twice/),
    fails('Gonzo → 5.9a, Duke → 5.9b', 'Gonzo 5.9a', /^Setup, If someone dies .*I cannot read “Gonzo 5\.9a”/),
    fails('Gonzo → 5.9a, Duke → 5.9b', 'Gonzo → 5.9a', /^Scene 5\.9b “The client”: no choice leads here/),
    fails('If *Fast car* at least 1: *Haze* +1, Morale +1 →', 'If Gonso alive: *Haze* +1, Morale +1 →', /^Scene 1\.5 .*“Gonso alive” names somebody who is not in the party\. Did you mean Gonzo\?/),
    fails('| **Goal text** | Get the story. Get home. |\n', '', /^Setup: the row "Goal text" is missing/),
    fails('| Baker | Roadside Phone | 90 | GreatBasinNorth |', '| Baker | Roadside Phone | far | GreatBasinNort |', /^Route \(line \d+\): “far” is not a whole number/, /Did you mean GreatBasinNorth\?/),
    fails('| 2 | Las Vegas Strip | Desert Track | 90 | Desert |\n', '', /not reachable|cannot reach|dead end/),
  ];
  // Minigames that are fine: for money, for what the script gives, and one the Studio does not have yet.
  for (const [said, chance, title, line] of [
    ['`slots $5` Ahead', {kind: 'game', game: 'slots', stake: 5, percent: 50}, 'Minigames', /slot machine, \$5 a pull$/], ['`slots` Luck 40%', {kind: 'game', game: 'slots', stake: 0, percent: 40}, 'Minigames', /slot machine$/],
    ['`hunt Deer` Hit', {kind: 'game', game: 'hunt', stake: 0, percent: 50, animal: 'Deer', place: '', keep: true}, 'Minigames', /hunt, a deer$/],
    ['`hunt grizzly bear, snow, no meat` Hit', {kind: 'game', game: 'hunt', stake: 0, percent: 50, animal: 'GrizzlyBear', place: 'Snow', keep: false}, 'Minigames', /hunt, a grizzly bear, in the snow$/],
    ['`car chase` Away', {kind: 'game', game: 'chase', stake: 0, percent: 50, level: 'Normal'}, 'Minigames', /car chase, normal$/],
    ['`Car chase, hard` Away', {kind: 'game', game: 'chase', stake: 0, percent: 50, level: 'Hard'}, 'Minigames', /car chase, hard$/],
    ['`poker` Luck 40%', {kind: 'luck', percent: 40}, 'Minigames are left out', /poker$/]]) {
    const r = importStory(good.replace('Luck 50%: *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d', () => said + ': *Gonzo* +1 → 2.1c; otherwise *Angry hotel* +1 → 2.1d'), {cache}); assert(r.ok, r.problems?.join('\n'));
    const o = r.project.scenes.find(s => s.number === '2.1').options.find(o => o.chance?.kind === chance.kind && o.chance.percent === chance.percent), {to, effects, result, ...made} = o.chance;
    assert.deepEqual(made, chance); assert(effects.length === 1 && o.effects.length === 1);
    assert(r.notes.find(n => n.title === title).list.some(x => x.startsWith('2.1 ') && line.test(x)), said);
  }
  // Several mistakes are all reported at once.
  const both = importStory(good.replace('*Fast car* = 1', 'Moral +1').replace('−1 Water, *Wendell* = 1 → 1.3e', '→ 9.9'), {cache}).problems;
  assert(both.some(m => /^Scene 1\.1 /.test(m)) && both.some(m => /^Scene 1\.3 /.test(m)), both.join('\n'));
  assert.match(importStory('# Shopping list\n\n- eggs\n', {cache}).problems[0], /does not look like a story script.*"## Setup".*"## Route".*any scenes/);
  assert.match(importStory('', {cache}).problems[0], /does not look like a story script/);

  // A name two travelers share does not say who; "Someone" stays a random traveler.
  const salt = read('salt-and-silver.md');
  assert.match(importStory(salt.replace('Wyatt leaves', 'Harlan leaves'), {cache}).problems[0], /^Scene 4\.4 .*“Harlan leaves” could be Cole Harlan or Wyatt Harlan/);
  assert.deepEqual(importStory(salt.replace('Wyatt leaves', 'Someone leaves'), {cache}).project.scenes.flatMap(s => s.options.flatMap(o => R.outcomes(o).flatMap(x => x.effects))).filter(e => e.kind === 'leave'), [{kind: 'leave'}, {kind: 'leave', person: 2}]);

  // Scenes that come right away: on the same morning, never the first one, and not where a death scene has to play.
  fails('**1.1 The assignment** · Los Angeles', '**1.1 The assignment** · right away', /^Scene 1\.1 .*the first scene cannot come right away/);
  fails('**5.9a For the deceased** · road', '**5.9a For the deceased** · right away', /^Setup, If someone dies .*scene 5\.9a comes right away\. It has to play the next morning/);
  const quick = importStory(fs.readFileSync('work/right-away-demo.md', 'utf8'), {cache, id: 'quick'}), q = quick.project;
  assert.deepEqual(quick.problems, []); assert.deepEqual(q.scenes.filter(s => s.now).map(s => s.number), ['1.2a', '1.2b', '1.2c', '1.2d', '1.3b', '1.3c', '1.4a']);
  assert(q.scenes.every(s => !s.now || !s.stop));
  // Five pages on the first morning, three on the second, two on the third.
  const day = []; { const w = R.world(R.playStart(q, game)), done = []; for (let s = q.scenes[0]; s;) { day.push(R.morningOf(done, s)); const option = s.options[0]; if (!option) break; done.push({scene: s, option}); s = q.scenes.find(x => x.id === R.apply(option, false, w, {})); } }
  assert.deepEqual(day, [1, 1, 1, 1, 1, 2, 2, 2, 3, 3]);
  { const at = path.join(root, 'quick'); fs.mkdirSync(at); const camp = compileCampaign(q, at, cache, path.join(root, 'ledger-quick')); compileCampaignStory(q, at, cache, camp);
    const nodes = JSON.parse(fs.readFileSync(path.join(at, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'), 'utf8')).Nodes, local = v => Object.values(nodes).filter(x => x.VariableName === 'StudioCampaignScene' && x.Value === v);
    // The page after a choice goes straight on to a scene that comes right away, and to nothing before a new morning.
    const after = (scene, choice, failed = 0) => local((1 + choice) * 10000 + scene + failed * 5000).map(x => x.Next).filter(x => !x?.startsWith('MenuSelect')), enters = n => Object.keys(nodes).filter(k => nodes[k] === local(n)[0]);
    assert.equal(local(2).length, 1); assert.deepEqual(after(1, 0), enters(2)); assert.deepEqual(after(5, 0), [undefined]); assert.deepEqual(after(5, 1), enters(2)); }

  // "Gonzo alive" and the like are conditions, for a check and for a choice; the row for deaths can be left out.
  const asked = importStory(good.replace('If *Fast car* at least 1: *Haze* +1, Morale +1 →', 'If Gonzo is dead: *Haze* +1, Morale +1 →').replace('- **Pay the deposit and smile.** −$60', '- **Pay the deposit and smile.** (needs Duke here) −$60'), {cache});
  assert(asked.ok, asked.problems?.join('\n'));
  assert.deepEqual(asked.project.scenes.flatMap(s => s.options).flatMap(o => [...(o.needs || []), ...(o.chance?.kind === 'if' ? [o.chance.need] : [])]).filter(n => n.kind === 'person'), [{kind: 'person', person: 1, state: 'here'}, {kind: 'person', person: 2, state: 'dead'}]);
  const quiet = importStory(good.replace(/\| \*\*If someone dies\*\*.+\n/, '').replace(/\n## If someone dies[\s\S]*?(?=\n## )/, ''), {cache});
  assert(quiet.ok, quiet.problems?.join('\n'));
  assert.deepEqual(quiet.notes.find(n => n.title === 'Nobody notices a death').list, ['Duke', 'Gonzo']);
  assert.match(importStory(read('the-long-way-north.md').replace('| **Goal text** |', '| **If someone dies** | Runaway → 5.1 |\n| **Goal text** |'), {cache}).problems[0], /^Setup, If someone dies .*with one traveler the journey is over/);

  // Typed on an ordinary keyboard, with amounts, a woman, and Windows line ends: the same story.
  const plain = importStory(good, {cache, id: 'x'}).project;
  const typed = importStory('\uFEFF' + good.replace(/[−–]/g, '-').replaceAll('→', '->').replaceAll('\n', '\r\n')
    .replace('| $300, Coffee, Water, 6 Clothes, 18 Toolbox', '| $300, 7 Coffee, Water (in a barrel), 3 Clothes, 18 Toolbox').replace('Gonzo: Banker, Hedonist, Pugnacious', 'Gonzo: Banker, Hedonist, Pugnacious, woman'), {cache, id: 'x'});
  assert(typed.ok, typed.problems.join('\n'));
  assert.deepEqual(typed.project.scenes.map(s => s.options), JSON.parse(JSON.stringify(plain.scenes.map(s => s.options)).replace(/[−–]/g, '-')));
  assert.deepEqual(typed.project.campaign.supplies.map(s => [s.item, s.count]), [['ItemCoffee', 7], ['ItemWater', 25], ['ItemClothes', 3], ['ItemToolbox', 18], ['ItemMedLarge', 3]]);
  assert.deepEqual(typed.project.campaign.party.map(m => m.gender), ['M', 'F']);
  assert.deepEqual(typed.notes.find(n => n.title === 'Check the portraits').list, ['Duke']);

  // Food: scenes that hand it out count, but only on every way through, and only from the day they do.
  const jay = read('jay-and-silent-bob.md'), road = text => importStory(text, {cache}).notes.find(n => /ood for the road$/.test(n.title));
  const without = (from, to, expected) => {
    assert(jay.includes(from), 'the test text is in the script: ' + from);
    const n = road(jay.replaceAll(from, to)); assert.equal(n.title, 'Not enough food for the road', from + ': ' + n.text); assert.match(n.text, expected);
  };
  assert.match(road(jay).text, /start with 200\. The scenes hand out the rest, whichever way the story goes\.$/);
  without(', +200 Fish', '', /With what the scenes hand out, about \d+0 pounds are still missing/);
  without('*Marshal* +1, Morale +1, +200 Fish', '*Marshal* +1, Morale +1', /pounds are still missing/); // one choice of three
  without(', 200 Foodstuffs (in the coat)', '', /start with none\. With what the scenes hand out/);
  assert.equal(road(jay.replace(', 200 Foodstuffs (in the coat)', '').replaceAll('+100 Foodstuffs', '+300 Foodstuffs')).title, 'Not enough food for the road', 'food at the very end comes too late');
  assert.match(road(good).text, /start with none\. With what the scenes hand out, about \d+0 pounds are still missing\. That costs about \$\d+ in the shops, and the journey starts with \$350\.$/);
  assert.match(road(read('vegas-vacation.md')).text, /start with 100\. The rest costs about \$\d+ in the shops, and the journey starts with \$950\.$/); // no food from scenes

  // [New items] are items of the story: price and looks from the table, safe from accidents when no shop sells them.
  assert.deepEqual(plain.items.map(i => [i.id, i.name, i.price, i.looks, !!i.safe, i.kind, i.shops.length]), [['own-mystery-case', 'Mystery case', 9.99, 'ItemSafe', true, 'thing', 0], ['own-portrait', 'Portrait', 60, 'ItemGuidebook', false, 'thing', 0]]);
  assert.equal(plain.items[0].text, 'Heavy, and useful as payment');
  assert(plain.scenes.some(s => s.options.some(o => R.outcomes(o).some(x => x.effects.some(e => e.item === 'own-mystery-case')))), 'scenes use it');
  assert.match(importStory(good.replace('useful as payment | Safe |', 'useful as payment | Saef |'), {cache}).problems[0], /^New things \(line \d+\): “Saef” is not an item in the game/);
  assert.match(importStory(good.replace('| [Portrait] | $60', '| [Painting] | $60'), {cache}).problems[0], /the new item \[Portrait\] has no row/);

  // Mistakes that do not stop the import are warnings.
  const warns = (from, to, title, line) => {
    const r = importStory(good.replace(from, () => to), {cache}); assert(r.ok, r.problems.join('\n'));
    const n = r.notes.find(x => x.level === 'warning' && title.test(x.title)); assert(n && n.list.some(l => line.test(l)), 'no warning ' + title);
  };
  warns('| 5 | Last Motel | Home | 120 | PrairiesDry |', '| 5 | Last Motel | Home | 12 | PrairiesDry |', /too short/, /^5\.4 .*12 miles left/);
  warns('**5.4 The last page** · Last Motel', '**5.4 The last page** · Home', /last town never play/, /^5\.4 /);
  warns('It was my friend.', 'It was my friend. '.repeat(5).trim() + ' It was.', /Longer than/, /^5\.4 .*button/);
  assert.equal(readScript(good).scenes.length, good.match(/^\*\*\d+\.\d+[a-z]? .+\*\* · /gm).length);
  console.log(samples.length + ' broken scripts refused, for example:\n  ' + [samples[0], samples[4], samples[13]].map(m => m[0]).join('\n  '));
  }
} finally { fs.rmSync(root, {recursive: true, force: true}); }
