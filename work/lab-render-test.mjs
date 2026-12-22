// End-to-end check of the Studio's "Render in game" (lab-render.mjs), as POST /api/render-in-game
// runs it: the story demo campaign played in the isolated lab with offscreen rendering. Run alone
// (it takes the lab for 10-20 minutes). Output: work/trial/render-test/<id>/frames/*.png
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {labRender} from '../lab-render.mjs';
const project = JSON.parse(fs.readFileSync('work/campaign-story-demo.json', 'utf8'));
assert(labRender.available(), 'lab missing');
assert(!labRender.busy(), 'lab busy');
const job = labRender.start(project, 'work/trial/render-test');
assert.throws(() => labRender.start(project, 'work/trial/render-test'), /busy/);
console.log('render', job.id, 'started; a second start is refused while it runs');
let last = '';
while (labRender.job(job.id).status === 'running') {
  await new Promise(r => setTimeout(r, 10000));
  const j = labRender.job(job.id);
  if (j.step !== last) { console.log(Math.round((Date.now() - j.started) / 1000) + 's', j.step); last = j.step; }
}
const j = labRender.job(job.id);
console.log(j.status, j.error || '', j.checks || '');
console.log('frames', j.frames.join(', '));
assert.equal(j.status, 'done', j.log.slice(-1500));
for (const f of j.frames) { const p = labRender.frame(job.id, f); assert(p && fs.statSync(p).size > 10000, f); }
console.log('captions', JSON.stringify(j.labels));
assert(j.frames.some(f => f.startsWith('menu-')) && j.frames.some(f => f.startsWith('story-')), 'menu and journey frames');
assert.equal(j.checks, 'All lab checks passed.');
for (const t of project.scenes.map(s => s.title)) assert(Object.values(j.labels).some(l => l.startsWith('Story scene · ' + t)), 'frame of ' + t);
assert(Object.values(j.labels).filter(l => l.startsWith('Leg map')).length >= 4, 'leg maps on departure');
// The story pages were captured after the fade-in, not black (a black 1280x800 PNG is ~20 KB).
// At least one story page drawn after the fade-in (a black 1280x800 PNG is ~20 KB); blank ones are labelled.
const drawn = Object.entries(j.labels).filter(([f, l]) => l.startsWith('Story scene') && !l.includes('not drawn'));
assert(drawn.length && drawn.every(([f]) => fs.statSync(labRender.frame(job.id, f)).size > 120000), 'drawn story pages');
console.log('story pages drawn:', drawn.map(([, l]) => l).join('; '));
assert(!fs.existsSync('work/native-lab/.studio-render.lock'), 'lock released');
assert.equal(labRender.frame(job.id, '../project.json'), null, 'no path escape');
console.log('lab render test passed');
