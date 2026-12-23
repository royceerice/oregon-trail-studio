// The standing places of a story's stage directions (scene.stage) as rows of the game's own table of places,
// DT_SpawnPositions. A row is one offset from the party's wagon: x ahead (the party walks to the left of the
// screen), y away from the viewer, z up. The game finds a place by its row name, so a story can have places of its
// own. No row of the game is changed, and stories in one pack share the table.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readPackage, writePackage, dataTableRows, readProps, putName} from './map-asset.mjs';
import {stagePlaces, placeName, poseName, whoName} from './public/stage-rules.mjs';
import {characterPoses} from './stage-sprites.mjs';

export const PLACE_TABLE = 'TheOregonTrail/Content/DataTables/DT_SpawnPositions';
const TEMPLATE = 'Default_NPC'; // any row will do: all have the one offset

// places: [{x, y}] -> the table with a row for each that is not there yet, or null when nothing is new.
export function addPlaceRows(dir, places) {
  const pkg = readPackage(path.join(dir, PLACE_TABLE + '.uasset'), path.join(dir, PLACE_TABLE + '.uexp'));
  const e = pkg.exports.find(x => pkg.className(x) === 'DataTable'), {rows: all} = dataTableRows(pkg), u = pkg.data(e), at = x => x - e.offset;
  const names = new Set(all.map(r => r.name.toLowerCase())), i = all.findIndex(r => r.name === TEMPLATE), t = all[i];
  const offset = t?.props.find(p => /^Offset(_|$)/.test(p.name));
  assert(offset?.type === 'StructProperty' && offset.struct === 'Vector' && all[i + 1], 'Unsupported game version: standing places look different.');
  const start = at(t.offset) - 8, added = [];
  for (const p of places) {
    const name = placeName(p);
    if (names.has(name.toLowerCase())) continue;
    names.add(name.toLowerCase());
    const row = Buffer.from(u.subarray(start, at(all[i + 1].offset) - 8)), o = at(offset.valueOffset) - start;
    putName(pkg, row, 0, name);
    [p.x, p.y, 0].forEach((v, k) => row.writeFloatLE(v, o + 4 * k));
    added.push(row);
  }
  if (!added.length) return null;
  const lastEnd = readProps(pkg, u, at(all.at(-1).offset), u.length).end, countAt = at(all[0].offset) - 12;
  assert.equal(u.readInt32LE(countAt), all.length);
  const data = Buffer.concat([u.subarray(0, lastEnd), ...added, u.subarray(lastEnd)]);
  data.writeInt32LE(all.length + added.length, countAt);
  e.data = data;
  return writePackage(pkg);
}

function ensurePlaces(cache, pak) {
  if (['.uasset', '.uexp'].every(x => fs.existsSync(path.join(cache, PLACE_TABLE + x)))) return;
  if (!pak || !fs.existsSync(pak)) throw Error('The standing places are not extracted. Provide the game pak.');
  execFileSync(fileURLToPath(new URL('./tools/repak.exe', import.meta.url)), ['unpack', '-q', '-f', '-o', cache, '-i', PLACE_TABLE + '.uasset', '-i', PLACE_TABLE + '.uexp', pak]);
}

// The looks and poses a story's stage uses must be the game's own.
function checkCast(project, db, cache, pak) {
  const steps = (project.scenes || []).flatMap(s => (s.stage || []).map(d => [s, d])), cast = project.cast || [];
  if (!steps.length) return;
  const poses = characterPoses(cache, pak), known = new Set(Object.values(poses).flatMap(Object.keys));
  for (const [s, d] of steps) {
    const c = cast.find(x => x.id === d.who), where = (s.title || 'Untitled scene') + ': ';
    if (c && (!db.CharacterVisualDetails[c.look] || !poses[c.look]?.Idle)) throw Error(where + 'the game has no look ' + c.look + ' for ' + c.name + '.');
    if (c && (d.from || d.to || d.do === 'walk') && !poses[c.look].Walk) throw Error(where + c.name + ' cannot walk: the game has no walking pictures of this look.');
    if (d.do === 'pose' && !(c ? poses[c.look][d.pose] : known.has(d.pose))) throw Error(where + whoName(project, d.who) + ' has no pose “' + poseName(d.pose) + '”.');
  }
}

// tableDir(rel): the stage when an earlier build already added rows, else the cache. Returns [file, data] pairs.
export function compileStagePlaces(project, db, cache, tableDir, {pak} = {}) {
  checkCast(project, db, cache, pak);
  const places = stagePlaces(project);
  if (!places.length) return [];
  ensurePlaces(cache, pak);
  const T = addPlaceRows(tableDir(PLACE_TABLE), places);
  return T ? [[PLACE_TABLE + '.uasset', T.uasset], [PLACE_TABLE + '.uexp', T.uexp]] : [];
}
