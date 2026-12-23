// Turns a story script (docs/stories/*.md, format in docs/stories/README.md "How to read a script")
// into a normal Studio campaign project.
//   importStory(text, {cache, file, id, check}) -> {ok, project, problems, notes}
//     problems: [text] why the script cannot be read. All of them, not only the first, each with the
//               scene number and the line in the file. With problems there is no project.
//     notes:    [{level:'warning'|'info', title, text, list?:[text]}] what the owner should know about
//               an import that worked. Also kept in project.campaign.script, so they survive a save.
//     check:    runs the Studio's own checks on the project (the server passes its checkCampaign);
//               left out, the compilers do a dry run here.
//   listScripts(folder) -> [{file, title, scenes, choices}]
//
// "Ellen leaves" and "Ellen returns" become that traveler's place in the party (effect.person); "Someone
// leaves" stays a random traveler. The Setup row "If someone dies" ("Gonzo → 5.9a, …") becomes party[i].death, and
// "Gonzo alive", "Gonzo dead" and "Gonzo here" are conditions like the others. What the Studio cannot do yet is imported as the nearest thing it can,
// and said in a note: a minigame code is left out, the vehicle is the sail wagon. A [New item] becomes an item
// of the story (own-items.mjs) with the picture of the game item its table row names. "Road looks like" becomes route.scenery (scenery.mjs); the scripts
// say nothing about towns, so those keep the look of Fort Kearny. scene.number is the script's own number, for the Story map and for messages.
import fs from 'node:fs';
import path from 'node:path';
import {compileCampaign, campaignLegs, DBFILE, MONTHS, YEARS} from './native-campaign.mjs';
import {compileCampaignStory} from './campaign-story.mjs';
import {validate} from './journeys.mjs';
import {ROADS} from './scenery.mjs';
import * as R from './public/scene-rules.mjs';
import {GAMES, isGame, newGame, gameText, ANIMALS, LEVELS} from './public/table-games.mjs';

// What the scripts keep to, counted over the game's own pages (docs/FINDINGS.md). Longer is allowed.
export const PAGE = 480, BUTTON = 64;
// Fastest pace is 37 miles a day, and one scene plays each morning.
const MILES_A_SCENE = 37;
const NOW = 'right away'; // the place of a scene that follows on the same morning
const HEADER = /^\*\*(\d+\.\d+[a-z]?) (.+)\*\* · (.+)$/;
const NUMBER = /^(\d+\.\d+[a-z]?)\b/;
const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const plain = s => s.replace(/\*\*Ends the story\.\*\*/, '').replace(/\*/g, '').trim();
const quote = s => '“' + (s.length > 60 ? s.slice(0, 57) + '…' : s) + '”';

// "Did you mean …?" for a name with a typo.
function closest(name, names) {
  const away = (a, b) => {
    let row = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) row = row.reduce((out, up, j) => [...out, j ? Math.min(up + 1, out[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i], []);
    return row[b.length];
  };
  const best = names.map(n => [n, away(name.toLowerCase(), n.toLowerCase())]).sort((a, b) => a[1] - b[1])[0];
  return best && best[1] <= Math.max(1, Math.floor(name.length / 3)) ? ' Did you mean ' + best[0] + '?' : '';
}

// The file as sections, tables and scenes. Knows nothing about towns, facts or items yet.
export function readScript(text) {
  const lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/), problems = [];
  const sections = [{name: '', line: 1, lines: []}], scenes = [], chapters = [];
  let scene = null, fence = false;
  lines.forEach((raw, i) => {
    const line = i + 1, l = raw.trimEnd();
    if (/^```/.test(l)) { fence = !fence; scene = null; return; }
    if (fence) return;
    const h = l.match(/^## +(.+)/);
    if (h) {
      sections.push({name: h[1], line, lines: []}); scene = null;
      const c = h[1].match(/^Chapter (\d+)(?:: (.+))?$/);
      if (c) chapters.push({n: c[1], title: c[2] || 'Chapter ' + c[1], line});
      return;
    }
    sections.at(-1).lines.push({line, text: l});
    if (/^(#|\||---)/.test(l)) { scene = null; return; }
    if (/^\*{0,2}\s*\d+\.\d+[a-z]?\b/.test(l)) {
      const m = l.match(HEADER), number = l.replace(/^\*+\s*/, '').match(NUMBER)[1];
      if (!m) problems.push(`Scene ${number} (line ${line}): I cannot read its first line. Write it like this: **${number} Title** · Town, or · road when it can happen anywhere, or · right away when it follows on the same morning.`);
      scene = {number, title: m ? plain(m[2]) : '', where: m ? m[3].trim() : 'road', line, text: [], options: [], broken: !m};
      scenes.push(scene);
      return;
    }
    if (!scene || !l.trim()) return;
    if (/^[-*] /.test(l)) scene.options.push({line, text: l, results: []});
    else if (/^\s+[-*] /.test(l)) {
      if (scene.options.length) scene.options.at(-1).results.push({line, text: l.replace(/^\s+[-*] /, '')});
      else problems.push(`Scene ${scene.number} (line ${line}): this line is indented like a result, but there is no choice above it: ${quote(l.trim())}`);
    } else if (scene.options.length) problems.push(`Scene ${scene.number} (line ${line}): there is text after the choices, and I do not know where it belongs: ${quote(l.trim())} Start a choice with "- **" and a result with two spaces and "- ".`);
    else scene.text.push(l.trim());
  });
  const section = name => sections.find(s => s.name.startsWith(name));
  const rows = s => (s?.lines || []).filter(l => l.text.startsWith('|')).slice(2).map(l => ({line: l.line, cells: l.text.replace(/^\||\|\s*$/g, '').split('|').map(c => c.trim())}));
  return {title: lines.find(l => /^# /.test(l))?.slice(2).trim() || '', sections, section, rows, chapters, scenes, problems};
}

export function listScripts(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter(f => f.endsWith('.md') && f !== 'README.md').map(file => {
    const s = readScript(fs.readFileSync(path.join(folder, file), 'utf8'));
    return {file, title: s.title || file, scenes: s.scenes.length, choices: s.scenes.reduce((n, x) => n + x.options.length, 0)};
  }).filter(s => s.scenes);
}

// "car chase, hard" as the settings of a chase, or null. How hard it is can be left out.
function chased(code) {
  const m = code?.match(/^car chase(?:, (\w+))?$/i); if (!m) return null;
  return {...newGame('chase'), ...(m[1] ? {level: Object.keys(LEVELS).find(k => k.toLowerCase() === m[1].toLowerCase()) || m[1]} : {})};
}
// "hunt Grizzly bear, snow, no meat" as the settings of a hunt, or null.
function hunted(code) {
  const m = code?.match(/^hunt ([A-Za-z ]+?)(?:, (desert|forest|prairie|snow))?(, no meat)?$/i); if (!m) return null;
  const word = m[1].replace(/ /g, '').toLowerCase(), place = {desert: 'Desert', forest: 'Forest', prairie: 'Prairies', snow: 'Snow'}[m[2]?.toLowerCase()] || '';
  return {...newGame('hunt'), animal: Object.keys(ANIMALS).find(k => k.toLowerCase() === word) || m[1], place, keep: !m[3]};
}

export function importStory(text, {cache, file = '', id = '', check} = {}) {
  const script = readScript(text), {section, rows, scenes} = script;
  const problems = [...script.problems], notes = [], say = m => { if (!problems.includes(m)) problems.push(m); };
  const db = JSON.parse(fs.readFileSync(path.join(cache, DBFILE), 'utf8'));
  if (!scenes.length || !section('Setup') || !section('Route')) {
    const missing = [!section('Setup') && 'a "## Setup" part', !section('Route') && 'a "## Route" part', !scenes.length && 'any scenes'].filter(Boolean);
    return {ok: false, problems: [`This does not look like a story script: it is missing ${missing.join(' and ')}. How to write one is in docs/stories/README.md.`, ...problems], notes};
  }
  if (!script.title) say('The script needs a title: a first line like "# My story".');

  // --- setup -------------------------------------------------------------------------------------
  const setup = new Map(rows(section('Setup')).map(r => [plain(r.cells[0]).toLowerCase(), {line: r.line, text: r.cells.slice(1).join('|').trim()}]));
  const given = name => {
    const r = setup.get(name.toLowerCase());
    if (!r?.text) say(`Setup: the row "${name}" is missing or empty.`);
    return r || {line: section('Setup').line, text: ''};
  };
  const when = given('When'), year = +(when.text.match(/\b\d{4}\b/)?.[0] || 0);
  const month = when.text.match(new RegExp('\\b(' + MONTHS.join('|') + ')\\b'))?.[0];
  if (when.text && (year < YEARS[0] || year > YEARS[1])) say(`Setup, When (line ${when.line}): write a year from ${YEARS[0]} to ${YEARS[1]}, for example "March 1971".`);

  const partyRow = given('Party'), party = [], unsaid = new Set();
  for (const m of partyRow.text.matchAll(/(?:^|[.,;] )(?:called )?([\p{L}][\p{L} .'’-]*?)(?: \((leader)\))?: ([^.;:]+)/gu)) {
    const name = m[1].trim(), [cls, trait1, trait2, who] = m[3].split(',').map(x => x.trim()), at = `Setup, Party (line ${partyRow.line}), ${name}: `;
    if (!/^[\p{L}][\p{L} .'-]{0,19}$/u.test(name)) say(at + 'names are 1 to 20 letters.');
    if (!cls || !trait1 || !trait2) { say(at + 'write a class and two traits, like "Duke: Adventurer, Paranoid, Funny".'); continue; }
    if (!db.CharacterClasses[cls]) say(at + `${quote(cls)} is not a class in the game.${closest(cls, Object.keys(db.CharacterClasses))} The classes are ${Object.keys(db.CharacterClasses).join(', ')}.`);
    for (const t of [trait1, trait2]) if (!db.TraitSettings[t]) say(at + `${quote(t)} is not a trait in the game.${closest(t, Object.keys(db.TraitSettings))} The traits are ${Object.keys(db.TraitSettings).join(', ')}.`);
    if (who && !/^(man|woman)$/.test(who)) say(at + `after the two traits only "man" or "woman" can follow, not ${quote(who)}.`);
    const person = {name, gender: who === 'woman' ? 'F' : 'M', class: cls, trait1, trait2};
    if (m[2]) party.unshift(person); else party.push(person);
    if (!who) unsaid.add(person);
  }
  if (partyRow.text && !party.length) say(`Setup, Party (line ${partyRow.line}): I cannot find anybody. Write it like "Duke (leader): Adventurer, Paranoid, Funny. Gonzo: Banker, Hedonist, Pugnacious".`);
  if (party.length > 4) say(`Setup, Party (line ${partyRow.line}): the game has room for four travelers, not ${party.length}.`);

  // The place in the party of somebody a script names: the whole name, or a part of it that only one traveler has
  // ("Oda" for Mother Oda). 0 when there is no such person, or more than one, which is then a problem.
  const traveler = (who, said, at) => {
    const whole = party.filter(p => p.name === who), known = whole.length ? whole : party.filter(p => p.name.split(' ').includes(who));
    if (!known.length) say(`${at}${quote(said)} names somebody who is not in the party.${closest(who, party.flatMap(p => [p.name, ...p.name.split(' ')]))}${party.length ? ` The party is ${party.map(p => p.name).join(', ')}.` : ''}`);
    else if (known.length > 1) say(`${at}${quote(said)} could be ${known.map(p => p.name).join(' or ')}. Give each traveler a name of their own and write the whole name.`);
    return known.length === 1 ? party.indexOf(known[0]) + 1 : 0;
  };

  // --- items -------------------------------------------------------------------------------------
  const itemId = new Map(Object.entries(R.ITEMS).map(([k, v]) => [v.toLowerCase(), k])), itemNames = Object.values(R.ITEMS);
  const standIn = new Map(rows(section('New things')).filter(r => r.cells.length === 4).map(r => [r.cells[0].toLowerCase(), {name: r.cells[3], price: r.cells[1], does: r.cells[2], line: r.line}])), items = [];
  const item = (name, at) => {
    if (name.startsWith('[')) {
      const s = standIn.get(name.toLowerCase());
      if (!s) return say(`${at}the new item ${name} has no row in the table under "New things and pictures". The row says what it costs, what it does and which item of the game it looks like.`);
      const label = name.slice(1, -1).trim(), key = 'own-' + slug(label), looks = itemId.get(s.name.toLowerCase());
      if (items.some(i => i.id === key)) return key;
      if (!looks) return say(`New things (line ${s.line}): ${quote(s.name)} is not an item in the game.${closest(s.name, itemNames)}`);
      const cost = +(s.price.match(/^\$(\d+(?:\.\d\d?)?)$/)?.[1] || 0), stock = db.Items[looks];
      if (label.length > 30) say(`New things (line ${s.line}): the item name ${quote(label)} is longer than 30 letters.`);
      // One that no shop sells matters to the story, so an accident cannot take it away.
      items.push({id: key, name: label, plural: '', text: plain(s.does).slice(0, 300), kind: stock.Type === 'Food' ? 'food' : 'thing', price: cost || Math.max(0.01, stock.BaseCost / 100), stack: Math.min(999, stock.StackCount), looks, ...(cost ? {} : {safe: true}), shops: [], use: null});
      return key;
    }
    const found = itemId.get(name.toLowerCase());
    if (!found) say(`${at}${quote(name)} is not an item in the game.${closest(name, itemNames)}`);
    return found;
  };
  const startRow = given('Start with'), supplies = [], guessed = [];
  const money = +(startRow.text.match(/\$(\d+)/)?.[1] || 0);
  for (const part of startRow.text.split(',').map(x => x.trim()).filter(x => x && !/^\$\d+$/.test(x))) {
    const m = part.match(/^(?:(\d+) )?(\[?[^([\]]+\]?)(?: \(.*\))?$/), at = `Setup, Start with (line ${startRow.line}): `;
    const found = m ? item(m[2].trim(), at) : say(at + `I cannot read ${quote(part)}. Write items with commas between them, like "$300, Coffee, 20 Water".`);
    if (!found || supplies.some(s => s.item === found)) continue;
    // Without a number: a full slot of food or ammunition, water as the game's own journey, clothes for everyone, one of the rest.
    const type = db.Items[found]?.Type, some = type === 'Food' || type === 'Ammo' ? db.Items[found].StackCount : found === 'ItemWater' ? 25 : found === 'ItemClothes' ? Math.max(1, party.length) : 1;
    supplies.push({item: found, count: m[1] ? +m[1] : some});
    if (!m[1]) guessed.push(some + ' ' + R.itemName(found, items));
  }

  // --- remembered --------------------------------------------------------------------------------
  const facts = [], factOf = new Map();
  for (const r of rows(section('Remembered'))) {
    const name = plain(r.cells[0]); let key = slug(name) || 'fact';
    if (factOf.has(name)) { say(`Remembered (line ${r.line}): *${name}* is in the table twice.`); continue; }
    while (facts.some(f => f.id === key)) key += '-2';
    factOf.set(name, key); facts.push({id: key, name});
  }
  for (const m of R.factProblems(facts)) say('Remembered: ' + m);
  const fact = (name, at) => factOf.get(name) ?? (say(`${at}*${name}* is not in the table under "Remembered".${closest(name, [...factOf.keys()])}`), '');

  // --- route -------------------------------------------------------------------------------------
  const route = section('Route'), roads = [], towns = [], townId = new Map();
  const sceneries = Object.keys(ROADS).sort();
  for (const {line, cells} of rows(route)) {
    const [chapter, from, to, miles, scenery] = cells, at = `Route (line ${line}): `;
    if (cells.length !== 5 || !chapter || !from || !to) { say(at + 'each row needs a chapter, from, to, miles and what the road looks like.'); continue; }
    if (!/^\d+$/.test(miles) || +miles < 1 || +miles > 9999) say(at + `${quote(miles)} is not a whole number of miles from 1 to 9999.`);
    if (scenery && !sceneries.includes(scenery)) say(at + `the game has no road that looks like ${quote(scenery)}.${closest(scenery, sceneries)} You can use ${sceneries.join(', ')}.`);
    for (const name of [from, to]) if (!townId.has(name)) {
      let key = slug(name) || 'town';
      while ([...townId.values()].includes(key)) key += '-2';
      if (name.length > 40) say(at + `the town name ${quote(name)} is longer than 40 letters.`);
      townId.set(name, key); towns.push({id: key, name});
    }
    roads.push({chapter, from: townId.get(from), to: townId.get(to), miles: +miles, scenery, name: 'Road to ' + to});
  }
  const chapters = [...new Set(roads.map(r => r.chapter))];
  for (const c of chapters) if (!script.chapters.some(x => x.n === c)) say(`Route: chapter ${c} is in the table, but there is no "## Chapter ${c}: …" in the script.`);
  for (const c of script.chapters) if (!chapters.includes(c.n)) say(`Chapter ${c.n} (line ${c.line}) has no roads in the Route table.`);
  if (!roads.length) say('Route: the table has no roads.');
  const start = roads[0]?.from, finish = roads.at(-1)?.to;
  // "Prices … : London 250%, Paris 180%" under the table sets the shops there.
  const prose = route.lines.map(l => l.text).filter(l => l && !l.startsWith('|')), prices = new Map();
  for (const l of prose) if (/^Prices\b/.test(l)) for (const t of towns) { const m = l.match(new RegExp(t.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' (\\d+)%')); if (m) prices.set(t.id, +m[1]); }

  // --- scenes ------------------------------------------------------------------------------------
  const numbers = new Map(), sceneId = n => 's' + n.replace('.', '-');
  for (const s of scenes) if (numbers.has(s.number)) say(`Scene ${s.number} is there twice: lines ${numbers.get(s.number).line} and ${s.line}. Give one of them another number.`); else numbers.set(s.number, s);
  // "If someone dies | Gonzo → 5.9a, Duke → 5.9b": the scene that comes next, whatever was due.
  const deaths = setup.get('if someone dies');
  if (deaths) {
    const at = `Setup, If someone dies (line ${deaths.line}): `;
    if (party.length === 1) say(at + 'with one traveler the journey is over when they die, so no scene can come after it.');
    else for (const part of deaths.text.replace(/\.$/, '').split(/\s*[,;]\s*|\.\s+/).filter(Boolean)) {
      const m = part.match(/^(.+?)\s*(?:→|->)\s*(\S+)$/);
      if (!m) { say(`${at}I cannot read ${quote(part)}. Write the person and the scene with an arrow between them, like "Gonzo → 5.9a".`); continue; }
      const person = traveler(m[1], part, at), scene = numbers.get(m[2]);
      if (!scene) say(`${at}there is no scene ${m[2]}.`);
      else if (scene.where !== 'road') say(`${at}scene ${m[2]} ${scene.where === NOW ? 'comes right away' : 'waits for ' + scene.where}. It has to play the next morning, wherever the party is, so write "· road" there.`);
      if (person && party[person - 1].death) say(`${at}${party[person - 1].name} is there twice.`);
      if (person && scene) party[person - 1].death = sceneId(m[2]);
    }
  }
  const minigames = [], playable = [], silent = [], long = [];
  const nextMain = i => scenes.slice(i + 1).find(s => !/[a-z]$/.test(s.number))?.number;
  const signed = x => +x.replace(/[−–-]/, '-').replace('+', '');
  const stats = Object.keys(R.STATS), SIGNED = '([+−–-]\\d+)';

  function need(s, at) {
    let m;
    const op = x => x === 'below' ? 'below' : 'atLeast';
    if ((m = s.match(/^\*(.+)\* (at least|below) (\d+)$/))) return {kind: 'fact', fact: fact(m[1], at), op: op(m[2]), value: +m[3]};
    if ((m = s.match(/^leader['’]s (\w+) (at least|below) (\d+)$/))) {
      if (!R.STATS[m[1]]) say(`${at}${quote(m[1])} is not something the leader has.${closest(m[1], stats)}`);
      return {kind: 'stat', stat: m[1], op: op(m[2]), value: +m[3]};
    }
    if ((m = s.match(/^([^*\d].*?) (?:is )?(alive|dead|here)$/))) return {kind: 'person', person: traveler(m[1], s, at), state: m[2]};
    if ((m = s.match(/^(at least|below) \$(\d+)$/))) return {kind: 'money', op: op(m[1]), value: +m[2]};
    if ((m = s.match(/^(at least|below) (\d+) (.+)$/))) return {kind: 'item', item: item(m[3], at), op: op(m[1]), value: +m[2]};
    say(`${at}I do not understand the condition ${quote(s)}. It can be like: *Haze* at least 3, leader's Wit below 4, at least $20, at least 1 Coffee, ${party[1]?.name || 'Gonzo'} alive.`);
  }
  function effect(s, at) {
    let m;
    if (/^nothing changes$/i.test(s)) return null;
    if ((m = s.match(/^([+−–-])\$(\d+)( or what you have)?$/))) return {kind: 'money', value: signed(m[1] + m[2]), ...(m[3] ? {upTo: true} : {})};
    if ((m = s.match(/^(\d+) hours?$/))) return {kind: 'time', value: +m[1]};
    if ((m = s.match(new RegExp('^vehicle ' + SIGNED + '$', 'i')))) return {kind: 'wagon', value: signed(m[1])};
    if ((m = s.match(/^\*(.+)\* (?:= ([−–-]?\d+)|([+−–-]\d+))$/))) return {kind: 'fact', fact: fact(m[1], at), op: m[2] != null ? 'set' : 'add', value: signed(m[2] ?? m[3])};
    if ((m = s.match(/^(.+) (leaves|returns)$/))) {
      const kind = m[2] === 'leaves' ? 'leave' : 'return', who = m[1];
      if (/^some(one|body)$/i.test(who)) return {kind};
      const person = traveler(who, s, at);
      if (person === 1) say(`${at}${who} is the leader, and the leader can never leave.`);
      return {kind, person};
    }
    if ((m = s.match(new RegExp("^(leader['’]s |someone['’]s )?([A-Za-z]+) " + SIGNED + '$')))) {
      if (R.STATS[m[2]]) return {kind: 'stat', stat: m[2], who: m[1] ? m[1][0] === 'l' ? 'leader' : 'random' : 'party', value: signed(m[3])};
      if (factOf.has(m[2])) say(`${at}write the remembered number with stars around it: *${m[2]}* ${m[3]}.`);
      else say(`${at}${quote(m[2])} is not a stat.${closest(m[2], stats)} The stats are ${stats.join(', ')}.`);
      return null;
    }
    if ((m = s.match(new RegExp('^' + SIGNED + ' (.+?)( or what you have)?$')))) return {kind: 'item', item: item(m[2], at), value: signed(m[1]), ...(m[3] ? {upTo: true} : {})};
    say(`${at}I do not understand ${quote(s)}. What a choice does is written like: −$20, +1 Coffee, Morale +1, *Haze* −1, 2 hours, vehicle −2.`);
    return null;
  }

  const built = scenes.map((s, i) => {
    const at = `Scene ${s.number} (line ${s.line}): `, words = s.text.join('\n'), ends = /\*\*Ends the story\.\*\*/.test(words), setupText = plain(words);
    if (!s.broken && ![NOW, 'road'].includes(s.where) && !townId.has(s.where)) say(`${at}${quote(s.where)} is not a town in the Route table.${closest(s.where, [...townId.keys()])} Use a town from the table, "road" or "right away".`);
    if (!i && s.where === NOW) say(at + 'the first scene cannot come right away, because nothing comes before it. Use a town or "road".');
    if (!s.broken && !setupText) say(at + 'it has no text.');
    if (ends && s.options.length) say(at + 'it says "Ends the story" but it also has choices. Take one of them away.');
    if (!ends && !s.options.length) say(at + 'it has no choices. Add one, such as "- **Go on.**", or end the text with **Ends the story.**');
    if (s.options.length > 4) say(at + `it has ${s.options.length} choices. The game has room for four.`);
    const page = [['road', NOW].includes(s.where) ? '' : s.where, s.title, setupText].filter(Boolean).join('\n').length;
    if (page > PAGE) long.push(`${s.number} ${s.title}: the page is ${page} letters`);
    const options = s.options.map(o => {
      const m = o.text.match(/^[-*] \*\*(.+?)\*\*(?!\*)\s*(?:\(needs (.+?)\))?\s*(?:`([^`]*)`)?\s*(.*)$/);
      if (!m) { say(`Scene ${s.number} (line ${o.line}): I cannot read this choice: ${quote(o.text)} Write what the player picks between two pairs of stars, like: - **Go on.** Morale +1`); return null; }
      const label = plain(m[1]).replace(/(?<!\.)\.$/, ''), here = `Scene ${s.number} (line ${o.line}), choice ${quote(label)}: `;
      // A minigame the Studio has, in the place of plain luck: `slots` Luck 35%: … for what the script gives, or
      // `slots $5` Ahead: … when the machine itself takes and pays the money. `hunt Coyote, snow` Hit: … is the
      // game's own hunting. Others are left out, with a note.
      // `car chase, hard` Away: … is the Studio's own, made in Unreal.
      const hunt = hunted(m[3]), chase = chased(m[3]);
      const code = m[3]?.match(/^([\w-]+)(?: \$(\d+))?$/), known = code && isGame(code[1]) && (GAMES[code[1]].luck && /^Luck \d+%:/.test(m[4]) || GAMES[code[1]].paid && /^Ahead:/.test(m[4]));
      if (m[3] != null) (known || hunt || chase ? playable : minigames).push(`${s.number} ${s.title}: ${hunt || chase ? gameText(hunt || chase).replace(/^./, l => l.toLowerCase()) : known ? GAMES[code[1]].name.toLowerCase() + (code[2] ? ', $' + code[2] + ' ' + GAMES[code[1]].round : '') : m[3]}`);
      if (label.length > BUTTON) long.push(`${s.number} ${s.title}: the button ${quote(label)} is ${label.length} letters`);
      if (/^\(needs\b/.test(m[4])) say(here + 'the part in brackets after "needs" has no closing bracket.');
      // One way it turns out: its effects, where it leads, and the page after it.
      const way = (what, result) => {
        const w = what.trim().replace(/\.$/, '').match(/^(.*?)(?:,?\s*(?:→|->)\s*(\S+))?$/), list = w[1].trim(), to = w[2] || nextMain(i);
        if (/→|->/.test(list)) say(here + 'it has more than one arrow, or something after the arrow. The arrow comes last.');
        if (!to) say(here + 'no scene comes after this one. Add an arrow to an ending, like → 5.4a.');
        else if (!numbers.has(to)) say(here + `it leads to scene ${to}, and there is no scene with that number.`);
        const target = numbers.get(to), words = plain(result?.text || '');
        if (!words && target && target.options.length && target.where !== NOW) silent.push(`${s.number} ${s.title}: ${label}`);
        if (words.length > PAGE) long.push(`${s.number} ${s.title}: the result of ${quote(label)} is ${words.length} letters`);
        return {to: to ? sceneId(to) : '', effects: list ? list.split(/,\s*/).map(e => effect(e.trim(), here)).filter(Boolean) : [], result: words};
      };
      const out = {label, morale: 0};
      if (m[2]) out.needs = m[2].split(/,\s*/).map(n => need(n.trim(), here)).filter(Boolean);
      const priced = 'a minigame for money names its price and says "Ahead", like: `slots $5` Ahead: Morale +1; otherwise Morale −1. One without a price has luck: `slots` Luck 35%: … The Studio has: ' + Object.keys(GAMES).filter(k => GAMES[k].paid).join(', ') + '.';
      if (hunt && !ANIMALS[hunt.animal]) say(`${here}${quote(hunt.animal)} is not an animal to hunt.${closest(hunt.animal, Object.keys(ANIMALS))} There are ${Object.keys(ANIMALS).join(', ')}.`);
      if (!hunt !== !/^Hit:.*; otherwise/.test(m[4])) say(here + 'a hunt names its animal and says "Hit" and "otherwise", like: `hunt Deer` Hit: Morale +1; otherwise Morale −1. It can also say where and what for: `hunt Coyote, snow, no meat`.');
      if (chase && !LEVELS[chase.level]) say(`${here}${quote(chase.level)} is not how hard a chase can be. There are ${Object.values(LEVELS).join(', ')}.`);
      if (!chase !== !/^Away:.*; otherwise/.test(m[4])) say(here + 'a car chase says "Away" and "otherwise", like: `car chase` Away: Morale +1; otherwise Morale −1. It can also say how hard it is: `car chase, hard`.');
      const results = o.results.map(r => { const x = r.text.match(/^(Works|If so|Fails|If not):\s*(.*)$/); return {line: r.line, good: x ? /^(Works|If so)$/.test(x[1]) : null, text: x ? x[2] : r.text}; });
      const c = m[4].match(/^(?:Luck (\d+)%|(\w+) check(?: \((easy|hard)\))?|If (.+?)|(Ahead)|(Hit|Away)): ?(.*?); otherwise(?: (.*))?$/);
      if (c) {
        if (results.some(r => r.good == null)) say(here + 'it can turn out two ways, so its results start with "Works:" and "Fails:" (or "If so:" and "If not:").');
        else if (results.length > 2 || results.filter(r => r.good).length > 1 || results.filter(r => !r.good).length > 1) say(here + 'it has the same kind of result twice.');
        Object.assign(out, way(c[7], results.find(r => r.good)));
        let chance;
        if (c[5] ? !known || !code[2] : code?.[2]) say(here + priced);
        if (c[6]) chance = {kind: 'game', ...(chase || hunt)};
        else if (known && (c[1] || c[5])) chance = {kind: 'game', game: code[1], stake: +code[2] || 0, percent: +c[1] || 50};
        else if (c[1] || c[5]) chance = {kind: 'luck', percent: +c[1] || 50};
        else if (c[2]) {
          if (!R.SKILLS.includes(c[2])) say(`${here}${quote(c[2])} cannot be checked.${closest(c[2], R.SKILLS)} A check can use ${R.SKILLS.join(', ')}.`);
          chance = {kind: 'skill', stat: c[2], who: 'best', difficulty: c[3] ? c[3][0].toUpperCase() + c[3].slice(1) : 'Default'};
        } else chance = {kind: 'if', need: need(c[4], here)};
        out.chance = {...chance, ...way(c[8] || '', results.find(r => r.good === false))};
      } else {
        if (/^Ahead\b/.test(m[4]) || code?.[2]) say(here + priced);
        else if (hunt || chase || /^(Hit|Away)\b/.test(m[4])) {} // said above
        else if (/\botherwise\b|\bcheck\b|\bLuck \d|^If /.test(m[4])) { say(here + `I cannot read ${quote(m[4])} Something that can turn out two ways is written like: Luck 40%: +$80; otherwise −$20. Instead of "Luck 40%" it can say "Wit check" or "If *Haze* at least 3".`); return null; }
        if (results.length > 1) say(here + 'it has more than one result, but nothing that decides between them (luck, a check or "If").');
        else if (results.some(r => r.good != null)) say(here + 'its result starts with "Works:" or "Fails:", but nothing decides between them (luck, a check or "If").');
        Object.assign(out, way(m[4], results[0]));
      }
      return out;
    }).filter(Boolean);
    return {id: sceneId(s.number), number: s.number, title: s.title, setup: setupText, beat: 'chapter-' + s.number.split('.')[0], stop: townId.get(s.where) || '', ...(s.where === NOW && i ? {now: true} : {}), location: '', options};
  });
  for (const s of scenes) if (!chapters.includes(s.number.split('.')[0]) && chapters.length) say(`Scene ${s.number} (line ${s.line}): there is no chapter ${s.number.split('.')[0]} in the Route table.`);
  if (problems.length) return {ok: false, problems, notes};

  // --- the rules every Studio story follows, said with scene numbers ---------------------------------
  const label = s => `Scene ${s.number} ${quote(s.title)}: `, byId = new Map(built.map(s => [s.id, s]));
  for (const s of built) for (const m of R.sceneProblems(s, facts, party, items)) say(label(s) + m);
  const reached = new Set([built[0].id, ...R.afterDeath({mode: 'campaign', campaign: {party}}).map(x => x.to)]);
  for (const x of reached) for (const o of byId.get(x).options) for (const to of R.targets(o)) reached.add(to);
  for (const s of built) if (!reached.has(s.id)) say(label(s) + 'no choice leads here. Add an arrow to it, like → ' + s.number + '.');
  if (problems.length) return {ok: false, problems, notes};

  const project = {
    id: id || 'script-' + (slug(script.title) || 'story'), title: script.title.slice(0, 120), mode: 'campaign',
    description: plain(script.sections[0].lines.map(l => l.text).find(l => l && !/^(#|\*|How to read)/.test(l)) || '').slice(0, 2000),
    campaign: {start, finish, store: start, year, month: month || 'June', day: 1, hour: 8, money, oxen: 0, wagon: 'WindWagon', pace: 'Steady', ration: 'Filling', difficulty: 'Default', supplies, party, objective: given('Goal text').text, success: given('Final text').text},
    legs: chapters.map(c => ({id: 'chapter-' + c, name: script.chapters.find(x => x.n === c).title, end: roads.filter(r => r.chapter === c).at(-1).to, map: {base: 'LegS01', towns: {}}})),
    trail: towns.map(t => ({...t, arrival: '', store: t.id === finish ? {type: 'none'} : {type: 'standard', percent: prices.get(t.id) || 100, stock: []}})),
    routes: roads.map((r, i) => ({id: 'road-' + (i + 1), from: r.from, to: r.to, miles: r.miles, road: r.name, ...(r.scenery ? {scenery: r.scenery} : {})})),
    story: [], facts, ...(items.length ? {items} : {}), scenes: built,
  };
  if (problems.length) return {ok: false, problems, notes};
  try {
    campaignLegs(project); validate(project);
    if (check) check(project);
    else compileCampaignStory(project, null, cache, compileCampaign(project, null, cache, path.join(cache, 'no-ledger')));
  } catch (e) {
    const s = built.find(x => x.title && e.message.includes(x.title));
    return {ok: false, problems: [(s ? `Scene ${s.number}: ` : 'The Studio cannot use this story yet: ') + e.message], notes};
  }

  // --- what to know about this import -------------------------------------------------------------
  const note = (level, title, text, list) => notes.push({level, title, text, ...(list ? {list: [...new Set(list)]} : {})});
  // Scenes the player may never see in the right place (rules 1, 2 and 6 of the scripts).
  const avoids = skip => { const seen = new Set([start]); for (const t of seen) for (const r of roads) if (r.from === t && r.to !== skip) seen.add(r.to); return seen.has(finish); };
  const last = built.filter(s => s.stop === finish), missed = built.filter(s => s.stop && ![start, finish].includes(s.stop) && avoids(s.stop));
  if (last.length) note('warning', 'Scenes in the last town never play', 'The journey is over the moment the party arrives there. Move them to the town before it, or to the road.', last.map(s => s.number + ' ' + s.title));
  if (missed.length) note('warning', 'Scenes in a town the player can drive past', 'A player who takes the other road sees them later, in the wrong place.', missed.map(s => s.number + ' ' + s.title));
  const left = new Map([[finish, 0]]), count = new Map();
  for (let k = 0; k < roads.length; k++) for (const r of roads) if (left.has(r.to)) left.set(r.from, Math.min(left.get(r.from) ?? Infinity, left.get(r.to) + r.miles));
  // Most mornings with a scene still to come (one that comes right away needs none), from the ends backwards (a story that loops stops growing at its length).
  for (let grew = true, k = 0; grew && k <= built.length; k++) { grew = false; for (const s of built) { const n = +!s.now + Math.max(0, ...s.options.flatMap(R.targets).map(t => count.get(t) || 0)); if (n !== count.get(s.id)) { count.set(s.id, n); grew = true; } } }
  const tight = built.filter(s => s.stop && s.stop !== finish && left.get(s.stop) < MILES_A_SCENE * count.get(s.id));
  if (tight.length) note('warning', 'The road may be too short for the story', `A new scene waits for the next morning (unless it comes right away), and a fast party covers ${MILES_A_SCENE} miles a day. From these scenes on, the party can arrive before the story is over. Make a later road longer.`, tight.map(s => `${s.number} ${s.title}: ${left.get(s.stop)} miles left for up to ${count.get(s.id)} mornings with a scene`));
  if (long.length) note('warning', 'Longer than the game’s own pages', `The game’s longest page is ${PAGE} letters and its longest button ${BUTTON}. Nobody has seen how a longer one looks.`, long);
  if (silent.length) note('info', 'Choices without a page after them', 'The next scene follows at once.', silent);
  if (unsaid.size) note('info', 'Check the portraits', 'The script does not say who is a man and who is a woman. These travelers have a man’s portrait until you change it under Party, or write "woman" after their traits in the script.', party.filter(p => unsaid.has(p)).map(p => p.name));
  const unanswered = party.length > 1 ? party.filter(m => !m.death).map(m => m.name) : [];
  if (unanswered.length) note('info', 'Nobody notices a death', 'When one of these travelers dies on the road, the story goes on as if they were still there. In the Story map, under "If a traveler dies", you can choose the scene that comes then.', unanswered);
  if (items.length) note('info', 'New items', 'Each has the picture and size of an item of the game. Under Items you can give it its own picture, sell it in shops and say what using it does.', items.map(i => i.name + ' looks like ' + R.ITEMS[i.looks]));
  // Food for the shortest way to the end: a day has as many hours on the road as the pace says (18 miles at the
  // normal one), and everybody who is there eats their ration every day. Flour is what the shops sell at the best price.
  const {pace, ration, supplies: given0} = project.campaign, p0 = db.Paces[pace], miles = left.get(start) || 0;
  const aDay = p0.MaxSpeedMPH * (p0.EndHour - p0.StartHour), days = Math.ceil(miles / aDay), eats = db.Rations[ration].FoodPerDay, eaten = days * eats * party.length;
  const isFood = id => (db.Items[id]?.Type ?? (items.find(i => i.id === id)?.kind === 'food' ? 'Food' : '')) === 'Food';
  const packed = given0.filter(s => isFood(s.item)).reduce((n, s) => n + +s.count, 0), about = n => Math.round(n / 10) * 10;
  // What has to be packed or bought so that nobody goes hungry on the worst way through the story. Scenes hand out
  // food, but it only helps from that day on. away: one bit for each traveler who has left.
  const known = new Map(), all = built.flatMap(s => s.options.flatMap(o => R.outcomes(o).flatMap(x => x.effects)));
  const lacks = (id, from, soonest, away) => {
    const key = id + '|' + from + '|' + away;
    if (known.has(key)) return known.get(key);
    known.set(key, -Infinity); // back here on the same morning, through scenes that come right away: not a longer way
    const s = byId.get(id), day = Math.max(soonest, s?.stop ? (miles - (left.get(s.stop) ?? 0)) / aDay : 0), here = party.filter((_, i) => !(away >> i & 1)).length;
    let n = (Math.min(day, days) - from) * eats * here;
    if (!s?.options.length || day >= days) n = (days - from) * eats * here;
    else n += Math.max(0, ...s.options.flatMap(R.outcomes).map(x => {
      let gone = away, food = 0;
      for (const e of x.effects) {
        if (e.kind === 'item' && isFood(e.item)) food += e.value;
        if (e.kind === 'leave' && e.person) gone |= 1 << e.person - 1;
        if (e.kind === 'return' && e.person) gone &= ~(1 << e.person - 1);
      }
      return lacks(x.to, day, byId.get(x.to)?.now ? day : day + 1, gone) - food;
    }));
    known.set(key, n);
    return n;
  };
  const short = Math.max(0, Math.ceil(lacks(built[0].id, 0, 0, 0) - packed)), gifts = all.some(e => e.kind === 'item' && e.value > 0 && isFood(e.item)), alone = party.length === 1;
  const purse = money + party.reduce((n, m) => n + (db.ClassItems[m.class + '#Money']?.Amount || 0), 0), price = Math.ceil(short * db.Items.Flour.BaseCost / 100);
  if (days) note('info', price > purse ? 'Not enough food for the road' : 'Food for the road', `At the normal pace this journey takes about ${days} days. ${alone ? 'One traveler eats' : party.length + ' travelers eat'} about ${about(eaten)} pounds of food on the way${all.some(e => e.kind === 'leave') ? ' (less while somebody is away)' : ''} and ${alone ? 'starts' : 'start'} with ${packed || 'none'}. `
    + (!short ? (gifts ? 'The scenes hand out the rest, whichever way the story goes.' : 'That is enough.') : `${gifts && short < eaten - packed ? 'With what the scenes hand out, about ' + Math.ceil(short / 10) * 10 + ' pounds are still missing. That costs' : 'The rest costs'} about $${price} in the shops, and the journey starts with $${purse}.`)
    + (price > purse ? ' Add food or money at the start, or let the story hand some out on the way.' : ''));
  if (playable.length) note('info', 'Minigames', 'These choices are played for, with the game’s own pages. Try them in the play-through of the Story map.', playable);
  if (minigames.length) note('info', 'Minigames are left out', 'These choices work as written, with luck, a check or a plain result.', minigames);
  note('info', 'Set for you', 'You can change all of this below.', [
    'The vehicle is the sail wagon, which needs no oxen.',
    'Each road looks the way the script says. Every town looks like Fort Kearny until you choose a look for it under Towns.',
    !month && 'The script names no month, so the journey starts in June.',
    guessed.length && 'The script gives no amounts to start with, so the party gets ' + guessed.join(', ') + '.',
    prices.size && 'Shop prices: ' + [...prices].map(([t, n]) => towns.find(x => x.id === t).name + ' ' + n + '%').join(', ') + '.',
    'All other shops sell the usual goods at the usual price.',
  ].filter(Boolean));
  const shops = prose.filter(l => !/^Prices\b/.test(l) && /\b(sells?|shops?|stores?|prices?)\b/i.test(l));
  if (shops.length) note('info', 'Set the shops yourself', 'The script says: ' + plain(shops.join(' ')));
  project.campaign.script = {file, notes};
  return {ok: true, project, problems: [], notes};
}
