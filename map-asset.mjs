// Standalone reader/writer for cooked UE4.27 packages (unversioned header, tagged properties),
// as shipped in The Oregon Trail (2022). Used by native-map.mjs.
// readPackage() parses the header; writePackage() re-serializes it after names, imports or exports
// were appended or export data changed. Existing indices never move, so all references stay valid.
import fs from 'node:fs';

export function readPackage(uassetPath, uexpPath) {
  const b = Buffer.isBuffer(uassetPath) ? uassetPath : fs.readFileSync(uassetPath);
  const u = Buffer.isBuffer(uexpPath) ? uexpPath : uexpPath ? fs.readFileSync(uexpPath) : Buffer.alloc(0);
  if (b.readUInt32LE(0) !== 0x9e2a83c1) throw Error('Not an Unreal package');
  let p = 4;
  const at = {};
  const i32 = key => { if (key) at[key] = p; const v = b.readInt32LE(p); p += 4; return v; };
  const fstr = () => {
    const n = b.readInt32LE(p); p += 4;
    if (n === 0) return '';
    if (n < 0) { const s = b.toString('utf16le', p, p - n * 2 - 2); p += -n * 2; return s; }
    const s = b.toString('latin1', p, p + n - 1); p += n; return s;
  };
  const legacy = i32();
  if (legacy !== -7) throw Error('Unsupported legacy version ' + legacy);
  i32(); const ue4 = i32(); i32();
  const customCount = i32(); p += customCount * 20;
  const totalHeaderSize = i32('totalHeaderSize');
  fstr();
  const packageFlags = b.readUInt32LE(p); p += 4;
  const nameCount = i32('nameCount'), nameOffset = i32('nameOffset');
  if (!(packageFlags & 0x80000000)) fstr(); // LocalizationId when not FilterEditorOnly
  const gatherCount = i32(); i32();
  const exportCount = i32('exportCount'), exportOffset = i32('exportOffset'), importCount = i32('importCount'), importOffset = i32('importOffset');
  const dependsOffset = i32('dependsOffset');
  const softCount = i32(); i32(); const searchable = i32(); const thumbs = i32();
  p += 16; // Guid
  const genCount = i32(); at.generations = p; p += genCount * 8;
  p += 10; fstr(); p += 10; fstr(); // saved-by and compatible engine versions
  i32(); const chunks = i32(); i32(); const additional = i32();
  const assetRegistryOffset = i32('assetRegistryOffset');
  at.bulkDataStart = p; p += 8;
  const worldTile = i32();
  const chunkIdCount = i32(); p += chunkIdCount * 4;
  const preloadCount = i32('preloadCount'), preloadOffset = i32('preloadOffset');
  if (gatherCount || softCount || searchable || thumbs || chunks || additional || worldTile || nameOffset !== p)
    throw Error('Package layout not supported by map-asset.mjs');
  const names = [], nameHashes = [];
  p = nameOffset;
  for (let j = 0; j < nameCount; j++) { names.push(fstr()); nameHashes.push(b.readUInt32LE(p)); p += 4; }
  const fname = (buf, o) => { const s = names[buf.readInt32LE(o)]; const n = buf.readInt32LE(o + 4); return n ? s + '_' + (n - 1) : s; };
  const imports = [];
  for (let j = 0; j < importCount; j++) {
    const o = importOffset + 28 * j;
    imports.push({ raw: Buffer.from(b.subarray(o, o + 28)), classPackage: fname(b, o), className: fname(b, o + 8), outer: b.readInt32LE(o + 16), name: fname(b, o + 20) });
  }
  const preload = [];
  for (let j = 0; j < preloadCount; j++) preload.push(b.readInt32LE(preloadOffset + 4 * j));
  const exports = [];
  let dp = dependsOffset;
  for (let j = 0; j < exportCount; j++) {
    const o = exportOffset + 104 * j;
    const size = Number(b.readBigInt64LE(o + 28)), offset = Number(b.readBigInt64LE(o + 36)) - totalHeaderSize;
    const first = b.readInt32LE(o + 84), counts = [88, 92, 96, 100].map(k => b.readInt32LE(o + k));
    const deps = []; let k = first;
    for (const c of counts) { deps.push(first < 0 ? [] : preload.slice(k, k + c)); k += c; }
    const dn = b.readInt32LE(dp); const depends = []; for (let q = 0; q < dn; q++) depends.push(b.readInt32LE(dp + 4 + 4 * q)); dp += 4 + 4 * dn;
    exports.push({
      index: j + 1, raw: Buffer.from(b.subarray(o, o + 104)), classIndex: b.readInt32LE(o), superIndex: b.readInt32LE(o + 4), templateIndex: b.readInt32LE(o + 8),
      outer: b.readInt32LE(o + 12), name: fname(b, o + 16), flags: b.readUInt32LE(o + 24),
      size, offset, headerOffset: o, deps, depends, noDeps: first < 0,
    });
  }
  if (dp !== assetRegistryOffset || assetRegistryOffset > preloadOffset || preloadOffset + 4 * preloadCount !== totalHeaderSize)
    throw Error('Unexpected header section order');
  const pkg = {
    b, u, ue4, names, nameHashes, imports, exports, totalHeaderSize, fname, at,
    summary: Buffer.from(b.subarray(0, nameOffset)), assetRegistry: Buffer.from(b.subarray(assetRegistryOffset, preloadOffset)),
    tail: Buffer.from(u.subarray(u.length - 4)),
  };
  pkg.ref = i => i > 0 ? exports[i - 1]?.name : i < 0 ? imports[-i - 1]?.name : null;
  pkg.className = e => pkg.ref(e.classIndex);
  pkg.path = i => { const parts = []; while (i) { const x = i > 0 ? exports[i - 1] : imports[-i - 1]; if (!x) break; parts.unshift(x.name); i = x.outer; } return parts.join('.'); };
  pkg.nameIndex = s => names.indexOf(s);
  pkg.data = e => e.data ?? u.subarray(e.offset, e.offset + e.size);
  return pkg;
}

// --- FName hashes stored next to each name (UE4.27 FNameEntrySerialized) ---
const crcRef = new Uint32Array(256), crcDep = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcRef[n] = c >>> 0;
  let d = n << 24; for (let k = 0; k < 8; k++) d = d & 0x80000000 ? (d << 1) ^ 0x04c11db7 : d << 1; crcDep[n] = d >>> 0;
}
export function nameHash(s) {
  let dep = 0, crc = 0xffffffff;
  for (const ch of s) {
    const c = ch.codePointAt(0), up = ch.toUpperCase().codePointAt(0);
    dep = ((dep >>> 8) & 0x00ffffff) ^ crcDep[(dep ^ up) & 0xff];
    let v = c;
    for (let k = 0; k < 4; k++) { crc = (crc >>> 8) ^ crcRef[(crc ^ v) & 0xff]; v >>>= 8; }
  }
  crc = ~crc >>> 0;
  return ((dep & 0xffff) | ((crc & 0xffff) << 16)) >>> 0;
}

// Append a name if missing; returns its index.
export function addName(pkg, s) {
  let i = pkg.names.indexOf(s);
  if (i < 0) { i = pkg.names.push(s) - 1; pkg.nameHashes.push(nameHash(s)); }
  return i;
}
// Rename an existing name entry in place (keeps every index that refers to it).
export function renameName(pkg, from, to) {
  const i = pkg.names.indexOf(from);
  if (i < 0) throw Error('Name not in package: ' + from);
  if (pkg.names.includes(to)) throw Error('Name already in package: ' + to);
  pkg.names[i] = to; pkg.nameHashes[i] = nameHash(to);
}
// Write an FName (index + number) into buf at o. "Foo_3" is stored as Foo with number 4 only when asked.
export function putName(pkg, buf, o, s, number = 0) { buf.writeInt32LE(addName(pkg, s), o); buf.writeInt32LE(number, o + 4); }

// Append an import (or return the existing one). outer: package index of the outer import.
export function addImport(pkg, classPackage, className, outer, name) {
  const found = pkg.imports.findIndex(x => x.classPackage === classPackage && x.className === className && x.outer === outer && x.name === name);
  if (found >= 0) return -(found + 1);
  const raw = Buffer.alloc(28);
  putName(pkg, raw, 0, classPackage); putName(pkg, raw, 8, className); raw.writeInt32LE(outer, 16); putName(pkg, raw, 20, name);
  pkg.imports.push({raw, classPackage, className, outer, name});
  return -pkg.imports.length;
}
// Clone an export. data: new serialized bytes. Returns the new 1-based export index.
export function addExport(pkg, from, { name, outer = from.outer, data, deps }) {
  const raw = Buffer.from(from.raw);
  putName(pkg, raw, 16, name);
  raw.writeInt32LE(outer, 12);
  const e = { ...from, raw, name, outer, data, deps: deps ?? from.deps.map(d => [...d]), depends: [], index: pkg.exports.length + 1 };
  pkg.exports.push(e);
  return e.index;
}

export function writePackage(pkg) {
  const nameBlobs = pkg.names.map((s, i) => {
    const ascii = /^[\x00-\x7f]*$/.test(s);
    const str = ascii ? Buffer.from(s + '\0', 'latin1') : Buffer.from(s + '\0', 'utf16le');
    const head = Buffer.alloc(4); head.writeInt32LE(ascii ? str.length : -(str.length / 2));
    const hash = Buffer.alloc(4); hash.writeUInt32LE(pkg.nameHashes[i] >>> 0);
    return Buffer.concat([head, str, hash]);
  });
  const names = Buffer.concat(nameBlobs);
  const nameOffset = pkg.summary.length;
  const importOffset = nameOffset + names.length;
  const exportOffset = importOffset + 28 * pkg.imports.length;
  const dependsOffset = exportOffset + 104 * pkg.exports.length;
  const depends = Buffer.concat(pkg.exports.map(e => { const x = Buffer.alloc(4 + 4 * e.depends.length); x.writeInt32LE(e.depends.length); e.depends.forEach((d, q) => x.writeInt32LE(d, 4 + 4 * q)); return x; }));
  const assetRegistryOffset = dependsOffset + depends.length;
  const preloadOffset = assetRegistryOffset + pkg.assetRegistry.length;
  const preload = [];
  const firsts = pkg.exports.map(e => { if (e.noDeps) return -1; const f = preload.length; for (const d of e.deps) preload.push(...d); return f; });
  const totalHeaderSize = preloadOffset + 4 * preload.length;
  const datas = pkg.exports.map(e => pkg.data(e));
  let cursor = totalHeaderSize;
  const exportTable = Buffer.concat(pkg.exports.map((e, j) => {
    const raw = Buffer.from(e.raw);
    raw.writeBigInt64LE(BigInt(datas[j].length), 28);
    raw.writeBigInt64LE(BigInt(cursor), 36);
    cursor += datas[j].length;
    raw.writeInt32LE(firsts[j], 84);
    [88, 92, 96, 100].forEach((k, q) => raw.writeInt32LE(e.noDeps ? 0 : e.deps[q].length, k));
    return raw;
  }));
  const summary = Buffer.from(pkg.summary);
  const set = (key, v) => summary.writeInt32LE(v, pkg.at[key]);
  set('totalHeaderSize', totalHeaderSize); set('nameCount', pkg.names.length); set('nameOffset', nameOffset);
  set('exportCount', pkg.exports.length); set('exportOffset', exportOffset);
  set('importCount', pkg.imports.length); set('importOffset', importOffset);
  set('dependsOffset', dependsOffset); set('assetRegistryOffset', assetRegistryOffset);
  set('preloadCount', preload.length); set('preloadOffset', preloadOffset);
  summary.writeInt32LE(pkg.exports.length, pkg.at.generations); summary.writeInt32LE(pkg.names.length, pkg.at.generations + 4);
  const uexp = Buffer.concat([...datas, pkg.tail]);
  summary.writeBigInt64LE(BigInt(totalHeaderSize + uexp.length - 4), pkg.at.bulkDataStart);
  const pre = Buffer.alloc(4 * preload.length); preload.forEach((v, q) => pre.writeInt32LE(v, 4 * q));
  const uasset = Buffer.concat([summary, names, ...pkg.imports.map(x => x.raw), exportTable, depends, pkg.assetRegistry, pre]);
  if (uasset.length !== totalHeaderSize) throw Error('Header size mismatch');
  return { uasset, uexp };
}

// Parse tagged properties starting at buf offset o. Returns {props, end}.
// Each prop: {name,type,size,arrayIndex,valueOffset,value,...}
export function readProps(pkg, buf, o, limit = buf.length) {
  const props = [];
  while (o + 8 <= limit) {
    const name = pkg.fname(buf, o); o += 8;
    if (name === 'None') break;
    const type = pkg.fname(buf, o); o += 8;
    const size = buf.readInt32LE(o), arrayIndex = buf.readInt32LE(o + 4); o += 8;
    const prop = { name, type, size, arrayIndex };
    if (type === 'StructProperty') { prop.struct = pkg.fname(buf, o); o += 24; }
    else if (type === 'BoolProperty') { prop.value = buf[o] !== 0; prop.boolOffset = o; o += 1; }
    else if (type === 'ByteProperty' || type === 'EnumProperty') { prop.enum = pkg.fname(buf, o); o += 8; }
    else if (type === 'ArrayProperty' || type === 'SetProperty') { prop.inner = pkg.fname(buf, o); o += 8; }
    else if (type === 'MapProperty') { prop.inner = pkg.fname(buf, o); prop.valueType = pkg.fname(buf, o + 8); o += 16; }
    if (buf[o]) o += 17; else o += 1;
    prop.valueOffset = o;
    prop.value ??= readValue(pkg, buf, prop, o);
    o += size;
    props.push(prop);
  }
  return { props, end: o };
}

const simpleStructs = {
  Vector2D: (buf, o) => ({ x: buf.readFloatLE(o), y: buf.readFloatLE(o + 4) }),
  Vector: (buf, o) => ({ x: buf.readFloatLE(o), y: buf.readFloatLE(o + 4), z: buf.readFloatLE(o + 8) }),
  LinearColor: (buf, o) => ({ r: buf.readFloatLE(o), g: buf.readFloatLE(o + 4), b: buf.readFloatLE(o + 8), a: buf.readFloatLE(o + 12) }),
  Vector4: (buf, o) => ({ x: buf.readFloatLE(o), y: buf.readFloatLE(o + 4), z: buf.readFloatLE(o + 8), w: buf.readFloatLE(o + 12) }),
  IntPoint: (buf, o) => ({ x: buf.readInt32LE(o), y: buf.readInt32LE(o + 4) }),

  Guid: (buf, o) => buf.toString('hex', o, o + 16),
};

function readFString(buf, o) {
  const n = buf.readInt32LE(o);
  if (n === 0) return { s: '', len: 4 };
  if (n < 0) return { s: buf.toString('utf16le', o + 4, o + 4 - n * 2 - 2), len: 4 - n * 2 };
  return { s: buf.toString('latin1', o + 4, o + 3 + n), len: 4 + n };
}

// FText: flags, history, then history-specific data. Returns the value and its byte length.
function readTextAt(pkg, buf, o) {
  const history = buf.readInt8(o + 4); let q = o + 5;
  if (history === -1) { const has = buf.readInt32LE(q); q += 4; if (!has) return { v: { none: true }, len: q - o }; const c = readFString(buf, q); return { v: { culture: c.s }, len: q + c.len - o }; }
  if (history === 0) { const ns = readFString(buf, q); q += ns.len; const key = readFString(buf, q); q += key.len; const src = readFString(buf, q); q += src.len; return { v: { ns: ns.s, key: key.s, source: src.s }, len: q - o }; }
  if (history === 11) { const table = pkg.fname(buf, q); q += 8; const key = readFString(buf, q); q += key.len; return { v: { table, key: key.s }, len: q - o }; }
  throw Error('Unsupported text history ' + history);
}
function readText(pkg, buf, o) { return readTextAt(pkg, buf, o).v; }


export function readValue(pkg, buf, prop, o) {
  const { type, size } = prop;
  switch (type) {
    case 'IntProperty': return buf.readInt32LE(o);
    case 'UInt32Property': return buf.readUInt32LE(o);
    case 'Int64Property': return Number(buf.readBigInt64LE(o));
    case 'FloatProperty': return buf.readFloatLE(o);
    case 'DoubleProperty': return buf.readDoubleLE(o);
    case 'NameProperty': return pkg.fname(buf, o);
    case 'StrProperty': return readFString(buf, o).s;
    case 'TextProperty': return readText(pkg, buf, o);
    case 'ObjectProperty': case 'ClassProperty': case 'WeakObjectProperty': case 'InterfaceProperty': {
      const i = buf.readInt32LE(o); return { ref: i, path: pkg.path(i) };
    }
    case 'SoftObjectProperty': case 'SoftClassProperty': {
      return { soft: pkg.fname(buf, o), sub: readFString(buf, o + 8).s };
    }
    case 'ByteProperty': return size === 1 ? buf[o] : pkg.fname(buf, o);
    case 'EnumProperty': return pkg.fname(buf, o);
    case 'StructProperty': {
      if (simpleStructs[prop.struct]) return simpleStructs[prop.struct](buf, o);
      return readProps(pkg, buf, o, o + size).props;
    }
    case 'ArrayProperty': case 'SetProperty': {
      let q = o; if (type === 'SetProperty') q += 4;
      const count = buf.readInt32LE(q); q += 4;
      const out = [];
      if (prop.inner === 'StructProperty') {
        const inner = { name: pkg.fname(buf, q) }; q += 8; q += 8; const isz = buf.readInt32LE(q); q += 8;
        const struct = pkg.fname(buf, q); q += 24; q += 1;
        prop.innerStruct = struct;
        for (let j = 0; j < count; j++) {
          if (simpleStructs[struct]) { out.push({ offset: q, value: simpleStructs[struct](buf, q) }); q += { Vector2D: 8, Vector: 12, LinearColor: 16, Vector4: 16, IntPoint: 8, Guid: 16 }[struct]; }
          else { const r = readProps(pkg, buf, q, o + size); out.push({ offset: q, value: r.props }); q = r.end; }
        }
        return out;
      }
      const widths = { ObjectProperty: 4, IntProperty: 4, FloatProperty: 4, NameProperty: 8, BoolProperty: 1, ByteProperty: 1, SoftObjectProperty: null, StrProperty: null, TextProperty: null, EnumProperty: 8 };
      for (let j = 0; j < count; j++) {
        const fake = { type: prop.inner, size: widths[prop.inner] ?? 0 };
        if (prop.inner === 'BoolProperty') { out.push(buf[q] !== 0); q += 1; continue; }
        const v = readValue(pkg, buf, fake, q);
        out.push({ offset: q, value: v });
        if (prop.inner === 'StrProperty') q += readFString(buf, q).len;
        else if (prop.inner === 'SoftObjectProperty') q += 8 + readFString(buf, q + 8).len;
        else if (prop.inner === 'TextProperty') q += readTextAt(pkg, buf, q).len;
        else q += widths[prop.inner] ?? (() => { throw Error('array of ' + prop.inner); })();
      }
      return out;
    }
    case 'MapProperty': return { raw: size };
    default: return { raw: size };
  }
}

export function exportProps(pkg, e) {
  return readProps(pkg, pkg.u, e.offset, e.offset + e.size);
}

// DataTable: tagged props of the table object, then int32 count + rows.
export function dataTableRows(pkg) {
  const e = pkg.exports.find(x => pkg.className(x) === 'DataTable');
  if (!e) throw Error('No DataTable export');
  const head = exportProps(pkg, e);
  let o = head.end + 4; // skip HasGuid int
  const count = pkg.u.readInt32LE(o); o += 4;
  const rows = [];
  for (let j = 0; j < count; j++) {
    const name = pkg.fname(pkg.u, o); o += 8;
    const r = readProps(pkg, pkg.u, o, e.offset + e.size);
    rows.push({ name, offset: o, props: r.props });
    o = r.end;
  }
  return { table: head.props, rows };
}

export function simplify(props) {
  const out = {};
  for (const p of props) {
    let v = p.value;
    if (p.type === 'StructProperty' && Array.isArray(v)) v = simplify(v);
    else if (p.type === 'ArrayProperty' || p.type === 'SetProperty') v = v.map(x => Array.isArray(x?.value) ? simplify(x.value) : x?.value ?? x);
    else if (v && typeof v === 'object' && 'path' in v) v = v.path;
    else if (v && typeof v === 'object' && 'soft' in v) v = v.soft + (v.sub ? ':' + v.sub : '');
    out[p.arrayIndex ? p.name + '[' + p.arrayIndex + ']' : p.name] = v;
  }
  return out;
}
