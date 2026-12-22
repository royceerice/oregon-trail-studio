// The game's Journeys -> Travel list, read from its own tables, for the Studio's "In game" preview of a
// campaign's card (public/game-screens.js journeys()).
//   journeyMenu(cache) -> {title, blurb, cards:[{id, title, image, difficulty, color, legs,
//                         unlocked, goal, order}], difficulty:{Easy|Default|Hard:{label, color}}}
// Cards are the ScenarioTypes the game shows (not IsHidden) whose DT_ScenarioVisuals row is a Travel
// journey (SelectionMenuType NewEnumerator2), in the order the lab saw the menu: journeys a new profile
// has unlocked first (no unlock requirement), then locked ones, each group by UIOrder. A campaign
// (UIOrder 1100, always unlocked) goes after the unlocked stock cards. Locks depend on the player's
// progress, so a played profile may show more cards unlocked.
import fs from 'node:fs';
import path from 'node:path';
import {readPackage, dataTableRows, simplify} from './map-asset.mjs';

const DB = 'TheOregonTrail/Content/DB/GameDB.json';
const VISUALS = 'TheOregonTrail/Content/DataTables/DT_ScenarioVisuals';
const STRINGS = 'TheOregonTrail/Content/StringTables/UI/ST_UI_Scenarios.csv';
const TRAVEL = 'EScenarioType::NewEnumerator2';

// Key -> text from a string table CSV (quoted fields may hold commas, quotes and line breaks).
export function stringTable(text) {
  const out = new Map();
  let i = text.indexOf('\n') + 1;
  while (i < text.length) {
    const fields = [];
    for (;;) {
      let v = '';
      if (text[i] === '"') {
        i++;
        for (;;) { const q = text.indexOf('"', i); v += text.slice(i, q); i = q + 1; if (text[i] === '"') { v += '"'; i++; } else break; }
      } else { let j = i; while (j < text.length && !',\r\n'.includes(text[j])) j++; v = text.slice(i, j); i = j; }
      fields.push(v);
      if (text[i] === ',') { i++; continue; }
      while (text[i] === '\r' || text[i] === '\n') i++;
      break;
    }
    if (fields[0]) out.set(fields[0], fields[1] ?? '');
  }
  return out;
}

export function journeyMenu(cache) {
  const db = JSON.parse(fs.readFileSync(path.join(cache, DB), 'utf8'));
  const st = stringTable(fs.readFileSync(path.join(cache, STRINGS), 'utf8'));
  const text = ref => (ref?.key && st.get(ref.key)) || '';
  const rows = new Map(dataTableRows(readPackage(path.join(cache, VISUALS) + '.uasset', path.join(cache, VISUALS) + '.uexp')).rows.map(r => {
    const s = simplify(r.props), f = n => Object.entries(s).find(([k]) => k.startsWith(n + '_'))?.[1];
    return [r.name, {title: text(f('Title')), legs: f('NumLegs'), difficulty: text(f('Difficulty')), color: f('DifficultyTextColor')?.SpecifiedColor,
      image: String(f('ButtonImage') || '').split('.').pop().replace(/^S_/, 'T_'), type: f('SelectionMenuType'), unlock: f('isUnlockedBy')?.key || '', goal: text(f('isUnlockedBy'))}];
  }));
  // Linear UI colour to CSS (the game's DifficultyTextColor is linear).
  const css = c => !c ? '#7cf08a' : 'rgb(' + ['r', 'g', 'b'].map(k => Math.round(255 * (c[k] <= 0.0031308 ? 12.92 * c[k] : 1.055 * c[k] ** (1 / 2.4) - 0.055))).join(',') + ')';
  const cards = Object.entries(db.ScenarioTypes).filter(([id, t]) => !t.IsHidden && db.Scenarios[id]).map(([id, t]) => {
    const v = rows.get(db.Scenarios[id].VisualLink);
    if (!v || v.type !== TRAVEL) return null;
    const unlocked = !v.unlock || v.unlock === 'STUISC_UnlockedBy_None';
    return {id, title: v.title, image: 'UI/Main/Backgrounds/' + v.image, difficulty: v.difficulty, color: css(v.color), legs: v.legs, unlocked, goal: unlocked ? '' : v.goal, order: t.UIOrder};
  }).filter(Boolean).sort((a, b) => (b.unlocked - a.unlocked) || a.order - b.order);
  const label = row => ({label: rows.get(row)?.difficulty || '', color: css(rows.get(row)?.color)});
  return {
    title: (st.get('STUISC_Journeys_Travel_Title') || 'JOURNEYS - TRAVEL').replace(/<[^>]*>/g, ''),
    blurb: st.get('STUISC_Journeys_Travel_Desc') || '',
    cards,
    difficulty: {Easy: label('S_Easy'), Default: label('S_Default'), Hard: label('S_Hard')},
    defaultImage: 'UI/Main/Backgrounds/' + rows.get('S_Default').image,
  };
}
