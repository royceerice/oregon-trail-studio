// "Render in game" for the Studio's campaign editor: plays a campaign headless in the isolated lab copy
// of the game (work/native-lab, never the live install) with offscreen rendering, and keeps the frames
// the game itself rendered: the Journeys list and info screen (menu phase), then the whole journey at
// 10x (story phase, also without scenes): each leg map as the wagon departs a town and each story
// scene's morning page. (The travel phase is not used: it slows to 1x into its save town, too slow for
// long roads.) Each frame gets a caption from the probe's "requested frame" lines, in order.
//   labRender.available() -> bool            the lab and its runner exist on this machine
//   labRender.start(project, outDir) -> job  one run at a time; refuses while the lab is in use
//   labRender.job(id) -> {id, status, step, log, frames, labels, error, checks}
// The pack is built by work/native-campaign-lab.mjs (the same compilers as Build & Install) in a
// work/campaign-trial-* folder that is removed afterwards. The lab lock (work/native-lab/
// .studio-render.lock) also stops work/test-campaign.ps1 runs started by hand while a render runs.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.join(ROOT, 'work/native-lab');
const LOCK = path.join(LAB, '.studio-render.lock');
const EXE = path.join(LAB, 'TheOregonTrail/Binaries/Win64/TheOregonTrail_Win64_Shipping.exe');
const jobs = new Map();
let running = null;

const run = (cmd, args, job, env = {}) => new Promise((resolve, reject) => {
  const p = spawn(cmd, args, {cwd: ROOT, env: {...process.env, ...env}, windowsHide: true});
  let out = '';
  const take = d => { out += d; job.log = (job.log + d).slice(-6000); };
  p.stdout.on('data', take); p.stderr.on('data', take);
  p.on('error', reject);
  p.on('close', code => resolve({code, out}));
});

// Captions from the phase logs the runner keeps (work/native-lab/campaign-<phase>.log): the n-th
// "requested frame" line of a phase is that phase's n-th frame. Leg maps are named by leg and road
// number ("requested frame <road key> <layout class>"; one layout class per leg, in order): the
// probe's town names are not reliable at leg boundaries.
export function captions(frames) {
  const out = {};
  for (const phase of new Set(frames.map(f => f.split('-')[0]))) {
    const file = path.join(LAB, 'campaign-' + phase + '.log');
    if (!fs.existsSync(file)) continue;
    const legs = [], roads = new Map();
    let k = 0;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^requested frame (.+)$/);
      if (!m) continue;
      let what;
      if (m[1] === 'journey list') what = 'Journeys → Travel';
      else if (m[1] === 'info screen') what = 'Journey info screen';
      else if (m[1].startsWith('story ')) what = 'Story scene · ' + m[1].slice(6);
      else {
        const layout = m[1].split(' ')[1] || '';
        if (!legs.includes(layout)) legs.push(layout);
        roads.set(layout, (roads.get(layout) || 0) + 1);
        what = 'Leg map · leg ' + (legs.indexOf(layout) + 1) + ', road ' + roads.get(layout);
      }
      out[phase + '-' + ++k + '.png'] = what;
    }
  }
  return out;
}

export const labRender = {
  available: () => fs.existsSync(EXE) && fs.existsSync(path.join(ROOT, 'work/test-campaign.ps1')),
  busy: () => running ? {id: running.id, step: running.step} : fs.existsSync(path.join(LAB, 'before-campaign.pack')) || (fs.existsSync(LOCK) && Date.now() - fs.statSync(LOCK).mtimeMs < 30 * 60e3) ? {id: null, step: 'lab in use'} : null,
  job: id => jobs.get(id) || null,
  start(project, outDir) {
    if (!labRender.available()) throw Error('The isolated lab (work/native-lab) is not on this machine.');
    if (labRender.busy()) throw Error('The lab is busy with another run. Try again when it has finished.');
    const id = Date.now().toString(36);
    const dir = path.join(outDir, id);
    fs.mkdirSync(dir, {recursive: true});
    fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify(project));
    fs.writeFileSync(LOCK, JSON.stringify({id, pid: process.pid, started: new Date().toISOString()}));
    const job = {id, dir, status: 'running', step: 'building the pack', log: '', frames: [], labels: {}, error: null, started: Date.now()};
    jobs.set(id, job); running = job;
    (async () => {
      let trial = null;
      try {
        const built = await run(process.execPath, ['work/native-campaign-lab.mjs', path.join(dir, 'project.json')], job);
        if (built.code) throw Error('The campaign did not build: ' + built.out.trim().split('\n').pop());
        trial = JSON.parse(built.out.slice(built.out.indexOf('{'))).trial;
        const phases = ['menu', 'story'];
        job.step = 'playing in the lab: the Journeys menu, then the journey';
        const shots = path.join(dir, 'frames');
        const res = await run('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'work/test-campaign.ps1', '-Pack', path.join(trial, 'StudioCampaign_P.pak'),
          '-Expect', path.join(trial, 'campaign-expect.txt'), '-Phases', phases.join(','), '-Seconds', '480', '-Offscreen', '-ShotDir', shots], job, {STUDIO_RENDER_JOB: id});
        job.frames = fs.existsSync(shots) ? fs.readdirSync(shots).filter(f => /^\w+-\d+\.png$/.test(f)).sort((a, b) => phases.indexOf(a.split('-')[0]) - phases.indexOf(b.split('-')[0]) || parseInt(a.split('-')[1]) - parseInt(b.split('-')[1])) : [];
        job.labels = captions(job.frames);
        // A story page the lab drew while its travel screen was hidden comes out blank (see
        // work/campaign-verify.mjs): say so rather than show it as the scene.
        for (const f of job.frames) if (job.labels[f]?.startsWith('Story scene') && fs.statSync(path.join(shots, f)).size < 120000) job.labels[f] += ' (not drawn in this lab run)';
        job.checks = res.code ? 'The lab checks reported a problem (see the log).' : 'All lab checks passed.';
        job.status = job.frames.length ? 'done' : 'failed';
        if (!job.frames.length) job.error = 'The game rendered no frames. ' + job.checks;
      } catch (e) { job.status = 'failed'; job.error = e.message; }
      finally {
        if (trial) fs.rmSync(path.join(ROOT, trial), {recursive: true, force: true});
        fs.rmSync(LOCK, {force: true});
        running = null; job.step = job.status;
      }
    })();
    return job;
  },
  // A frame file of a finished job, or null.
  frame(id, name) {
    const job = jobs.get(id);
    if (!job || !job.frames.includes(name)) return null;
    return path.join(job.dir, 'frames', name);
  },
};
