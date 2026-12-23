// The rules of the car chase (unreal/games/chase.mjs), played here a few hundred times: somebody who looks ahead gets
// away, somebody who does nothing is caught, and no wall of cars leaves no way through. Unreal is not needed.
//   node work/chase-test.mjs
import assert from 'node:assert/strict';
import {play} from '../unreal/play.mjs';
import * as chase from '../unreal/games/chase.mjs';
import {GAMES, LEVELS} from '../public/table-games.mjs';
let seed = 11; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const N = chase.CARS.length;
// ahead: how many seconds this player looks ahead. slow: seconds between two decisions.
function game(level, driver, frame = 1 / 60) {
  const g = play({...chase, variables: {...chase.variables, Level: level}}, rand), v = g.vars, tick = () => g.event('Tick', {InDeltaTime: frame});
  for (let i = 0; i < 30; i++) tick();
  assert.equal(v.Phase, 0); g.key('OnKeyDown', 'Enter'); assert.equal(v.Phase, 1);
  let t = 0, held = '', think = 0, to = v.Y;
  for (; v.Phase === 1 && t < 200; t += frame) {
    think -= frame;
    if (driver && think <= 0) {
      think = driver.slow;
      // For every lane: how long until they hit somebody if they go there now and stay. The longest wins, then the nearest.
      // Somebody they touch already does not count: any other lane is better than staying behind that one.
      const meets = (s, at) => { for (let i = 0; i < N; i++) if (Math.abs(v['X' + i] + v.Near * s - chase.HERE) < 90 + chase.CARS[i][1].width * 2 + 50 && Math.abs(v['Y' + i] - at) < 70) return true; return false; }, stuck = meets(0, v.Y);
      const free = y => { for (let s = stuck && Math.abs(y - v.Y) > 40 ? .3 : 0; s < driver.ahead; s += .05) { const at = v.Y + Math.sign(y - v.Y) * Math.min(Math.abs(y - v.Y), Math.max(0, s - .05) * 520); if (meets(s, at)) return s; } return driver.ahead; };
      to = chase.LANES.map(y => [free(y) * 1000 - Math.abs(y - v.Y) / 50, y]).reduce((a, b) => b[0] > a[0] ? b : a)[1];
    }
    if (driver) {
      const want = to < v.Y - 20 ? 'Up' : to > v.Y + 20 ? 'Down' : '';
      if (want !== held) { if (held) g.key('OnKeyUp', held); if (want) g.key('OnKeyDown', want); held = want; }
    }
    tick();
    assert(v.Y >= chase.TOP && v.Y <= chase.BOTTOM);
    // They come at most two side by side (what the player pushes along is another matter).
    const row = Array.from({length: N}, (_, i) => v['X' + i]).filter(x => x > -200 && x < chase.HERE - 420).sort((a, b) => a - b); for (let i = 2; i < row.length; i++) assert(row[i] - row[i - 2] > 500, 'three side by side');
  }
  assert.equal(v.Phase, 2, 'it ends'); assert.equal(v.Hits >= chase.LEVELS[level - 1].bumps, !v.Won); assert.equal(v.Way >= 1, v.Won);
  g.key('OnKeyDown', 'Enter'); assert(!v.Leaving, 'a key still held does not skip the end');
  for (let i = 0; i < 60; i++) tick(); g.key('OnKeyDown', 'SpaceBar'); assert(v.Leaving); tick(); assert(v.Left);
  return {won: v.Won, hits: v.Hits, seconds: t};
}
const PLAYERS = {'looks ahead': {ahead: 1.5, slow: .1}, 'is slow': {ahead: 1, slow: .35}, 'looks away': {ahead: .55, slow: .45}, 'does nothing': null}, rate = {};
for (const level of [1, 2, 3]) for (const [name, driver] of Object.entries(PLAYERS)) {
  const l = Array.from({length: 60}, () => game(level, driver)); rate[level + name] = l.filter(x => x.won).length / l.length;
  console.log(`${Object.values(LEVELS)[level - 1].padEnd(6)} ${name.padEnd(12)} gets away ${(rate[level + name] * 100).toFixed(0).padStart(3)}%, ${(l.reduce((n, x) => n + x.hits, 0) / l.length).toFixed(1)} bumps, ${Math.min(...l.map(x => x.seconds)).toFixed(0)} to ${Math.max(...l.map(x => x.seconds)).toFixed(0)} seconds`);
}
// Each level asks for more than the one before.
assert(rate['1looks away'] > .8 && rate['2looks away'] < rate['1looks away'] - .2 && rate['3looks away'] < rate['2looks away'] - .2);
for (const l of [1, 2, 3]) { assert(rate[l + 'looks ahead'] > .9, 'a careful player gets away'); assert(rate[l + 'does nothing'] < .2, 'nobody gets away without steering'); }
// A slow computer plays the same game.
assert(Array.from({length: 30}, () => game(2, PLAYERS['looks ahead'], 1 / 20)).filter(x => x.won).length > 24);
// The story knows a function for every level.
assert.deepEqual(Object.keys(LEVELS).map(level => GAMES.chase.made({level})), chase.LEVELS.map((_, i) => 'PlayChase' + (i + 1)));
console.log('chase ok');
