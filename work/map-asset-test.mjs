// Offline checks for map-asset.mjs: byte-identical round trips and name hashes.
// Usage: node work/map-asset-test.mjs <dir containing extracted TheOregonTrail/...>
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {readPackage, writePackage, nameHash, dataTableRows} from '../map-asset.mjs';

const root = process.argv[2] || 'cache/extracted';
const files = [
  'TheOregonTrail/Content/UI/Map/Layouts/WBP_Maps_Layout_1',
  'TheOregonTrail/Content/UI/Map/Layouts/WBP_Maps_Layout_2',
  'TheOregonTrail/Content/UI/Map/WBP_Map_Base_Layout',
  'TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_LegS01_Background',
  'TheOregonTrail/Content/DataTables/DT_LegLocationVisuals',
];
let hashes = 0;
for (const rel of files) {
  const base = path.join(root, rel);
  if (!fs.existsSync(base + '.uasset')) { console.log('skip', rel); continue; }
  const pkg = readPackage(base + '.uasset', base + '.uexp');
  const out = writePackage(pkg);
  assert(out.uasset.equals(pkg.b), rel + ' header round trip');
  assert(out.uexp.equals(pkg.u), rel + ' data round trip');
  pkg.names.forEach((s, i) => { assert.equal(nameHash(s), pkg.nameHashes[i], 'hash ' + s); hashes++; });
  console.log('ok', rel, pkg.exports.length, 'exports');
}
const dt = readPackage(path.join(root, files[4]) + '.uasset', path.join(root, files[4]) + '.uexp');
assert(dataTableRows(dt).rows.some(r => r.name === 'Leg1_FortKearny'));
console.log('name hashes verified', hashes);
