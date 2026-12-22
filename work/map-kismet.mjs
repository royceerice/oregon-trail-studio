// Minimal UE4.27 Kismet bytecode disassembler used to study the map widgets.
// Usage: node work/map-kismet.mjs <extracted asset path without extension> [FunctionName]
import {readPackage} from '../map-asset.mjs';

export function scriptOf(pkg, e) {
  const u = pkg.u, out = [];
  // Trailer: FunctionFlags, optional RepOffset (FUNC_Net), EventGraphFunction, EventGraphCallOffset.
  for (const trailer of [12, 14]) {
    const end = e.offset + e.size - trailer;
    if (u[end - 1] !== 0x53) continue;
    for (let n = 1; n < e.size - 20; n++) if (u.readInt32LE(end - n - 4) === n && u.readInt32LE(end - n - 8) > 0) out.push({ start: end - n, end });
  }
  return out;
}

export function disassemble(pkg, e) {
  let last = [];
  for (const s of scriptOf(pkg, e)) { const r = disassembleAt(pkg, s); if (!r.at(-1)?.startsWith('!!')) return r; last = r; }
  return last;
}

function disassembleAt(pkg, s) {
  const u = pkg.u; let o = s.start;
  const i32 = () => { const v = u.readInt32LE(o); o += 4; return v; };
  const name = () => { const v = pkg.fname(u, o); o += 8; return v; };
  const obj = () => pkg.ref(i32()) ?? 'null';
  const path = () => { const n = i32(); const parts = []; for (let j = 0; j < n; j++) parts.push(name()); i32(); return parts.join('.'); };
  const params = () => { const a = []; while (u[o] !== 0x16) a.push(expr()); o++; return a; };
  function expr() {
    const at = o - s.start, op = u[o++];
    switch (op) {
      case 0x00: case 0x01: case 0x02: case 0x48: case 0x6C: return path();
      case 0x04: return 'return ' + expr();
      case 0x06: return 'goto ' + i32();
      case 0x07: { const t = i32(); return 'if !(' + expr() + ') goto ' + t; }
      case 0x09: o += 3; return 'assert ' + expr();
      case 0x0B: return 'nop';
      case 0x0F: { path(); const a = expr(); return a + ' = ' + expr(); }
      case 0x12: case 0x19: case 0x1A: { const a = expr(); i32(); path(); return a + '.' + expr(); }
      case 0x13: case 0x2E: case 0x52: case 0x54: case 0x55: { const c = obj(); return 'cast<' + c + '>(' + expr() + ')'; }
      case 0x14: case 0x43: case 0x44: case 0x5F: case 0x60: { const a = expr(); return a + ' = ' + expr(); }
      case 0x15: return 'endparm';
      case 0x17: return 'self';
      case 0x18: i32(); return expr();
      case 0x1B: case 0x45: { const f = name(); return f + '(' + params().join(', ') + ')'; }
      case 0x1C: case 0x46: case 0x68: { const f = obj(); return f + '(' + params().join(', ') + ')'; }
      case 0x63: { const f = obj(); return 'broadcast ' + f + '(' + params().join(', ') + ')'; }
      case 0x1D: return String(i32());
      case 0x1E: { const v = u.readFloatLE(o); o += 4; return String(+v.toFixed(4)); }
      case 0x1F: { const e2 = u.indexOf(0, o); const v = u.toString('latin1', o, e2); o = e2 + 1; return JSON.stringify(v); }
      case 0x34: { let e2 = o; while (u.readUInt16LE(e2)) e2 += 2; const v = u.toString('utf16le', o, e2); o = e2 + 2; return JSON.stringify(v); }
      case 0x20: return 'obj:' + obj();
      case 0x21: return "'" + name() + "'";
      case 0x22: case 0x23: { const v = [u.readFloatLE(o), u.readFloatLE(o + 4), u.readFloatLE(o + 8)]; o += 12; return 'vec(' + v.join(',') + ')'; }
      case 0x24: case 0x2C: return String(u[o++]);
      case 0x25: return '0'; case 0x26: return '1'; case 0x27: return 'true'; case 0x28: return 'false';
      case 0x29: { const t = u[o++]; if (t === 0) return 'text()'; if (t === 1) return 'text(' + [expr(), expr(), expr()].join(',') + ')'; if (t === 2 || t === 3) return 'text(' + expr() + ')'; if (t === 4) { const tb = obj(); return 'text(' + tb + ',' + expr() + ',' + expr() + ')'; } return 'text?'; }
      case 0x2A: return 'null'; case 0x2D: return 'nullif';
      case 0x2B: o += 40; return 'transform';
      case 0x2F: { const st = obj(); i32(); const a = []; while (u[o] !== 0x30) a.push(expr()); o++; return st + '{' + a.join(', ') + '}'; }
      case 0x31: { const t = expr(); const a = []; while (u[o] !== 0x32) a.push(expr()); o++; return t + ' = [' + a.join(', ') + ']'; }
      case 0x33: return 'prop:' + path();
      case 0x35: case 0x36: o += 8; return 'int64';
      case 0x38: { o++; return 'primcast(' + expr() + ')'; }
      case 0x39: { const t = expr(); i32(); const a = []; while (u[o] !== 0x3A) a.push(expr()); o++; return t + ' = set[' + a.join(', ') + ']'; }
      case 0x3B: { const t = expr(); i32(); const a = []; while (u[o] !== 0x3C) a.push(expr()); o++; return t + ' = map[' + a.join(', ') + ']'; }
      case 0x3D: { path(); i32(); const a = []; while (u[o] !== 0x3E) a.push(expr()); o++; return 'setconst[' + a.join(', ') + ']'; }
      case 0x3F: { path(); path(); i32(); const a = []; while (u[o] !== 0x40) a.push(expr()); o++; return 'mapconst[' + a.join(', ') + ']'; }
      case 0x65: { path(); i32(); const a = []; while (u[o] !== 0x66) a.push(expr()); o++; return 'arrayconst[' + a.join(', ') + ']'; }
      case 0x42: { const p = path(); return expr() + '.' + p.split('.').pop(); }
      case 0x4B: return 'delegate ' + name();
      case 0x4C: return 'push ' + i32();
      case 0x4D: return 'pop';
      case 0x4E: return 'computedjump ' + expr();
      case 0x4F: return 'popifnot ' + expr();
      case 0x50: case 0x5A: case 0x5E: return 'trace';
      case 0x51: return 'iface(' + expr() + ')';
      case 0x53: return 'end';
      case 0x5B: return 'skipconst ' + i32();
      case 0x5C: case 0x62: { const a = expr(); return a + ' += ' + expr(); }
      case 0x5D: return 'clear ' + expr();
      case 0x61: { const f = name(); const a = expr(); return 'bind ' + f + ' ' + a + ' ' + expr(); }
      case 0x64: { path(); return 'persist ' + expr(); }
      case 0x67: return 'soft(' + expr() + ')';
      case 0x69: { const n = u.readUInt16LE(o); o += 2; i32(); const idx = expr(); const cs = []; for (let j = 0; j < n; j++) { const c = expr(); i32(); cs.push(c + ':' + expr()); } return 'switch(' + idx + '){' + cs.join(';') + ';default:' + expr() + '}'; }
      case 0x6A: { const t = u[o++]; if (t === 4) name(); return 'instr'; }
      case 0x6B: { const a = expr(); return a + '[' + expr() + ']'; }
      case 0x6D: return 'fieldpath(' + expr() + ')';
      default: throw Error('opcode 0x' + op.toString(16) + ' at ' + at);
    }
  }
  const out = [];
  try { while (o < s.end) { const at = o - s.start; const x = expr(); out.push(at + ': ' + x); if (x === 'end') break; } }
  catch (err) { out.push('!! ' + err.message + ' near ' + (o - s.start) + ' ' + u.subarray(o - 24, o + 8).toString('hex')); }
  return out;
}

if (import.meta.url === 'file:///' + process.argv[1].replaceAll('\\', '/')) {
  const base = process.argv[2];
  const pkg = readPackage(base + '.uasset', base + '.uexp');
  for (const e of pkg.exports) {
    if (pkg.className(e) !== 'Function') continue;
    if (process.argv[3] && !new RegExp(process.argv[3]).test(e.name)) continue;
    console.log('== ' + e.name);
    for (const l of disassemble(pkg, e)) console.log('  ' + l);
  }
}
