// Checks a headless map probe log against native-map expectations.
//   node work/map-verify.mjs <map-expect.json> [work/native-lab/map-report.txt]
// Verifies: node count and order/labels/positions, wagon rest position at every stop, and that
// each pin-click departure animation starts at the current town, ends at the clicked town and
// stays on the painted road (the wagon centre is within 1.5 canvas units of the road segment).
import fs from 'node:fs';
import assert from 'node:assert/strict';

const expect = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const log = fs.readFileSync(process.argv[3] || 'work/native-lab/map-report.txt', 'utf8').replace(/\r/g, '');
const lines = log.split(/\r?\n/);
const stock=process.argv.includes('--stock');
if(stock){
 assert(expect.roads.some(r=>r.bend),'Stock control needs a pack with a curved road');
 expect.departs={0:expect.departs[0]};
 expect.patterns=expect.patterns.filter(p=>!p.includes('arrive@')||p.includes('arrive@0'));
}
for (const p of expect.patterns) assert.match(log, new RegExp(p, 'm'), 'missing ' + p);
assert(log.includes('map passed'), 'probe did not finish');
const half = expect.wagonHalf, order = expect.order;
const near = (a, b, tol = 0.6) => Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol;
const xy = s => { const [x, y] = s.split(',').map(Number); return {x, y}; };
const rest = o => ({x: o.pos.x + o.depart.x, y: o.pos.y + o.depart.y});
const segDist = (p, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
};
// Clickable pins at each departure must be exactly the route destinations.
for (const [miles, want] of Object.entries(expect.departs || {})) {
  const at = lines.findIndex(x => x === `map depart@${miles} nodes ${order.length}`);
  assert(at >= 0, 'no departure map at mile ' + miles);
  const shown = [];
  const nodeLines = lines.slice(at + 1).filter(x => !x.startsWith('pin ')).slice(0, order.length); // pin lines interleave
  for (const line of nodeLines) { const m = line.match(/^node (\d+) .* button (\d)$/); assert(m, 'bad node line ' + line); if (m[2] === '0') shown.push(+m[1]); }
  assert.deepEqual(shown, want, `clickable pins at mile ${miles}`);
  console.log(`mile ${miles}: clickable pins ${shown.map(i => order[i - 1].label || order[i - 1].loc).join(', ')}`);
}
let departures = 0, checked = 0;
for (let i = 0; i < lines.length; i++) {
  const sel = lines[i].match(/^map select (\d+) /);
  if (!sel) continue;
  const clicked = order[+sel[1] - 1];
  // Wagon start: the last "wagon depart@..." line before the selection.
  let start = null;
  for (let j = i; j >= 0; j--) { const m = lines[j].match(/^wagon depart@\S+ (-?[\d.]+,-?[\d.]+)/); if (m) { start = xy(m[1]); break; } }
  assert(start, 'no wagon start for ' + lines[i]);
  const from = order.find(o => near(rest(o), start));
  assert(from, 'wagon start ' + JSON.stringify(start) + ' is not at any pin rest point');
  const endOf = o => ({x: o.pos.x + o.arrive.x - half.x, y: o.pos.y + o.arrive.y - half.y});
  let done = null;
  for (let j = i + 1; j < lines.length && !done; j++) { const a = lines[j].match(/^anim done (-?[\d.]+,-?[\d.]+)/); if (a) done = xy(a[1]); }
  const target = order.find(o => done && near(endOf(o), done));
  assert(target, 'wagon stopped at ' + JSON.stringify(done) + ', which is no pin arrival point');
  assert.equal(target.index, clicked.index, `clicked ${clicked.label || clicked.loc} but the wagon went to ${target.label || target.loc}`);
  const end = endOf(target);
  let road = expect.roads.find(r => near(r.from, {x: start.x + half.x, y: start.y + half.y}) && near(r.to, {x: end.x + half.x, y: end.y + half.y}));
  if(stock){
    assert.equal(from.loc,'Independence');assert.equal(target.loc,'KansasRiverCrossing');
    road={from:{x:start.x+half.x,y:start.y+half.y},to:{x:end.x+half.x,y:end.y+half.y}};
  }
  let interior=0;checked=0;
  if (from.label || target.label) assert(road, `no painted road from ${from.loc} to ${target.loc}`);
  done = null;
  // Curved roads (map-curves.mjs) are checked against the painted Bezier polyline, and must
  // actually leave the straight chord.
  const pathDist = q => road.points ? Math.min(...road.points.slice(1).map((b, k) => segDist(q, road.points[k], b))) : segDist(q, road.from, road.to);
  let bulge = 0;
  for (let j = i + 1; j < lines.length && !done; j++) {
    const a = lines[j].match(/^anim (?:\d+|done) (-?[\d.]+,-?[\d.]+)/);
    if (!a) continue;
    const p = xy(a[1]), q = {x: p.x + half.x, y: p.y + half.y};
    if(!near(p,start)&&!near(p,end))interior++;
    if (road) { const d = pathDist(q); assert(d < 1.5, `wagon left the road by ${d.toFixed(2)} at ${a[1]}`); checked++; bulge = Math.max(bulge, segDist(q, road.from, road.to)); }
    if (lines[j].startsWith('anim done')) done = p;
  }
  assert(interior>0,'No intermediate animation samples');
  if (road?.bend) {
    const dx = road.to.x - road.from.x, dy = road.to.y - road.from.y, l = Math.hypot(dx, dy);
    const perp = Math.abs(road.bend.x * dy - road.bend.y * dx) / l / 4; // chord distance at t = 1/2
    assert(bulge > perp * 0.6, `curved road ${road.route} stayed straight (bulge ${bulge.toFixed(1)}, expected about ${perp.toFixed(1)})`);
    console.log(`curved road ${road.route}: wagon bulged ${bulge.toFixed(1)} off the chord (expected max ${perp.toFixed(1)})`);
  }
  assert(done && near(done, end), `wagon ended at ${JSON.stringify(done)}, expected ${JSON.stringify(end)} (${target.loc})`);
  departures++;
  console.log(`departure ${from.label || from.loc} -> ${target.label || target.loc}: on road (${checked} samples), ended at pin`);
}
assert(departures >= (stock?1:2),'Missing departure');
console.log('map verification passed', departures, 'departures');
