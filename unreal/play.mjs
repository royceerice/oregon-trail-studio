// Plays the rules of a minigame (forge.mjs) without Unreal, for tests: the same steps as plain JavaScript, with every
// call to a widget left out. play(rules) -> {vars, run(name), event(name, inputs), key(name, key)}.
const OPS = {
  '+': (a, b) => `(${a}+${b})`, '-': (a, b) => `(${a}-(${b}))`, '*': (a, b) => `(${a}*${b})`, '/': (a, b) => `(${a}/${b})`, '%': (a, b) => `(${a}%${b})`, '<': (a, b) => `(${a}<${b})`, '>': (a, b) => `(${a}>${b})`, '<=': (a, b) => `(${a}<=${b})`, '>=': (a, b) => `(${a}>=${b})`,
  and: (a, b) => `(${a}&&${b})`, or: (a, b) => `(${a}||${b})`, not: a => `!${a}`, min: (a, b) => `Math.min(${a},${b})`, max: (a, b) => `Math.max(${a},${b})`, abs: a => `Math.abs(${a})`, sin: a => `Math.sin(${a})`, floor: a => `Math.floor(${a})`, whole: a => `Math.trunc(${a})`, float: a => a,
  choose: (p, a, b) => `(${p}?${a}:${b})`, xy: (x, y) => `[${x},${y}]`, random: (a, b) => `(${a}+rand()*(${b}-${a}))`, randomWhole: (a, b) => `(${a}+Math.floor(rand()*(${b}-${a}+1)))`, toward: (now, to, dt, speed) => `toward(${now},${to},${dt},${speed})`,
};
const toward = (now, to, dt, speed) => { const d = to - now, step = dt * speed; return Math.abs(d) <= step ? to : now + Math.sign(d) * step; };
export function play({variables, functions, events}, rand = Math.random) {
  const vars = {...variables};
  const known = k => { if (!(k in vars)) throw Error('No variable ' + k); return 'v.' + k; };
  const value = v => {
    if (typeof v === 'string') return v[0] === '@' ? 'i.' + v.slice(1) : v[0] === '$' ? known(v.slice(1)) : JSON.stringify(v);
    if (!Array.isArray(v)) return String(v);
    const [op, ...rest] = v;
    if (op === 'KismetInputLibrary:EqualEqual_KeyKey') return `(i.key===${JSON.stringify(rest[0].B)})`;
    if (op.includes(':')) return 'null';
    if (!OPS[op]) throw Error('Unknown word ' + op);
    return OPS[op](...rest.map(value));
  };
  const steps = list => list.map(([what, a, b, c]) => {
    if (what === 'set') return `${known(a)}=${value(b)};` + (typeof vars[a] === 'number' ? `if(!Number.isFinite(v.${a}))throw Error('${a} is '+v.${a});` : '');
    if (what === 'if') return `if(${value(a)}){${steps(b)}}else{${steps(c || [])}}`;
    if (what === 'run') { if (!functions[a]) throw Error('No function ' + a); return `f.${a}(i);`; }
    if (what === 'do') for (const [k, x] of Object.entries(b || {})) if (Array.isArray(x) && k !== 'self') value(x); // only looked at: are all its words known
    return '';
  }).join('');
  const f = {}, make = list => new Function('v', 'f', 'rand', 'toward', 'return i=>{' + steps(list) + '}')(vars, f, rand, toward);
  for (const [name, list] of Object.entries(functions)) f[name] = make(list);
  const on = Object.fromEntries(events.map(e => [e.event || e.widget + (e.on || ''), make(e.steps)]));
  return {vars, run: name => f[name]({}), key: (name, key) => f[name]({key}), event: (name, inputs = {}) => on[name](inputs)};
}
