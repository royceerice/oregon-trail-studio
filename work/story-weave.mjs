// Puts new scenes into a story script and brings its story map and the index up to date.
//   node work/story-weave.mjs docs/stories/<story>.md [file with new scenes …]
// The new scenes are written as in the script ("**1.1a Title** · place", text, choices), each into the chapter its
// number starts with, sorted by number. A number that is there already is replaced. Lines that start with @ change
// where an old choice leads:
//   @ 1.1#2 → 1.1b            the second choice of scene 1.1
//   @ 1.2#2 → 1.2a | 1.2c     when it works | when it does not
// "-" instead of a number takes the arrow away, so the next scene without a letter comes.
// Lines like "+ *Dog*: 1 if you remember the dog" add something to remember to the table "Remembered".
// Without new scenes it only draws the map again. Story map: one box a scene, a dotted arrow to a scene that comes right away.
import fs from 'node:fs';
import path from 'node:path';
import {readScript} from '../story-import.mjs';

const [file, ...more] = process.argv.slice(2);
if (!file) throw Error('Which story script?');
const raw = fs.readFileSync(file, 'utf8'), crlf = raw.includes('\r\n');
let text = raw.replace(/\r\n/g, '\n');
const HEAD = /^\*\*(\d+)\.(\d+)([a-z]?) /, key = l => { const m = l.match(HEAD); return +m[1] * 1e5 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0); };

// A part of the script (chapter, endings, …) as what stands before its first scene and one block for each scene.
const blocks = body => { const out = [[]]; for (const l of body.split('\n')) { if (HEAD.test(l)) out.push([]); out.at(-1).push(l); } return out.map(b => b.join('\n').trim()); };
const parts = text.split(/^(?=## )/m), chapter = n => parts.findIndex(p => p.startsWith(`## Chapter ${n}:`)), endings = parts.findIndex(p => p.startsWith('## Endings')), dies = parts.findIndex(p => p.startsWith('## If someone dies'));
const put = (i, block) => {
  const b = blocks(parts[i]), at = b.findIndex((x, k) => k && key(x) === key(block));
  if (at > 0) b[at] = block; else { let k = b.findIndex((x, k) => k && key(x) > key(block)); if (k < 0) k = b.length; b.splice(k, 0, block); }
  parts[i] = b.join('\n\n') + '\n\n';
};
const turns = [], facts = [];
for (const f of more) for (const b of blocks(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').split('\n').filter(l => l.startsWith('@') ? (turns.push(l), false) : l.startsWith('+ *') ? (facts.push(l), false) : true).join('\n')).slice(1)) {
  const n = b.match(HEAD)[1], id = b.match(/^\*\*(\S+)/)[1];
  put(blocks(parts[endings]).slice(1).some(x => x.startsWith(`**${id} `)) || /\*\*Ends the story\.\*\*/.test(b) ? endings : chapter(n), b);
}
text = parts.join('');
for (const f of facts) {
  const m = f.match(/^\+ (\*.+?\*): (.+)$/); if (!m) throw Error('I cannot read ' + f);
  if (!text.includes(`\n| ${m[1]} |`)) text = text.replace(/(^## Remembered\n[\s\S]*?)\n(?=\n)(?!\n\|)/m, (_, table) => `${table}\n| ${m[1]} | ${m[2]} |\n`).replace(/(\|\n)\n(\| \*[^\n]+\|\n)/, '$1$2');
}
for (const t of turns) {
  const m = t.match(/^@ (\S+?)#(\d) → (\S+)(?: \| (\S+))?$/); if (!m) throw Error('I cannot read ' + t);
  const lines = text.split('\n'), at = lines.findIndex(l => l.startsWith(`**${m[1]} `)); if (at < 0) throw Error('No scene ' + m[1]);
  let k = +m[2], i = at; while (k) { i++; if (HEAD.test(lines[i]) || lines[i] === undefined) throw Error(m[1] + ' has no choice ' + m[2]); if (/^- \*\*/.test(lines[i])) k--; }
  const cut = lines[i].indexOf('; otherwise'), two = cut < 0 ? [lines[i]] : [lines[i].slice(0, cut), lines[i].slice(cut)];
  if (m[4] && two.length < 2) throw Error(t + ': this choice has only one way');
  const set = (s, to) => s.replace(/ → \d+\.\d+[a-z]?\s*$/, '').trimEnd() + (to === '-' ? '' : ' → ' + to);
  lines[i] = two.map((s, j) => set(s, j && m[4] || m[3])).join(''); text = lines.join('\n');
}

// The map, from what the scenes say.
const {scenes, chapters, title} = readScript(text), by = new Map(scenes.map(s => [s.number, s]));
const main = scenes.filter(s => !/[a-z]$/.test(s.number)), box = s => 's' + s.number.replace('.', '_'), ends = s => !s.options.length;
const dead = new Set((text.match(/^\| \*\*If someone dies\*\* \|(.+)\|$/m)?.[1] || '').match(/\d+\.\d+[a-z]?/g) || []);
const label = s => `${box(s)}${ends(s) ? '(["' : '["'}${ends(s) && !dead.has(s.number) ? '' : s.number + ' '}${s.title.replace(/"/g, "'")}${ends(s) ? '"])' : '"]'}`;
const out = ['flowchart TD'];
for (const c of chapters) out.push(`  subgraph C${c.n}["${c.n}. ${c.title.replace(/"/g, "'")}"]`, ...scenes.filter(s => !ends(s) && s.number.startsWith(c.n + '.')).map(s => '    ' + label(s)), '  end');
out.push(...scenes.filter(s => ends(s) && !dead.has(s.number)).map(s => '  ' + label(s)));
if (dead.size) out.push('  subgraph D["If someone dies"]', ...scenes.filter(s => dead.has(s.number)).map(s => '    ' + label(s)), '  end');
for (const s of scenes) {
  const next = main[main.findIndex(m => by.get(m.number) && num(m) > num(s))], to = new Set();
  for (const o of s.options) { const half = o.text.replace(/\*\*.+?\*\*/, '').split('; otherwise'); for (const h of half) { const a = h.match(/→ (\d+\.\d+[a-z]?)/); const t = a ? by.get(a[1]) : next; if (!t) throw Error(`${s.number}: ${a ? 'no scene ' + a[1] : 'nothing comes after it'}`); to.add(t); } }
  for (const t of to) out.push(`  ${box(s)} ${t.where === 'right away' ? '-.->' : '-->'} ${box(t)}`);
}
function num(s) { const m = s.number.match(/^(\d+)\.(\d+)([a-z]?)/); return +m[1] * 1e5 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0); }
const note = 'Every scene and every way between them. Rounded boxes are endings.' + (scenes.some(s => s.where === 'right away') ? ' A dotted arrow means that the next scene comes right away, on the same morning.' : '');
if (!/^## Story map\n[\s\S]*?```mermaid\n[\s\S]*?\n```/m.test(text)) throw Error('No story map in the script');
text = text.replace(/^## Story map\n[\s\S]*?```mermaid\n[\s\S]*?\n```/m, () => `## Story map\n\n${note}\n\n\`\`\`mermaid\n${out.join('\n')}\n\`\`\``);
fs.writeFileSync(file, crlf ? text.replace(/\n/g, '\r\n') : text);

// The index: chapters, scenes and choices of this script, and the sums under the first table.
const index = path.join(path.dirname(file), 'README.md'), was = fs.readFileSync(index, 'utf8'), choices = scenes.reduce((n, s) => n + s.options.length, 0);
const row = new RegExp(`^(\\| \\d+ \\| \\[[^\\]]+\\]\\(${path.basename(file).replace('.', '\\.')}\\).*?\\| )\\d+ \\| \\d+ \\| \\d+ \\|`, 'm');
if (!row.test(was)) throw Error('The index does not list ' + path.basename(file));
const count = list => list.reduce((n, s) => n + [...s.text, ...s.options.flatMap(o => [o.text.match(/\*\*(.+?)\*\*/)?.[1] || '', ...o.results.map(r => r.text)])].join(' ').split(/\s+/).length, 0), words = count(scenes);
let now = was.replace(row, `$1${chapters.length} | ${scenes.length} | ${choices} |`);
// "Together that is …" stands under a table and counts the scripts of that table.
now = now.replace(/((?:^\|.*\n)+)((?:(?!^\|).*\n)*?.*?Together that is )[\d,]+ scenes, [\d,]+ choices and about [\d,]+ words/gm, (_, table, before) => {
  const all = [...table.matchAll(/^\| \d+ \| \[[^\]]+\]\(([\w-]+\.md)\)/gm)].map(m => readScript(fs.readFileSync(path.join(path.dirname(file), m[1]), 'utf8').replace(/\r\n/g, '\n')).scenes), n = x => x.toLocaleString('en-US');
  return `${table}${before}${n(all.flat().length)} scenes, ${n(all.flat().reduce((k, s) => k + s.options.length, 0))} choices and about ${n(Math.round(all.reduce((k, s) => k + count(s), 0) / 1000) * 1000)} words`;
});
fs.writeFileSync(index, now);
console.log(`${title}: ${scenes.length} scenes (${scenes.filter(s => s.where === 'right away').length} right away), ${choices} choices, ${words} words`);
for (const c of chapters) console.log(`  ${c.n}. ${c.title}: ${scenes.filter(s => s.number.startsWith(c.n + '.')).length}`);
