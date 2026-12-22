// Curved wagon roads on the native leg map.
//
// The stock wagon moves with one BP_Tween running a linear canvas-position easing from its rest
// point to the next pin (WBP_Map_Base_Layout.PlayDepartAnimation), so it can only go straight.
// A tween runs all of its easings in parallel, and the easing library offers EaseIn (alpha^2).
// A quadratic Bezier from P0 through control C to P1 decomposes exactly into
//     slot position:      P0 -> P1 - D   linear
//     render translation: 0  -> D        EaseIn (t^2)
// with D = P0 + P1 - 2C, so visual(t) = P0 + t(P1 - P0) - t(1 - t)D = Bezier(t).
//
// patchBaseLayout() rewrites two functions of WBP_Map_Base_Layout:
//   PlayDepartAnimation: target -= D; adds a WidgetTransform easing (EaseIn) to the tween.
//   CompleteWagonAnimation: folds the final translation into the slot position, resets it.
// D comes from the destination node's RenderTransformPivot, stored as D + (0.5, 0.5). Map nodes
// never change their own render transform (only their OptionButton is scaled), so the pivot
// has no visual effect. Stock nodes keep the default pivot (0.5, 0.5): D = 0, stock roads stay
// exactly as before on every leg.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {readPackage, writePackage, addName, addImport} from './map-asset.mjs';

export const BASE_LAYOUT = 'TheOregonTrail/Content/UI/Map/WBP_Map_Base_Layout';
export const PIVOT_BIAS = 0.5;

// --- Kismet assembly: every piece carries its serialized bytes (d) and in-memory size (m). ------
// Cooked 4.27, 64-bit: object refs 4 -> 8 bytes, FNames 8 -> 12, property paths -> one pointer.
const X = (d, m) => ({d: Buffer.from(d), m});
const cat = (...p) => ({d: Buffer.concat(p.map(x => x.d)), m: p.reduce((s, x) => s + x.m, 0)});
const op = b => X([b], 1);
const i32 = v => { const b = Buffer.alloc(4); b.writeInt32LE(v); return X(b, 4); };
const f32 = v => { const b = Buffer.alloc(4); b.writeFloatLE(v); return X(b, 4); };
const ref = v => { const b = Buffer.alloc(4); b.writeInt32LE(v); return X(b, 8); };

function kismet(pkg) {
  const fname = s => { const b = Buffer.alloc(8); b.writeInt32LE(addName(pkg, s)); return X(b, 12); };
  const fpath = (names, owner) => { const b = Buffer.alloc(4 + 8 * names.length + 4); b.writeInt32LE(names.length); names.forEach((n, j) => b.writeInt32LE(addName(pkg, n), 4 + 8 * j)); b.writeInt32LE(owner, 4 + 8 * names.length); return X(b, 8); };
  const k = {
    fname, fpath,
    none: X(Buffer.alloc(8), 8),                                   // empty FFieldPath
    local: (n, fn) => cat(op(0x00), fpath([n], fn)),
    inst: (n, owner) => cat(op(0x01), fpath([n], owner)),
    self: op(0x17),
    float: v => cat(op(0x1E), f32(v)),
    byte: v => X([0x24, v], 2),
    math: (fn, ...a) => cat(op(0x68), ref(fn), ...a, op(0x16)),     // EX_CallMath
    final: (fn, ...a) => cat(op(0x1C), ref(fn), ...a, op(0x16)),    // EX_FinalFunction
    named: (n, ...a) => cat(op(0x45), fname(n), ...a, op(0x16)),    // EX_LocalVirtualFunction
    // obj.call / obj.prop: EX_Context <object> <skip: memory size of the r-value> <r-value path> <r-value>
    ctx: (obj, rv, rvPath = k.none) => cat(op(0x19), obj, i32(rv.m), rvPath, rv),
    struct: (s, size, ...a) => cat(op(0x2F), ref(s), i32(size), ...a, op(0x30)),
    member: (names, owner, e) => cat(op(0x42), fpath(names, owner), e),
    array: (target, ...a) => cat(op(0x31), target, ...a, op(0x32)),
  };
  return k;
}

function script(pkg, e, name) {
  const u = pkg.data(e);
  for (const trailer of [12, 14]) {
    const end = u.length - trailer;
    if (u[end - 1] !== 0x53) continue;
    for (let n = 1; n < u.length - 20; n++)
      if (u.readInt32LE(end - n - 4) === n) return {u, start: end - n, end, mem: u.readInt32LE(end - n - 8)};
  }
  throw Error(name + ' bytecode not found');
}

// Splice new statements into a script. Untouched bytes keep their in-memory size, so the new
// in-memory total is the old one plus the change; the function has no jumps to relocate.
function splice(e, s, edits) {
  let d = [], cursor = s.start, mem = s.mem;
  for (const {at, remove = null, insert} of edits) {
    d.push(s.u.subarray(cursor, at), insert.d);
    mem += insert.m - (remove?.m ?? 0);
    cursor = at + (remove?.d.length ?? 0);
  }
  d.push(s.u.subarray(cursor, s.end));
  const body = Buffer.concat(d);
  const data = Buffer.concat([s.u.subarray(0, s.start), body, s.u.subarray(s.end)]);
  data.writeInt32LE(mem, s.start - 8);
  data.writeInt32LE(body.length, s.start - 4);
  e.data = data;
  return mem;
}

// Exact, unique byte pattern inside the script (guards against a changed game asset).
function find(s, pattern, what) {
  const at = s.u.indexOf(pattern.d, s.start);
  assert(at >= s.start && at + pattern.d.length <= s.end, 'Unexpected ' + what);
  const again = s.u.indexOf(pattern.d, at + 1);
  assert(again < 0 || again >= s.end, 'Ambiguous ' + what);
  return at;
}

export function patchBaseLayout(cache) {
  const base = path.join(cache, BASE_LAYOUT);
  const pkg = readPackage(base + '.uasset', base + '.uexp');
  const k = kismet(pkg);
  const exp = n => pkg.exports.findIndex(e => e.name === n && pkg.className(e) === 'Function') + 1;
  const cls = pkg.exports.findIndex(e => pkg.className(e) === 'WidgetBlueprintGeneratedClass') + 1;
  const imp = p => { const i = pkg.imports.findIndex((_, j) => pkg.path(-(j + 1)) === p); assert(i >= 0, 'Missing import ' + p); return -(i + 1); };
  const Vector2D = imp('/Script/CoreUObject.Vector2D'), Widget = imp('/Script/UMG.Widget');
  const Add = imp('/Script/Engine.KismetMathLibrary.Add_Vector2DVector2D'), Sub = imp('/Script/Engine.KismetMathLibrary.Subtract_Vector2DVector2D');
  const SlotAs = imp('/Script/UMG.WidgetLayoutLibrary.SlotAsCanvasSlot');
  const GetPos = imp('/Script/UMG.CanvasPanelSlot.GetPosition'), SetPos = imp('/Script/UMG.CanvasPanelSlot.SetPosition');
  const Tween = imp('/Game/UI/Base/BPFL_Tween_UtilityFunctions.Default__BPFL_Tween_UtilityFunctions_C');
  const WidgetTransform = addImport(pkg, '/Script/CoreUObject', 'ScriptStruct', imp('/Script/UMG'), 'WidgetTransform'); // UMG_API (Slate/WidgetTransform.h)
  const vec = (x, y) => k.struct(Vector2D, 8, k.float(x), k.float(y));
  const wagon = k.inst('CurrentPosition', cls);
  const translation = () => k.member(['Translation'], WidgetTransform, k.ctx(k.inst('CurrentPosition', cls), k.inst('RenderTransform', Widget), k.fpath(['RenderTransform'], Widget)));
  const resetTranslation = () => k.ctx(k.inst('CurrentPosition', cls), k.named('SetRenderTranslation', vec(0, 0)));

  // PlayDepartAnimation
  {
    const fn = exp('PlayDepartAnimation'), e = pkg.exports[fn - 1], s = script(pkg, e, 'PlayDepartAnimation');
    const L = n => k.local(n, fn);
    const item = 'CallFunc_Array_Get_Item', target = 'CallFunc_Subtract_Vector2DVector2D_ReturnValue', easing = 'CallFunc_MakeCanvasPositionEasing_ReturnValue';
    const pivot = () => k.ctx(L(item), k.inst('RenderTransformPivot', Widget), k.fpath(['RenderTransformPivot'], Widget));
    const easingStmt = cat(op(0x5F), L(easing));                   // EX_LetObj easing = ...
    const oldArray = k.array(L('K2Node_MakeArray_Array'), L(easing));
    const at = find(s, easingStmt, 'PlayDepartAnimation easing'), arr = find(s, oldArray, 'PlayDepartAnimation array');
    assert(at < arr);
    // target = target - pivot + bias     (= target - D)
    const shift = cat(op(0x0F), k.fpath([target], fn), L(target), k.math(Add, k.math(Sub, L(target), pivot()), vec(PIVOT_BIAS, PIVOT_BIAS)));
    const transform = k.struct(WidgetTransform, 28, k.math(Sub, pivot(), vec(PIVOT_BIAS, PIVOT_BIAS)), vec(1, 1), vec(0, 0), k.float(0));
    const curve = k.ctx(cat(op(0x20), ref(Tween)), k.named('MakeWidgetTransformEasing', k.self, wagon, transform, k.byte(5), k.self));
    const newArray = k.array(L('K2Node_MakeArray_Array'), L(easing), curve);
    splice(e, s, [{at, insert: cat(resetTranslation(), shift)}, {at: arr, remove: oldArray, insert: newArray}]);
  }
  // CompleteWagonAnimation: slot position += translation; translation = 0; then the stock body.
  {
    const fn = exp('CompleteWagonAnimation'), e = pkg.exports[fn - 1], s = script(pkg, e, 'CompleteWagonAnimation');
    const slot = () => k.math(SlotAs, k.inst('CurrentPosition', cls));
    const fold = k.ctx(slot(), k.final(SetPos, k.math(Add, k.ctx(slot(), k.final(GetPos)), translation())));
    splice(e, s, [{at: s.start, insert: cat(fold, resetTranslation())}]);
  }
  return writePackage(pkg);
}

// D for each custom destination (canvas units), from its first incoming road's control point.
export function bendVector(p0, p1, c) { return {x: p0.x + p1.x - 2 * c.x, y: p0.y + p1.y - 2 * c.y}; }
export function bezier(p0, p1, D, n = 32) {
  const c = {x: (p0.x + p1.x - D.x) / 2, y: (p0.y + p1.y - D.y) / 2}, out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), q = t * t; out.push({x: a * p0.x + b * c.x + q * p1.x, y: a * p0.y + b * c.y + q * p1.y}); }
  return out;
}
