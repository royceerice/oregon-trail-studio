// The people of a stage as pictures, for the stage editor: which poses a look has (DT_CharacterVisuals) and the
// frames of one pose. A pose is a flipbook of sprites, and each sprite is a piece of a sheet with its own place
// around the person's feet. Pictures are taken from the owner's own copy of the game when they are first needed
// and stay on this computer (cache/stage).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readPackage, dataTableRows, readProps, exportProps, simplify} from './map-asset.mjs';

const content = 'TheOregonTrail/Content/';
export const CHARACTER_TABLE = content + 'DataTables/DT_CharacterVisuals';
const fileOf = asset => content + String(asset).replace(/^\/Game\//, '').replace(/\.[^./]*$/, '');
const has = (cache, rel) => ['.uasset', '.uexp'].every(x => fs.existsSync(path.join(cache, rel + x)));
const load = (cache, rel) => readPackage(path.join(cache, rel + '.uasset'), path.join(cache, rel + '.uexp'));

function unpack(cache, pak, globs) {
  if (!pak || !fs.existsSync(pak)) throw Error('The pictures of people are not extracted. Provide the game pak.');
  execFileSync(fileURLToPath(new URL('./tools/repak.exe', import.meta.url)), ['unpack', '-q', '-f', '-o', cache, ...globs.flatMap(g => ['-i', g]), pak]);
}

// look -> pose -> flipbook. NewAnimations is a map: a count of removed keys, a count of entries, then for each an
// enum name and a struct written as tagged properties.
export function characterPoses(cache, pak) {
  if (!has(cache, CHARACTER_TABLE)) unpack(cache, pak, [CHARACTER_TABLE + '.uasset', CHARACTER_TABLE + '.uexp']);
  const pkg = load(cache, CHARACTER_TABLE), out = {};
  for (const r of dataTableRows(pkg).rows) {
    const poses = out[r.name] = {}, m = r.props.find(p => p.name.startsWith('NewAnimations'));
    if (!m) continue;
    let o = m.valueOffset + 4;
    const n = pkg.u.readInt32LE(o); o += 4;
    for (let i = 0; i < n; i++) {
      const pose = pkg.fname(pkg.u, o).replace('EAnimationTypes::', ''), entry = readProps(pkg, pkg.u, o + 8), v = simplify(entry.props);
      o = entry.end;
      if (v.Flipbook && v.Flipbook !== 'None') poses[pose] = {flipbook: v.Flipbook, x: v.Offset?.x || 0, z: v.Offset?.z || 0, loop: v.bLoop !== false};
    }
    if (o !== m.valueOffset + m.size) throw Error('Unsupported game version: the animations of ' + r.name + ' look different.');
  }
  return out;
}

// One pose: {fps, loop, sheet: the texture's file, w, h, frames: [{x, y, w, h (pixels of the sheet), left, top
// (where the piece goes, from the feet: x to the right, z up)}]}
export function poseFrames(pose, cache, pak) {
  const book = fileOf(pose.flipbook), dir = path.posix.dirname(book);
  if (!has(cache, book)) unpack(cache, pak, [book + '.uasset', book + '.uexp', dir + '/Frames/' + path.posix.basename(book).replace(/^PFB_/, 'S_') + '_*']);
  const pkg = load(cache, book), flip = simplify(exportProps(pkg, pkg.exports.find(e => pkg.className(e) === 'PaperFlipbook')).props);
  const keys = (flip.KeyFrames || []).filter(k => k.Sprite), files = [...new Set(keys.map(k => fileOf(k.Sprite)))], away = files.filter(f => !has(cache, f));
  if (away.length) unpack(cache, pak, away.flatMap(f => [f + '.uasset', f + '.uexp']));
  const sprites = new Map(files.map(f => { const p = load(cache, f); return [f, simplify(exportProps(p, p.exports.find(e => p.className(e) === 'PaperSprite')).props)]; }));
  const sheets = [...new Set([...sprites.values()].map(s => fileOf(s.BakedSourceTexture)))], gone = sheets.filter(f => !has(cache, f));
  if (gone.length) unpack(cache, pak, gone.map(f => f + '.*'));
  const span = (list, k) => { const v = list.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; };
  const frames = keys.flatMap(k => {
    const s = sprites.get(fileOf(k.Sprite)), d = s.BakedRenderData || [], unit = s.PixelsPerUnrealUnit || 1;
    if (!d.length) return [];
    const [x0, x1] = span(d, 'x'), [z0, z1] = span(d, 'y'), [u0, u1] = span(d, 'z'), [v0, v1] = span(d, 'w');
    return Array(Math.max(1, k.FrameRun || 1)).fill({sheet: sheets.indexOf(fileOf(s.BakedSourceTexture)), u0, v0, u1, v1, left: x0, right: x1, top: z1, bottom: z0, unit});
  });
  return {fps: flip.FramesPerSecond || 8, loop: pose.loop, x: pose.x, z: pose.z, sheets, frames};
}

export const PROP_TABLE = content + 'DataTables/DT_PropVisuals';
function propPose(cache, pak, visual) {
  if (!has(cache, PROP_TABLE)) unpack(cache, pak, [PROP_TABLE + '.uasset', PROP_TABLE + '.uexp']);
  const r = dataTableRows(load(cache, PROP_TABLE)).rows.find(x => x.name === visual);
  const a = r && simplify(r.props.filter(p => /^Animation(_|$)/.test(p.name))), v = a && Object.values(a)[0];
  return v?.Flipbook && v.Flipbook !== 'None' ? {flipbook: v.Flipbook, x: v.Offset?.x || 0, z: v.Offset?.z || 0, loop: v.bLoop !== false} : null;
}

// For the server. dir: where finished sheets (PNG) and frame lists are kept; decode(uexp, ubulk) -> {png}.
// looks(): [{id, poses}], everybody who can stand on a stage. picture({look, pose} or {prop}): poseFrames, or null.
// sheet(what, n): the n-th sheet of a picture as a PNG file, or null.
export function stagePictures({cache, pak, dir, decode, props}) {
  let poses = null;
  const all = () => poses ??= characterPoses(cache, pak);
  const keyOf = ({look, pose, prop}) => prop ? 'prop-' + prop : look + '-' + pose;
  function picture(what) {
    const {look, pose, prop} = what, known = prop ? Object.hasOwn(props, prop) : Object.hasOwn(all(), look) && Object.hasOwn(all()[look], pose);
    if (!known) return null;
    const file = path.join(dir, keyOf(what) + '.json');
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
    const p = prop ? propPose(cache, pak, props[prop][1]) : all()[look][pose];
    if (!p) return null;
    const out = poseFrames(p, cache, pak);
    fs.mkdirSync(dir, {recursive: true});
    fs.writeFileSync(file + '.tmp', JSON.stringify(out)); fs.renameSync(file + '.tmp', file);
    return out;
  }
  return {
    // The looks of the game's database that have pictures of their own and are somebody, not a bottle or a wagon.
    looks: db => Object.keys(db.CharacterVisualDetails).filter(k => all()[k]?.Idle && !/^(Bottle|Can|Meta|NPCCrowd|Wagon|WindWagon|GoldNugget)/.test(k)).map(k => ({id: k, poses: Object.keys(all()[k])})),
    picture,
    sheet(what, n) {
      const rel = picture(what)?.sheets[n];
      if (!rel) return null;
      const file = path.join(dir, path.posix.basename(rel) + '.png');
      if (!fs.existsSync(file)) {
        const bulk = path.join(cache, rel + '.ubulk');
        fs.writeFileSync(file + '.tmp', decode(path.join(cache, rel + '.uexp'), fs.existsSync(bulk) ? bulk : null).png); fs.renameSync(file + '.tmp', file);
      }
      return file;
    },
  };
}
