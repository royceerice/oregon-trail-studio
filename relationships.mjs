import {familyLife} from './family-life.mjs';
import {keys,unit,slots} from './family-state.mjs';
import fs from 'fs';
import path from 'path';

export const RELATIONSHIP_TYPES = {
  none: {
    id: 'none',
    label: 'Strangers (Can Evolve!)',
    icon: '⚪',
    startBond: 10,
    benefits: 'Starts neutral—talk at camp & on the trail to discover backstories and evolve into Buddies, Best Friends, Awkward Crush, or Rivals!',
    cons: 'No starting perks until you talk and build trust.'
  },
  crush: {
    id: 'crush',
    label: 'Awkward Crush / Flirting',
    icon: '😳',
    startBond: 38,
    benefits: 'Nervous glances (+1 Morale), multi-turn flirting conversations, and confesses under the stars to become Sweethearts!',
    cons: 'Terrible pickup lines, tripping over oxen (-1 Hygiene), daydreaming (-1 Stamina), and jealousy.'
  },
  sweethearts: {
    id: 'sweethearts',
    label: 'Sweethearts (Courting)',
    icon: '💕',
    startBond: 62,
    benefits: '+2 Morale romance glow, Spend the Night Together, berry dates, and unlocks The Trail Wedding 3-stage quest!',
    cons: 'Late-night fatigue (-1 Stamina), risk of cheating/temptation drama if a third traveler flirts, and heartbreak on death.'
  },
  spouses: {
    id: 'spouses',
    label: 'Devoted Spouses (Married)',
    icon: '💍',
    startBond: 82,
    benefits: 'Daily devotion (+Morale, +1 Health wound care), Spend the Night Together, and deep partnership.',
    cons: 'Snoring wars, shared anxiety when sick (-Morale), risk of Secret Affair / Cheating scandal if tempted, and devastating Bereavement.'
  },
  strained_spouses: {
    id: 'strained_spouses',
    label: 'Strained Marriage (Cold War)',
    icon: '💔',
    startBond: 20,
    benefits: 'Unlocks deep Heart-to-Heart Reconciliation talks (+3 Morale relief if healed!).',
    cons: 'Passive-aggressive trail jabs, high vulnerability to Secret Affairs / Cheating, and icy silence (-1 Morale).'
  },
  affair_lovers: {
    id: 'affair_lovers',
    label: 'Secret Affair (Cheating!)',
    icon: '🔥',
    startBond: 55,
    benefits: 'Thrilling forbidden sparks (+2 Morale to affair pair) and midnight trysts behind the wagon!',
    cons: 'High danger of Suspicion, Witness Bribes (-Coffee), and getting CAUGHT RED-HANDED by the spouse (Camp Blowup & Brawl -2 Health)!'
  },
  parent_child: {
    id: 'parent_child',
    label: 'Parent → Child',
    icon: '👨‍👧',
    startBond: 80,
    benefits: 'Parent shields & mentors Child (+Health/+Hygiene, +Morale); unlocks "Passing the Torch" coming-of-age quest!',
    cons: '"Are we there yet?", pocket frogs (-1 Hygiene), rebellious teen dares, parental fatigue (-1 Stamina), and tragic grief.'
  },
  child_parent: {
    id: 'child_parent',
    label: 'Child → Parent',
    icon: '🧒',
    startBond: 80,
    benefits: 'Second traveler is Parent mentoring & shielding first traveler; unlocks "Passing the Torch" quest!',
    cons: '"Are we there yet?", pocket frogs, rebellious streak drama, parental fatigue, and severe grief.'
  },
  siblings: {
    id: 'siblings',
    label: 'Siblings',
    icon: '👫',
    startBond: 65,
    benefits: 'Teamwork flushing game (+Meat), playful banter (+Morale/+Stamina), mud prank wars, and unbreakable loyalty.',
    cons: 'Escalating pranks (-1 Hygiene), tattling, reckless dares (-1 Health risk), and old family grudges.'
  },
  buddies: {
    id: 'buddies',
    label: 'Campfire Buddies',
    icon: '🔥',
    startBond: 40,
    benefits: 'Easygoing trail laughs (+1 Morale), disastrous campfire stew comedy, and upgrades into Best Friends!',
    cons: 'Goofing off during chores (-1 Stamina).'
  },
  best_friends: {
    id: 'best_friends',
    label: 'Best Friends / Found Family',
    icon: '🤝',
    startBond: 75,
    benefits: 'Ride-or-die comrades: splits heavy gear (+Stamina), deep talks, heroic bear-ambush rescues, and hunting teamwork.',
    cons: 'Solidarity guilt (-1 Stamina refusing to let a sick friend walk alone) and caught-in-the-middle peacemaker stress.'
  },
  rivals: {
    id: 'rivals',
    label: 'Bitter Rivals',
    icon: '⚔️',
    startBond: -45,
    benefits: 'Spite-powered grit (+1 to +2 Stamina!) and Rivalry Wagers (+Meat/Money); can redeem into Unlikely Allies!',
    cons: 'Sabotage accusations, heated arguments (-1 Morale), and Trailside Brawls (-Health, FightCloud VFX)!'
  }
};

export const BACKSTORY_HOOKS = [
  { id: 'none', label: 'No Special Backstory Hook', desc: 'Let friendships, romances, and rivalries unfold naturally.' },
  { id: 'cheating_temptation', label: '🔥 Forbidden Affair & Cheating Temptation', desc: 'A restless spouse and a high-Flirtiness wagonmate share secret glances behind the canvas—setting up midnight trysts, cover-ups, and an explosive camp showdown!' },
  { id: 'too_flirty', label: '💘 Too Flirty for Their Own Good', desc: 'A shameless charmer flirts with everyone on the trail—scoring fort discounts while sparking fiery jealousy!' },
  { id: 'secret_crush', label: '💌 Secret Trail Crush', desc: 'Traveler 1 is secretly head-over-heels for Traveler 2—awkward blunders build to a multi-turn confession under the stars.' },
  { id: 'eloped', label: '💍 Eloped on the Run', desc: 'Married against their families\' wishes—fierce devotion (+Morale) mixed with high stress when supplies run thin.' },
  { id: 'old_grudge', label: '🪓 Old Family Grudge', desc: 'A bitter dispute over a lost heirloom fuels tension until they face the Burying the Hatchet reckoning.' },
  { id: 'love_triangle', label: '💔 Messy Love Triangle', desc: 'Two travelers are competing for the same companion\'s heart—leading to jealousy, secret talks, and an ultimatum!' }
];

// Universal tags required so route EventTagFilterGroups (Prairie_Filter, BlueRiver_Filter, Mountain_Filter, etc.) NEVER block our triggers!
export const UNIVERSAL_EVENT_TAGS = [
  'BlueRiver_Tag',
  'CaliforniaTrail_Desert_Tag',
  'CaliforniaTrail_Mountain_Tag',
  'CaliforniaTrail_Tag',
  'Dalles_Tag',
  'DesertHot_Tag',
  'Desert_Tag',
  'General_Tag',
  'HillyPrairies_Tag',
  'Mountain_Tag',
  'Prairies_Tag',
  'S_Lenape1_Tag',
  'S_LostHollow',
  'S_Pawnee1_Tag',
  'S_Treaty_Tag',
  'SnakeRiver_Tag',
  'Special_Tag',
  'TallTales_Tag',
  'Tutorial_Tag',
  'Zen_Tag'
];

export const DEFAULT_REL_CONFIG = {
  enabled: true,
  hubMode: 'always', // 'always' (Guaranteed Morning Interaction Hub every day!) | 'director' (% roll)
  slotLabels: ['Traveler 1 (Leader)', 'Traveler 2', 'Traveler 3', 'Traveler 4'],
  slotCharacters: ['Adventurer_Female_02', 'Banker_Male_01', 'Farmer_Female_01', 'Carpenter_Male_01'],
  personalities: [
    { flirtiness: 5, loyalty: 7, temper: 4, nurturing: 6, mischief: 5 },
    { flirtiness: 6, loyalty: 7, temper: 5, nurturing: 7, mischief: 5 },
    { flirtiness: 8, loyalty: 4, temper: 6, nurturing: 4, mischief: 8 },
    { flirtiness: 3, loyalty: 9, temper: 2, nurturing: 7, mischief: 6 }
  ],
  backstoryHook: 'cheating_temptation',
  spendNightMode: 'manual',
  cheatingEnabled: true,
  talkSystemEnabled: true,
  walkingBanterEnabled: true,
  modernHumor: true,
  dynamicProgression: true,
  questsEnabled: true,
  campfireActivities: true,
  coOpQuests: true,
  sideActivities: {
    hunting: true,
    fishing: true,
    camping: true,
    gathering: true,
    goldPanning: true,
    trading: true,
    crossings:true,rafting:true,sightseeing:true,forts:true,
    brokenDown: true
  },
  dailyChance: 75,
  benefitScale: 1,
  conScale: 1,
  speechBubbles: true,
  trailEvents: true,
  deathGrief: true,
  customStrings: {},
  pairs: {
    '0_1': 'spouses',
    '0_2': 'none',
    '0_3': 'best_friends',
    '1_2': 'affair_lovers',
    '1_3': 'buddies',
    '2_3': 'rivals'
  }
};

const PAIR_QV_MAP = {
  '0_1': 'RecruitMusician1',
  '0_2': 'RecruitMusician2',
  '0_3': 'RecruitMusician3',
  '1_2': 'RecruitMusician4',
  '1_3': 'RecruitMusician5',
  '2_3': 'FiddleCost'
};
const QUEST_QV = {
  wedding: 'FiddleIOU',       // 0 -> 1 (Proposed) -> 2 (Prepped) -> 3 (Married!)
  affair: 'KnowFiddleValue',  // 0 -> 1 (Forbidden Sparks) -> 2 (Midnight Tryst) -> 3 (Suspicion/Coverup) -> 4 (Caught Red-Handed!)
  torch: 'MetLewis',          // 0 -> 1 (Lesson 1) -> 2 (Coming of Age!)
  hatchet: 'AcceptQuest'      // 0 -> 1 (Sabotage) -> 2 (Reckoning!)
};

function csvEscape(str) {
  if (/[",\r\n]/.test(str)) return '"' + str.replace(/"/g, '""') + '"';
  return str;
}

function canonicalPairKey(a, b) {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

function normalizePairs(pairsObj, includeStrangers = false) {
  const active = [];
  for (const [key, rawType] of Object.entries(pairsObj || {})) {
    const typeKey = rawType || 'none';
    if (!RELATIONSHIP_TYPES[typeKey]) continue;
    if (typeKey === 'none' && !includeStrangers) continue;
    const [aStr, bStr] = key.split('_');
    let a = Number(aStr), b = Number(bStr);
    let type = typeKey;
    if (type === 'child_parent') {
      const tmp = a; a = b; b = tmp;
      type = 'parent_child';
    }
    const qv = PAIR_QV_MAP[canonicalPairKey(a, b)] || 'RecruitMusician1';
    active.push({ key: `${a}_${b}`, canonKey: canonicalPairKey(a, b), a, b, type, qv });
  }
  return active;
}

function findHighestStatSlot(personalities, field, fallback = 0) {
  let best = fallback, bestVal = -1;
  for (let i = 0; i < 4; i++) {
    const v = Number(personalities?.[i]?.[field] ?? 5);
    if (v > bestVal) { bestVal = v; best = i; }
  }
  return { slot: best, value: bestVal };
}

function findLowestStatSlot(personalities, field, fallback = 3) {
  let best = fallback, bestVal = 999;
  for (let i = 0; i < 4; i++) {
    const v = Number(personalities?.[i]?.[field] ?? 5);
    if (v < bestVal) { bestVal = v; best = i; }
  }
  return { slot: best, value: bestVal };
}

function statBarText(val) {
  const n = Math.max(1, Math.min(10, Math.round(Number(val || 5))));
  return n + "/10";
}

function getSlotArchetype(p) {
  const fl = Number(p?.flirtiness ?? 5), lo = Number(p?.loyalty ?? 7), te = Number(p?.temper ?? 4), nu = Number(p?.nurturing ?? 6), mi = Number(p?.mischief ?? 5);
  if (fl >= 8 && lo <= 4) return 'Shameless Heartbreaker';
  if (fl >= 8) return 'Frontier Charmer';
  if (nu >= 8 && lo >= 8) return 'Devoted Caretaker';
  if (te <= 2) return 'Camp Peacemaker';
  if (mi >= 8) return 'Chaos Prankster';
  if (te >= 8) return 'Hot-Blooded Firebrand';
  if (lo >= 8) return 'Steadfast Protector';
  return 'Seasoned Trail Companion';
}

function buildCharacterDossierText(slotIdx, config) {
  const p = config.personalities?.[slotIdx] || {};
  const role = getSlotArchetype(p);
  const lines = [
    `{CharacterName} — <Trait_Style>${role}</> (Party Slot ${slotIdx + 1})`,
    `Flirtiness: <Morale_Style>${statBarText(p.flirtiness)}</>   |   Loyalty: <Health_Style>${statBarText(p.loyalty)}</>`,
    `Temper: <Status_Style>${statBarText(p.temper)}</>   |   Nurturing: <Stamina_Style>${statBarText(p.nurturing)}</>`,
    `Mischief & Humor: <Item_Style>${statBarText(p.mischief)}</>`
  ];
  const relDescs = [];
  for (let other = 0; other < 4; other++) {
    if (other === slotIdx) continue;
    const key = canonicalPairKey(slotIdx, other);
    let raw = config.pairs?.[key] || 'none';
    if (raw === 'none') continue;
    let label = RELATIONSHIP_TYPES[raw]?.label || raw;
    if (raw === 'parent_child') label = slotIdx < other ? 'Parent of' : 'Child of';
    else if (raw === 'child_parent') label = slotIdx < other ? 'Child of' : 'Parent of';
    const otherName = config.slotLabels?.[other] || `Slot ${other + 1}`;
    relDescs.push(`${label} ${otherName} (Slot ${other + 1})`);
  }
  lines.push(relDescs.length > 0
    ? `Family & Bonds: <Morale_Style>${relDescs.join('  •  ')}</>`
    : 'Family & Bonds: <Stat_Style>Unattached Traveler (Talk at camp to build bonds!)</>');
  return lines.join('\\n');
}

function buildFamilyTreeLedgerText(config) {
  const nm = i => config.slotLabels?.[i] || `Slot ${i + 1}`;
  const hookObj = BACKSTORY_HOOKS.find(b => b.id === config.backstoryHook) || BACKSTORY_HOOKS[0];
  const lines = [`<Name_Style>PARTY FAMILY TREE & RELATIONSHIP LEDGER</>`];

  const parents = [], marriages = [], siblings = [], romances = [], dramas = [];
  for (const [k, v] of Object.entries(config.pairs || {})) {
    if (!v || v === 'none' || !RELATIONSHIP_TYPES[v]) continue;
    const [a, b] = k.split('_').map(Number);
    if (v === 'spouses') marriages.push(`${nm(a)} & ${nm(b)} (Married)`);
    else if (v === 'strained_spouses') dramas.push(`${nm(a)} & ${nm(b)} (Strained Marriage)`);
    else if (v === 'parent_child') parents.push(`${nm(a)} → Parent of ${nm(b)}`);
    else if (v === 'child_parent') parents.push(`${nm(b)} → Parent of ${nm(a)}`);
    else if (v === 'siblings') siblings.push(`${nm(a)} & ${nm(b)} (Siblings)`);
    else if (v === 'sweethearts' || v === 'crush') romances.push(`${nm(a)} & ${nm(b)} (${RELATIONSHIP_TYPES[v].label})`);
    else if (v === 'affair_lovers') dramas.push(`${nm(a)} & ${nm(b)} (SECRET AFFAIR!)`);
    else if (v === 'rivals') dramas.push(`${nm(a)} vs. ${nm(b)} (Bitter Rivals)`);
    else romances.push(`${nm(a)} & ${nm(b)} (${RELATIONSHIP_TYPES[v].label})`);
  }

  if (marriages.length) lines.push(`Marriages: <Morale_Style>${marriages.join(' • ')}</>`);
  if (parents.length) lines.push(`Lineage: <Health_Style>${parents.join(' • ')}</>`);
  if (siblings.length) lines.push(`Siblings: <Stamina_Style>${siblings.join(' • ')}</>`);
  if (romances.length) lines.push(`Bonds & Courtship: <Item_Style>${romances.join(' • ')}</>`);
  if (dramas.length) lines.push(`Active Drama & Feuds: <Status_Style>${dramas.join(' • ')}</>`);
  if (lines.length === 1) lines.push('<Stat_Style>Four independent travelers—use Morning Talks to forge friendships, romances, or rivalries!</>');
  lines.push(`Story Hook: <Trait_Style>${hookObj.label.replace(/^[^\w]+/, '')}</>`);
  return lines.join('\\n');
}

function resolveAffairCast(config, activePairs) {
  // Find a married/sweethearts pair + a 3rd lover!
  const committed = activePairs.find(p => ['spouses', 'strained_spouses', 'sweethearts'].includes(p.type)) || { a: 0, b: 1, type: 'spouses' };
  const explicitAffair = activePairs.find(p => p.type === 'affair_lovers');
  if (explicitAffair) {
    // Figure out who is cheating on whom
    let cheater = explicitAffair.a, lover = explicitAffair.b, betrayed = committed.a;
    if (committed.a === explicitAffair.a) { cheater = committed.a; betrayed = committed.b; lover = explicitAffair.b; }
    else if (committed.b === explicitAffair.a) { cheater = committed.b; betrayed = committed.a; lover = explicitAffair.b; }
    else if (committed.a === explicitAffair.b) { cheater = committed.a; betrayed = committed.b; lover = explicitAffair.a; }
    else if (committed.b === explicitAffair.b) { cheater = committed.b; betrayed = committed.a; lover = explicitAffair.a; }
    const witness = [0, 1, 2, 3].find(x => x !== cheater && x !== betrayed && x !== lover) ?? 3;
    return { cheater, betrayed, lover, witness };
  }
  // Otherwise pick the less-loyal / flirtier partner of committed pair + highest-flirtiness outsider
  const pA = config.personalities?.[committed.a] || {};
  const pB = config.personalities?.[committed.b] || {};
  const scoreA = Number(pA.flirtiness || 5) - Number(pA.loyalty || 5);
  const scoreB = Number(pB.flirtiness || 5) - Number(pB.loyalty || 5);
  const cheater = scoreB > scoreA ? committed.b : committed.a;
  const betrayed = cheater === committed.a ? committed.b : committed.a;
  const outsiders = [0, 1, 2, 3].filter(x => x !== committed.a && x !== committed.b);
  outsiders.sort((x, y) => Number(config.personalities?.[y]?.flirtiness || 5) - Number(config.personalities?.[x]?.flirtiness || 5));
  const lover = outsiders[0] ?? 2;
  const witness = outsiders[1] ?? 3;
  return { cheater, betrayed, lover, witness };
}

const extras=[
 ['E_Loc_RiverCrossing','crossings','Read the current','Pair up to mark a shallow channel','Test the ropes together'],
 ['E_Loc_CT_RiverCrossing','crossings','A cold California crossing','Share a dry blanket','Brace the wheels together'],
 ['E_Loc_Raft_Pre','rafting','Last preparations on the bank','Tie a safety line between packs','Practice a rowing rhythm'],
 ['E_Loc_ChimneyRock_Pre','sightseeing','A sight to remember','Sketch the rock in the journal','Carve initials in a walking stick'],
 ['E_Loc_FortKearny_Pre','forts','An afternoon at Fort Kearny','Go on a fort date','Browse the market together']
];
export const familyLocations=extras.map(([id])=>'TheOregonTrail/Content/Events/'+id+'.json');

export function compileRelationshipsToStaging({ config, cacheDir, stagingDir }) {
  const managedFiles = [...familyLocations,
    'TheOregonTrail/Content/Events/Trigger/E_StartDay.json',
    'TheOregonTrail/Content/Events/Trigger/E_BrokenDownStartDay.json',
    'TheOregonTrail/Content/Events/E_Breakdown_00_NewDaily.json',
    'TheOregonTrail/Content/Events/TravelDialog/E_ExampleDialog.json',
    'TheOregonTrail/Content/Events/Item/E_Item_Guidebook_Wayfinding.json',
    'TheOregonTrail/Content/Events/Trigger/E_Character_Death.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Hunting.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Fishing.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Camp_Rest.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Gather.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_CT_Gold.json',
    'TheOregonTrail/Content/Events/Waypoint/E_Way_Trade.json',
    'TheOregonTrail/Content/StringTables/Events/ST_Events.csv',
    'TheOregonTrail/Content/DB/GameDB.json',
    'TheOregonTrail/Content/DB/GameDB_Update7.json',
    'TheOregonTrail/Content/DB/GameDB_Update8.json',
    'TheOregonTrail/Content/DB/GameDB_Update9.json'
  ];
  for (const rel of managedFiles) {
    const p = path.join(stagingDir, rel);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }

  if (!config?.enabled) {
    return { activeCount: 0, generatedEvents: 0, generatedStrings: 0, hookedWaypoints: 0 };
  }

  const allPairs = normalizePairs(Object.fromEntries(keys.map(k=>[k,RELATIONSHIP_TYPES[config.pairs?.[k]]?config.pairs[k]:'none'])), true);
  const activePairs = allPairs.filter(p=>p.type!=='none');
  const affairCast = resolveAffairCast(config, activePairs);
  const peacemakerInfo = findLowestStatSlot(config.personalities, 'temper', 3);
  const mischiefInfo = findHighestStatSlot(config.personalities, 'mischief', 2);

  const customStrings = config.customStrings || {};
  const strings = new Map();
  const addStr = (k, defaultVal) => {
    const val = (typeof customStrings[k] === 'string' && customStrings[k].trim()) ? customStrings[k] : defaultVal;
    strings.set(k, val);
    return k;
  };

  const bMult = Math.max(1, Number(config.benefitScale || 1));
  const cMult = Math.max(1, Number(config.conScale || 1));
  const chance = Math.max(10, Math.min(100, Number(config.dailyChance || 75)));
  let generatedBlocks = 0;

  // =========================================================================
  // 1. E_StartDay.json — FIXED WITH UNIVERSAL_EVENT_TAGS & INTERACTIVE HUB!
  // =========================================================================
  const sd = JSON.parse(
    fs.readFileSync(path.join(cacheDir, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'), 'utf8')
  );
  sd.DefaultStringTablePrefix = '';
  sd.Tags = UNIVERSAL_EVENT_TAGS; // <-- CRITICAL FIX: unlocks E_StartDay on EVERY region & route!
  sd.Quest = 'TheBand';
  sd.Locals.FamOGParty = ['GroupAdd', ['GroupAdd', ['GroupAlive'], ['GroupDead']], ['GroupAbandoned']];
  sd.Locals.FamSlot0 = ['SelectCharacterIndexFromGroup', 0, '$FamOGParty'];
  sd.Locals.FamSlot1 = ['SelectCharacterIndexFromGroup', 1, '$FamOGParty'];
  sd.Locals.FamSlot2 = ['SelectCharacterIndexFromGroup', 2, '$FamOGParty'];
  sd.Locals.FamSlot3 = ['SelectCharacterIndexFromGroup', 3, '$FamOGParty'];
  sd.Locals.FamLive0 = ['SelectCharacterIndexFromGroup', 0, ['GroupAlive']];
  sd.Locals.FamLive1 = ['SelectCharacterIndexFromGroup', 1, ['GroupAlive']];
  sd.Locals.FamRoll = 0;
  sd.Locals.FamSubRoll = 0;
  sd.Locals.FamMenuShown = 0;

  let nid = 600;
  const nextId = p => `${p}#${nid++}`;

  // Helper: Multi-option MenuSelect builder
  function makeMenu({ charA, charB, promptKey, promptTxt, options }) {
    generatedBlocks++;
    const kP = addStr(promptKey, promptTxt);
    const menuId = nextId('MenuSelect');
    sd.Nodes[menuId] = {
      EditorPosition: [0, 0],
      Text: [kP, ['CharacterVisual', charA], ['Character', charA], ['Character1', charB]],
      MenuOptions: options.map((o, i) => {
        const kO = addStr(`${promptKey}_O${i + 1}`, o.label);
        const mo = {
          EditorPosition: [0, 0],
          NextNode: o.nextNode,
          Text: [kO, ['Character', charA], ['Character1', charB]]
        };
        if (o.condition) mo.Condition = o.condition;
        return mo;
      })
    };
    return menuId;
  }

  function makePage({ key, txt, visualChar, charA, charB, next }) {
    const k = addStr(key, txt);
    const id = nextId('DisplayPage');
    sd.Nodes[id] = {
      EditorPosition: [0, 0],
      Text: [k, ['CharacterVisual', visualChar || charA], ['Character', charA], ['Character1', charB]],
      ...(next ? { Next: next } : {})
    };
    return id;
  }

  function makeBubble({ key, txt, speaker, other, style = 'NormalLeft', next }) {
    const k = addStr(key, txt);
    const id = nextId('DisplaySpeechBubble');
    sd.Nodes[id] = {
      EditorPosition: [0, 0],
      Text: [k, ['CharacterVisual', speaker], ['Character', speaker], ['Character1', other || speaker]],
      Type: 'Character',
      Style: style,
      Queue: false,
      ...(next ? { Next: next } : {})
    };
    return id;
  }

  function makeStat(target, stat, val, next) {
    const id = nextId('SetStat');
    sd.Nodes[id] = { EditorPosition: [0, 0], Character: target, Stat: stat, Value: val, Type: 'Add', ...(next ? { Next: next } : {}) };
    return id;
  }

  function makeInv(item, amt, next) {
    const id = nextId('SetInventory');
    sd.Nodes[id] = { EditorPosition: [0, 0], Items: [[item, amt]], ...(next ? { Next: next } : {}) };
    return id;
  }

  function makeQV(qv, val, isAdd, next) {
    const id = nextId('SetQuestVariable');
    sd.Nodes[id] = {
      EditorPosition: [0, 0],
      QuestVariable: qv,
      SetDataFunc: isAdd ? ['Add', `@${qv}`, val] : val,
      ...(next ? { Next: next } : {})
    };
    return id;
  }

  const dailyBanterEntry = nextId('DevRerouteNode');
  sd.Nodes[dailyBanterEntry] = { EditorPosition: [0, 0] };

  // =========================================================================
  // SUB-SYSTEM 0: IN-GAME FAMILY TREE PAGE & PER-CHARACTER NEW STATS MENU!
  // =========================================================================
  const famTreeHubId = nextId('MenuSelect');
  const charDossierMenus = [];
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const cSlot = `$FamSlot${sIdx}`;
    const dKey = addStr(`E_Fam_Dossier_Slot${sIdx}`, buildCharacterDossierText(sIdx, config));
    const dMenuId = nextId('MenuSelect');
    const oBack = addStr(`E_Fam_Dossier_Back_${sIdx}`, 'Back to the family tree');
    const oTalk = addStr(`E_Fam_Dossier_Talk_${sIdx}`, 'Choose a pair');
    const oExit = addStr(`E_Fam_Dossier_Exit_${sIdx}`, 'Hit the trail');
    sd.Nodes[dMenuId] = {
      EditorPosition: [0, 0],
      Text: [dKey, ['CharacterVisual', cSlot], ['Character', cSlot]],
      MenuOptions: [
        { EditorPosition: [0, 0], NextNode: famTreeHubId, Text: oBack },
        { EditorPosition: [0, 0], NextNode: 'placeholder_talk', Text: oTalk },
        { EditorPosition: [0, 0], NextNode: dailyBanterEntry, Text: oExit }
      ]
    };
    charDossierMenus.push(dMenuId);
  }

  const kTreePrompt = addStr('E_Fam_Tree_MainLedger', buildFamilyTreeLedgerText(config));
  const treeMenuOpts = [];
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const cSlot = `$FamSlot${sIdx}`;
    const role = getSlotArchetype(config.personalities?.[sIdx]);
    const kBtn = addStr(`E_Fam_Tree_Inspect_${sIdx}`, 'Inspect {CharacterName}');
    treeMenuOpts.push({
      EditorPosition: [0, 0],
      Condition: ['And', ['Greater', ['CountGroup', '$FamOGParty'], sIdx], ['IsCharacterAlive', cSlot]],
      NextNode: charDossierMenus[sIdx],
      Text: [kBtn, ['CharacterVisual', cSlot], ['Character', cSlot]]
    });
  }
  const kBackHub = addStr('E_Fam_Tree_BackHub', '← Back to Morning Camp Hub');
  treeMenuOpts.push({ EditorPosition: [0, 0], NextNode: 'placeholder_hub', Text: kBackHub });

  sd.Nodes[famTreeHubId] = {
    EditorPosition: [0, 0],
    Text: [kTreePrompt, ['CharacterVisual', '$FamLive0'], ['Character', '$FamLive0']],
    MenuOptions: treeMenuOpts
  };
  generatedBlocks++;

  // =========================================================================
  // SUB-SYSTEM 1: MULTI-TURN "GET TO KNOW EACH OTHER" CONVERSATION ENGINE!
  // =========================================================================
  const life=familyLife({sd,config,pairs:allPairs,nextId,makeMenu,makeStat,makePage,makeBubble,makeInv,makeQV,exit:dailyBanterEntry});
  const tCharA = '$LifeA', tCharB = '$LifeB';
  const tBoth = ['GroupAdd', tCharA, tCharB];

  // Turn 2A: After asking about Past in Missouri
  const pastOut1 = makePage({
    key: 'E_Fam_Talk_Past_Out1',
    txt: '{CharacterName} confesses their own fears about leaving home behind. {CharacterName1} clasps their shoulder warmly—a genuine bond of trust forms between them! (+2 Morale, +15 Bond)',
    visualChar: tCharB, charA: tCharA, charB: tCharB, next: life.commit
  });
  const pastChain1 = makeStat(tBoth, 'Morale', 2 * bMult, life.adjust(15,0,0,0,pastOut1));

  const pastOut2 = makePage({
    key: 'E_Fam_Talk_Past_Out2',
    txt: '{CharacterName} cracks a dry frontier joke that catches {CharacterName1} completely off guard! Both burst out laughing as the tension melts away. (+1 Morale, +1 Stamina, +10 Bond)',
    visualChar: tCharB, charA: tCharA, charB: tCharB, next: life.commit
  });
  const pastChain2 = makeStat(tBoth, 'Morale', 1 * bMult, makeStat(tBoth, 'Stamina', 1, life.adjust(10,0,0,0,pastOut2)));

  const pastOut3 = makePage({
    key: 'E_Fam_Talk_Past_Out3',
    txt: '{CharacterName} leans in softly: "Maybe what we\'re both looking for is right here on this wagon." {CharacterName1} blushes crimson, heart racing as a romantic spark ignites! (+2 Morale, +18 Romantic Bond)',
    visualChar: tCharB, charA: tCharA, charB: tCharB, next: life.commit
  });
  const pastChain3 = makeStat(tBoth, 'Morale', 2 * bMult, life.adjust(18,0,15,0,pastOut3));

  const talkPastTurn2 = makeMenu({
    charA: tCharA, charB: tCharB,
    promptKey: 'E_Fam_Talk_Past_T2',
    promptTxt: '{CharacterName1} sighs softly, admitting they left everything behind in Missouri chasing one last chance at a better life—and asks why {CharacterName} really came west.',
    options: [
      { label: 'Confide a secret', nextNode: pastChain1 },
      { label: 'Lighten the mood', nextNode: pastChain2 },
      { label: 'Flirt with them (+15 Spark)', condition: ['Equal','$LifeKin',0], nextNode: pastChain3 }
    ]
  });
  const talkPastIntro = makeBubble({
    key: 'E_Fam_Talk_Past_Bub',
    txt: 'Tell me the truth, {CharacterName1}—what did you leave behind back in Missouri?',
    speaker: tCharA, other: tCharB, style: 'NormalLeft', next: talkPastTurn2
  });

  // Turn 2B: Trail Check-In / Helping Out / Stirring Drama
  const chkOut1 = makePage({
    key: 'E_Fam_Talk_Help_Out1',
    txt: '{CharacterName} shoulders {CharacterName1}\'s heavy pack for the next five miles. Grateful beyond words, {CharacterName1} vows not to forget the kindness! (+2 Friend Stamina, -1 Your Stamina, +15 Bond)',
    visualChar: tCharB, charA: tCharA, charB: tCharB, next: life.commit
  });
  const chkChain1 = makeStat(tCharA, 'Stamina', -1, makeStat(tCharB, 'Stamina', 2 * bMult, life.adjust(15,0,0,0,chkOut1)));

  const chkOut2 = makePage({
    key: 'E_Fam_Talk_Help_Out2',
    txt: 'Pouring out a precious cup of steaming camp coffee, {CharacterName} and {CharacterName1} clink tin mugs together at sunrise! (-1 Coffee, +2 Morale, +2 Stamina, +15 Bond)',
    visualChar: tCharB, charA: tCharA, charB: tCharB, next: life.commit
  });
  const chkChain2 = makeInv('ItemCoffee', -1, makeStat(tBoth, 'Morale', 2 * bMult, makeStat(tBoth, 'Stamina', 2, life.adjust(15,0,0,0,chkOut2))));

  const chkOut3 = makePage({
    key: 'E_Fam_Talk_Help_Out3',
    txt: '{CharacterName} calls out {CharacterName1} for slacking! Tempers flare into a fierce rivalry argument—both march twice as hard out of pure spite! (-1 Morale, +2 Spite Stamina, -12 Bond)',
    visualChar: tCharB, charA: tCharA, charB: tCharB, next: life.commit
  });
  const chkChain3 = makeStat(tBoth, 'Morale', -1 * cMult, makeStat(tBoth, 'Stamina', 2, life.adjust(-12,12,0,0,chkOut3)));

  const talkHelpTurn2 = makeMenu({
    charA: tCharA, charB: tCharB,
    promptKey: 'E_Fam_Talk_Help_T2',
    promptTxt: 'Walking alongside the oxen, {CharacterName1} admits the endless miles are starting to wear on their nerves.',
    options: [
      { label: 'Carry their gear', nextNode: chkChain1 },
      { label: 'Share 1 coffee', condition: ['GreaterOrEqual', ['CountItem', 'ItemCoffee'], 1], nextNode: chkChain2 },
      { label: 'Challenge their nerve', nextNode: chkChain3 }
    ]
  });

  // Top-level "Talk & Get to Know Someone" Router Menu
  const talkRootMenu = makeMenu({
    charA: tCharA, charB: tCharB,
    promptKey: 'E_Fam_Talk_Root',
    promptTxt: '💬 CONVERSATION TIME: {CharacterName} walks up beside {CharacterName1} as the camp stirs awake. How do you approach them?',
    options: [
      { label: 'Ask about their past', nextNode: talkPastIntro },
      { label: 'Ask how they are holding up', nextNode: talkHelpTurn2 },
      { label: 'Back to camp duties', nextNode: dailyBanterEntry }
    ]
  });

  // =========================================================================
  // SUB-SYSTEM 2: FULL 4-STAGE CHEATING ON SPOUSE / SECRET AFFAIR ARC!
  // =========================================================================
  const cCheater = `$FamSlot${affairCast.cheater}`;
  const cBetrayed = `$FamSlot${affairCast.betrayed}`;
  const cLover = `$FamSlot${affairCast.lover}`;
  const affairGroup = ['GroupAdd', cCheater, cLover];

  // --- Affair Stage 1 (0 -> 1): Forbidden Sparks Behind the Wagon ---
  const af1Resist = makeStat(['GroupAdd', cCheater, cBetrayed], 'Morale', 2 * bMult, makePage({
    key: 'E_Fam_Af1_Resist',
    txt: '{CharacterName} steps back firmly, remembering their vows. Staying faithful leaves their conscience clear and strengthens their marriage! (+2 Spouse Morale)',
    visualChar: cBetrayed, charA: cCheater, charB: cLover, next: dailyBanterEntry
  }));

  const af1KissPage = makePage({
    key: 'E_Fam_Af1_Kiss',
    txt: 'Behind the canvas supply tarp, {CharacterName} and {CharacterName1} share a breathless, stolen kiss—knowing full well how explosive this secret will be if {CharacterName}\'s spouse finds out! (+2 Morale thrill, Secret Affair Stage 1!)',
    visualChar: cLover, charA: cCheater, charB: cLover, next: dailyBanterEntry
  });
  const af1Indulge = makeQV(QUEST_QV.affair, 1, false, makeStat(affairGroup, 'Morale', 2 * bMult, af1KissPage));

  const afStage1Menu = makeMenu({
    charA: cCheater, charB: cLover,
    promptKey: 'E_Fam_Af1_Prompt',
    promptTxt: '🔥 FORBIDDEN SPARKS (Affair Stage 1/4): While {CharacterName}\'s partner is distracted repacking crates, {CharacterName1} corners {CharacterName} behind the wagon, brushing their fingers together with an unmistakable, dangerous look...',
    options: [
      { label: 'Give in to temptation', nextNode: af1Indulge },
      { label: 'Stay loyal', nextNode: af1Resist },
      { label: 'Play dumb and hurry back to the campfire', nextNode: dailyBanterEntry }
    ]
  });

  // --- Affair Stage 2 (1 -> 2): Midnight Tryst & Stealth SkillCheck! ---
  const af2PassPage = makePage({
    key: 'E_Fam_Af2_Pass',
    txt: 'Slipping past the sleeping camp like shadows, {CharacterName} and {CharacterName1} spend a reckless midnight hour together behind the ridge! Neither notices a dropped wildflower ribbon near the wagon wheel... (Affair Stage 2!)',
    visualChar: cLover, charA: cCheater, charB: cLover, next: dailyBanterEntry
  });
  const af2Pass = makeQV(QUEST_QV.affair, 2, false, makeStat(affairGroup, 'Morale', 2 * bMult, makeStat(affairGroup, 'Stamina', -1, af2PassPage)));

  // Caught noise sub-menu when stealth fails!
  const af2LieOk = makeQV(QUEST_QV.affair, 2, false, makePage({
    key: 'E_Fam_Af2_LieOk',
    txt: '"Just checking a loose ox tether, darling!" Somehow {CharacterName}\'s spouse mumbles and rolls back asleep—a heart-stopping close call! (Affair Stage 2!)',
    visualChar: cCheater, charA: cCheater, charB: cLover, next: dailyBanterEntry
  }));
  const af2Dive = makeQV(QUEST_QV.affair, 2, false, makeStat(cCheater, 'Hygiene', -2, makePage({
    key: 'E_Fam_Af2_Dive',
    txt: '{CharacterName} dives headfirst into a muddy briar bush while {CharacterName1} sprints the other way! Nobody is caught, though {CharacterName} wakes up covered in thorns and mud! (-2 Hygiene, Affair Stage 2)',
    visualChar: cCheater, charA: cCheater, charB: cLover, next: dailyBanterEntry
  })));
  const af2NoiseMenu = makeMenu({
    charA: cCheater, charB: cLover,
    promptKey: 'E_Fam_Af2_Noise',
    promptTxt: '💥 CRACK! {CharacterName} steps on dry kindling in the dark! Inside the wagon, their spouse bolts upright: "Who\'s out there?!"',
    options: [
      { label: 'Bluff about checking the oxen', nextNode: af2LieOk },
      { label: 'Hide in the thorns', nextNode: af2Dive }
    ]
  });

  const af2StealthCheck = nextId('SkillCheck');
  sd.Nodes[af2StealthCheck] = {
    EditorPosition: [0, 0],
    StatToCheck: 'Wayfinding', PartyMember: cCheater, Difficulty: 'Default', ImproveStat: false, RevealTiming: 'None',
    OnFailed: af2NoiseMenu, Next: af2Pass
  };

  const af2EndAffair = makeQV(QUEST_QV.affair, 0, false, makeStat(cLover, 'Morale', -1, makePage({
    key: 'E_Fam_Af2_End',
    txt: 'Whispering that the guilt is too heavy, {CharacterName} calls off the secret tryst before someone\'s heart is shattered. (-1 Lover Morale, Affair Ended)',
    visualChar: cLover, charA: cCheater, charB: cLover, next: dailyBanterEntry
  })));

  const afStage2Menu = makeMenu({
    charA: cCheater, charB: cLover,
    promptKey: 'E_Fam_Af2_Prompt',
    promptTxt: '🌙 MIDNIGHT TRYST (Affair Stage 2/4): Everyone else is asleep around the dying embers. {CharacterName1} taps twice on the wagon board—motioning for {CharacterName} to sneak out into the dark...',
    options: [
      { label: 'Sneak out / Wayfinding', nextNode: af2StealthCheck },
      { label: 'End the affair', nextNode: af2EndAffair },
      { label: 'Stay put tonight—too risky', nextNode: dailyBanterEntry }
    ]
  });

  // --- Affair Stage 3 (2 -> 3): Spouse Suspicion, Gaslighting & Witness Bribe! ---
  const af3GasOk = makeQV(QUEST_QV.affair, 3, false, makePage({
    key: 'E_Fam_Af3_GasOk',
    txt: '"We were secretly planning an Oregon homestead surprise for you!" {CharacterName1} narrows their eyes, half-convinced—buying one last fragile day before the truth unravels... (Affair Stage 3!)',
    visualChar: cBetrayed, charA: cCheater, charB: cBetrayed, next: dailyBanterEntry
  }));
  const af3GasFail = makeQV(QUEST_QV.affair, 3, false, makeStat(cBetrayed, 'Morale', -2 * cMult, makePage({
    key: 'E_Fam_Af3_GasFail',
    txt: '{CharacterName} stammers and mixes up their alibi! {CharacterName1}\'s face goes pale with suspicion—they are watching every move now! (-2 Spouse Morale, Affair Stage 3!)',
    visualChar: cBetrayed, charA: cCheater, charB: cBetrayed, next: dailyBanterEntry
  })));
  const af3WitCheck = nextId('SkillCheck');
  sd.Nodes[af3WitCheck] = {
    EditorPosition: [0, 0],
    StatToCheck: 'Wit', PartyMember: cCheater, Difficulty: 'Hard', ImproveStat: false, RevealTiming: 'None',
    OnFailed: af3GasFail, Next: af3GasOk
  };

  const af3Bribe = makeInv('ItemCoffee', -1, makeQV(QUEST_QV.affair, 3, false, makePage({
    key: 'E_Fam_Af3_Bribe',
    txt: 'Slipping a tin of prized Coffee to a campmate buys a quick alibi ("They were helping me mend harness straps!"). {CharacterName1} backs off, though the tension is unbearable! (-1 Coffee, Affair Stage 3)',
    visualChar: cBetrayed, charA: cCheater, charB: cBetrayed, next: dailyBanterEntry
  })));

  const af3Confess = makeQV(QUEST_QV.affair, 0, false, makeStat(cBetrayed, 'Morale', -3 * cMult, makePage({
    key: 'E_Fam_Af3_Confess',
    txt: 'Unable to lie another mile, {CharacterName} breaks down and confesses everything. {CharacterName1} turns away in silent tears—sparing a public brawl, but plunging the marriage into icy heartbreak. (-3 Spouse Morale)',
    visualChar: cBetrayed, charA: cCheater, charB: cBetrayed, next: dailyBanterEntry
  })));

  const afStage3Menu = makeMenu({
    charA: cCheater, charB: cBetrayed,
    promptKey: 'E_Fam_Af3_Prompt',
    promptTxt: '🕵️ SUSPICION AT CAMP (Affair Stage 3/4): {CharacterName1} holds up a matching wildflower ribbon found behind the ridge and confronts {CharacterName} directly: "Why were you sneaking off in the middle of the night?!"',
    options: [
      { label: 'Invent an alibi / Hard Wit', nextNode: af3WitCheck },
      { label: 'Bribe a witness / 1 coffee', condition: ['GreaterOrEqual', ['CountItem', 'ItemCoffee'], 1], nextNode: af3Bribe },
      { label: 'Confess before they find out', nextNode: af3Confess }
    ]
  });

  // --- Affair Stage 4 (3 -> 4): CAUGHT RED-HANDED! (Showdown + FightCloud Brawl!) ---
  const af4Beg = makeQV(QUEST_QV.affair, 0, false, makeStat(cBetrayed, 'Morale', -3 * cMult, makeStat(cLover, 'Morale', -2, makePage({
    key: 'E_Fam_Af4_Beg',
    txt: 'Dropping to their knees in the dirt, {CharacterName} begs {CharacterName1} for forgiveness and ends the affair on the spot. Both hearts are bruised, leaving a cold war that will take miles of devotion to mend. (-3 Spouse Morale, -2 Lover Morale)',
    visualChar: cBetrayed, charA: cCheater, charB: cBetrayed, next: dailyBanterEntry
  }))));

  const af4Flaunt = makeQV(QUEST_QV.affair, 4, false, makeStat(affairGroup, 'Morale', 2, makeStat(cBetrayed, 'Morale', -3 * cMult, makeStat(cBetrayed, 'Stamina', 2, makePage({
    key: 'E_Fam_Af4_Flaunt',
    txt: 'GASPS ECHO ACROSS CAMP! {CharacterName} takes their lover\'s hand right in front of {CharacterName1} and refuses to apologize! {CharacterName1} swears bitter vengeance, marching ahead fueled by pure fury! (Marriage Shattered!)',
    visualChar: cLover, charA: cCheater, charB: cBetrayed, next: dailyBanterEntry
  })))));

  const af4BrawlPage = makePage({
    key: 'E_Fam_Af4_Brawl',
    txt: '💥 ALL-OUT CAMP BRAWL! {CharacterName1} lunges across the campfire in a tornado of fists and flying dust! By the time the party pulls everyone apart, clothes are torn, ribs are bruised, and the whole trail heard the scandal! (-2 Health, -2 Hygiene!)',
    visualChar: cBetrayed, charA: cCheater, charB: cBetrayed, next: dailyBanterEntry
  });
  const af4BrawlStats = makeQV(QUEST_QV.affair, 0, false, makeStat(affairGroup, 'Health', -2 * cMult, makeStat(affairGroup, 'Hygiene', -2, af4BrawlPage)));
  const af4Shake = nextId('SetCameraShake');
  sd.Nodes[af4Shake] = { EditorPosition: [0, 0], Type: 'Light', Duration: 4, Next: af4BrawlStats };
  const af4Vfx = nextId('PlayCharacterVFX');
  sd.Nodes[af4Vfx] = { EditorPosition: [0, 0], Characters: cCheater, Effect: 'FightCloud', Delay: 0, Next: af4Shake };

  const afStage4Menu = makeMenu({
    charA: cCheater, charB: cBetrayed,
    promptKey: 'E_Fam_Af4_Prompt',
    promptTxt: '💔 CAUGHT RED-HANDED! (Affair Finale 4/4): {CharacterName1} rounds the supply wagon and freezes—catching {CharacterName} wrapped in their secret lover\'s arms! The entire party stops dead in stunned silence!',
    options: [
      { label: 'Apologize and end the affair', nextNode: af4Beg },
      { label: 'Break your vows openly', nextNode: af4Flaunt },
      { label: 'Start a fight (-2 Health)', nextNode: af4Vfx }
    ]
  });

  // Affair stage router (0 -> Stage 1, 1 -> Stage 2, 2 -> Stage 3, >=3 -> Stage 4)
  const afRoute0 = nextId('IfElse'), afRoute1 = nextId('IfElse'), afRoute2 = nextId('IfElse');
  sd.Nodes[afRoute0] = { EditorPosition: [0, 0], Condition: ['Equal', ['GetQuestValue', 'TheBand', QUEST_QV.affair], 0], SuccessNext: afStage1Menu, Next: afRoute1 };
  sd.Nodes[afRoute1] = { EditorPosition: [0, 0], Condition: ['Equal', ['GetQuestValue', 'TheBand', QUEST_QV.affair], 1], SuccessNext: afStage2Menu, Next: afRoute2 };
  sd.Nodes[afRoute2] = { EditorPosition: [0, 0], Condition: ['Equal', ['GetQuestValue', 'TheBand', QUEST_QV.affair], 2], SuccessNext: afStage3Menu, Next: afStage4Menu };

  const afBubOpener = makeBubble({
    key: 'E_Fam_Af_OpenerBub',
    txt: 'Psst... make sure nobody is watching...',
    speaker: cLover, other: cCheater, style: 'ThoughtLeft', next: afRoute0
  });

  // =========================================================================
  const hubOpts = [
    {label:'Campfire / Choose any two travelers',nextNode:life.picker},
    {label:'Family tree and starting traits',nextNode:famTreeHubId}
  ];
  const {cheater,lover,betrayed}=affairCast;
  const relationship=(a,b)=>allPairs.find(p=>p.canonKey===canonicalPairKey(a,b));
  const spouse=relationship(cheater,betrayed);
  if(config.cheatingEnabled!==false && new Set([cheater,lover,betrayed]).size===3 &&
     !['siblings','parent_child'].includes(relationship(cheater,lover).type) &&
     !['siblings','parent_child'].includes(spouse.type)){
    for(const outcome of [af3Confess,af4Beg,af4Flaunt,af4BrawlStats]){
      const n=sd.Nodes[outcome];
      n.Next=life.fallout(spouse,outcome===af4Flaunt||outcome===af4BrawlStats,n.Next);
    }
    const status=['Div',['GetQuestValue','TheBand',spouse.qv],unit];
    hubOpts.push({label:'Secret affair / Temptation',nextNode:afBubOpener,
      condition:[['Greater',['CountGroup','$FamOGParty'],Math.max(cheater,lover,betrayed)],...([cCheater,cBetrayed,cLover].map(a=>['IsCharacterAlive',a])),
        ['GreaterOrEqual',status,2],['Less',status,6]].reduce((a,b)=>['And',a,b])});
  }
  hubOpts.push({label:'Hit the trail',nextNode:dailyBanterEntry});

  const masterHubMenu = makeMenu({
    charA: '$FamLive0', charB: '$FamLive1',
    promptKey: 'E_Fam_MasterHub',
    promptTxt: '🏕️ MORNING CAMP & RELATIONSHIPS HUB: Dawn breaks over the wagon. Open your Family Tree & Character Stats, start an interaction, or hit the trail:',
    options: hubOpts
  });

  // Resolve forward pointers in Family Tree & Character Dossier menus
  for (const dId of charDossierMenus) {
    sd.Nodes[dId].MenuOptions[1].NextNode = life.picker;
  }
  sd.Nodes[famTreeHubId].MenuOptions[sd.Nodes[famTreeHubId].MenuOptions.length - 1].NextNode = masterHubMenu;

  // Ensure party always owns 1 infinite-use Guidebook so they can ALSO open Character Stats & Family Tree ANYTIME from Inventory!
  const stopWagonForHub = nextId('SetVisualState');
  sd.Nodes[stopWagonForHub] = { EditorPosition: [0, 0], Type: 'Stopped', Next: masterHubMenu };

  const grantBook = nextId('SetInventory');
  sd.Nodes[grantBook] = { EditorPosition: [0, 0], Items: [['ItemGuidebook', 1]], Next: stopWagonForHub };
  const checkBook = nextId('IfElse');
  sd.Nodes[checkBook] = {
    EditorPosition: [0, 0],
    Condition: ['Equal', ['CountItem', 'ItemGuidebook'], 0],
    SuccessNext: grantBook,
    Next: stopWagonForHub
  };

  const hubPartyGate = nextId('IfElse');
  if (config.hubMode === 'director') {
    const dirRoll = nextId('SetLocal'), dirChk = nextId('IfElse');
    sd.Nodes[hubPartyGate] = {
      EditorPosition: [0, 0],
      Condition: ['Greater', ['CountGroup', ['GroupAlive']], 1],
      SuccessNext: dirRoll, Next: dailyBanterEntry
    };
    sd.Nodes[dirRoll] = { EditorPosition: [0, 0], VariableName: 'FamRoll', Value: ['RandomInt', 1, 100], Next: dirChk };
    sd.Nodes[dirChk] = {
      EditorPosition: [0, 0],
      Condition: ['LessOrEqual', '$FamRoll', chance],
      SuccessNext: checkBook, Next: dailyBanterEntry
    };
  } else {
    sd.Nodes[hubPartyGate] = {
      EditorPosition: [0, 0],
      Condition: ['Greater', ['CountGroup', ['GroupAlive']], 1],
      SuccessNext: checkBook, Next: dailyBanterEntry
    };
  }

  // Chain daily passive perks/cons & walking speech bubbles off dailyBanterEntry
  let prevBanter = dailyBanterEntry;
  for (const pair of config.walkingBanterEnabled===false?[]:activePairs) {
    const cA = `$FamSlot${pair.a}`, cB = `$FamSlot${pair.b}`;
    const both = ['GroupAdd', cA, cB];
    const maxI = Math.max(pair.a, pair.b);
    const pTag = `${pair.type}_${pair.a}_${pair.b}`;

    const chk = nextId('IfElse'), rl = nextId('SetLocal'), chkR = nextId('IfElse'), split = nextId('IfElse'), endP = nextId('DevRerouteNode');
    sd.Nodes[endP] = { EditorPosition: [0, 0] };
    sd.Nodes[prevBanter].Next = chk;
    prevBanter = endP;

    let gTxt = 'Glad you are walking beside me today, {CharacterName1}!', bTxt = 'Long road ahead of us, {CharacterName1}...';
    let gStat = 'Morale', gVal = 1 * bMult, bStat = 'Morale', bVal = -1 * cMult;
    if (pair.type === 'spouses') { gTxt = 'Stay close, {CharacterName1}—our Oregon home awaits!'; bTxt = 'You snored like a bison all night, {CharacterName1}!'; }
    else if (pair.type === 'affair_lovers') { gTxt = '*catches {CharacterName1}\'s eye with a secret smile*'; bTxt = 'Careful, {CharacterName1}—my spouse almost saw us!'; }
    else if (pair.type === 'parent_child') { gTxt = 'Stay by the wagon ruts, {CharacterName1}!'; bTxt = 'Are we in Oregon YET, {CharacterName}?!'; gStat = 'Health'; bStat = 'Stamina'; }
    else if (pair.type === 'siblings') { gTxt = 'Bet I beat you to that ridge, {CharacterName1}!'; bTxt = 'Quit kicking dust on my boots, {CharacterName1}!'; bStat = 'Hygiene'; }
    else if (pair.type === 'best_friends') { gTxt = 'Two beans and a left boot. You remember!'; }
    else if (pair.type === 'rivals') { gTxt = 'If {CharacterName1} has not quit, neither will I!'; bTxt = 'Stay out of my way today, {CharacterName1}!'; gStat = 'Stamina'; }

    const gNode = makeStat(both, gStat, gVal, config.speechBubbles ? makeBubble({ key: `E_Fam_D_G_${pTag}`, txt: gTxt, speaker: cA, other: cB, style: 'NormalLeft', next: endP }) : endP);
    const bNode = makeStat(both, bStat, bVal, config.speechBubbles ? makeBubble({ key: `E_Fam_D_B_${pTag}`, txt: bTxt, speaker: cA, other: cB, style: pair.type === 'rivals' ? 'AngryLeft' : 'ThoughtLeft', next: endP }) : endP);

    sd.Nodes[chk] = { EditorPosition: [0, 0], Condition: ['And', ['Greater', ['CountGroup', '$FamOGParty'], maxI], ['And', ['IsCharacterAlive', cA], ['IsCharacterAlive', cB]]], SuccessNext: rl, Next: endP };
    sd.Nodes[rl] = { EditorPosition: [0, 0], VariableName: 'FamSubRoll', Value: ['RandomInt', 1, 100], Next: chkR };
    sd.Nodes[chkR] = { EditorPosition: [0, 0], Condition: ['LessOrEqual', '$FamSubRoll', chance], SuccessNext: split, Next: endP };
    const tier=['Div',['GetQuestValue','TheBand',pair.qv],unit];
    const evolved=nextId('IfElse');
    sd.Nodes[chk].SuccessNext=evolved;
    sd.Nodes[evolved]={EditorPosition:[0,0],Condition:['Or',['Equal',tier,7],['Equal',tier,8]],SuccessNext:config.speechBubbles?makeBubble({key:'E_Life_Allies',txt:'You take the heavy end today. I took it yesterday!',speaker:cA,other:cB,next:endP}):endP,Next:rl};
    sd.Nodes[split] = { EditorPosition: [0, 0], Condition: ['LessOrEqual', '$FamSubRoll', Math.floor(chance * 0.35)], SuccessNext: bNode, Next: gNode };
  }

  life.finish(talkRootMenu,hubPartyGate);
  sd.Nodes['IfElse#4'].SuccessNext = life.dawn;
  const outStartDay = path.join(stagingDir, 'TheOregonTrail/Content/Events/Trigger/E_StartDay.json');
  fs.mkdirSync(path.dirname(outStartDay), { recursive: true });
  fs.writeFileSync(outStartDay, JSON.stringify(sd, null, 2));

  // =========================================================================
  // 2. TravelDialog/E_ExampleDialog.json — LIVE WALKING TRAIL CONVERSATIONS
  //    Fires every 2–5 minutes RIGHT WHILE WALKING on the sidescrolling trail!
  // =========================================================================
  if (config.walkingBanterEnabled !== false) {
    const td = {
      ProductionStatus: 'InProgress',
      DefaultStringTablePrefix: '',
      EditorPosition: [0, 0],
      Title: '',
      VisualScriptName: '',
      Tags: UNIVERSAL_EVENT_TAGS,
      Locals: {
        First: ['SelectCharacterIndexFromGroup', 0, ['GroupAlive']],
        Second: ['SelectCharacterIndexFromGroup', 1, ['GroupAlive']],
        Roll: ['RandomInt', 1, 3]
      },
      StartNode: 'IfElse#1',
      Nodes: {
        'IfElse#1': {
          EditorPosition: [0, 0],
          Condition: ['Greater', ['CountGroup', ['GroupAlive']], 1],
          SuccessNext: 'IfElse#2'
        },
        'IfElse#2': {
          EditorPosition: [200, 0],
          Condition: ['Equal', '$Roll', 1],
          SuccessNext: 'DisplaySpeechBubble#10',
          Next: 'IfElse#3'
        },
        'IfElse#3': {
          EditorPosition: [200, 150],
          Condition: ['Equal', '$Roll', 2],
          SuccessNext: 'DisplaySpeechBubble#20',
          Next: 'DisplaySpeechBubble#30'
        },
        'DisplaySpeechBubble#10': {
          EditorPosition: [450, 0],
          Text: [addStr('E_Fam_Walk_1A', 'Hey {CharacterName1}—what is the first thing you will do when we reach Oregon?'), ['CharacterVisual', '$First'], ['Character', '$First'], ['Character1', '$Second']],
          Type: 'Character', Style: 'NormalLeft', Next: 'DisplaySpeechBubble#11'
        },
        'DisplaySpeechBubble#11': {
          EditorPosition: [750, 0],
          Text: [addStr('E_Fam_Walk_1B', 'Sleep in a real bed that does not have wagon wheels under it, {CharacterName}!'), ['CharacterVisual', '$Second'], ['Character', '$Second'], ['Character1', '$First']],
          Type: 'Character', Style: 'NormalLeft'
        },
        'DisplaySpeechBubble#20': {
          EditorPosition: [450, 150],
          Text: [addStr('E_Fam_Walk_2A', 'I saw you whispering behind the supply tarp last night, {CharacterName1}...'), ['CharacterVisual', '$First'], ['Character', '$First'], ['Character1', '$Second']],
          Type: 'Character', Style: 'ThoughtLeft', Next: 'DisplaySpeechBubble#21'
        },
        'DisplaySpeechBubble#21': {
          EditorPosition: [750, 150],
          Text: [addStr('E_Fam_Walk_2B', 'Mind your own business and watch the trail ruts, {CharacterName}!'), ['CharacterVisual', '$Second'], ['Character', '$Second'], ['Character1', '$First']],
          Type: 'Character', Style: 'AngryLeft'
        },
        'DisplaySpeechBubble#30': {
          EditorPosition: [450, 300],
          Text: [addStr('E_Fam_Walk_3A', 'No matter how rough this road gets, I am glad it is with you, {CharacterName1}.'), ['CharacterVisual', '$First'], ['Character', '$First'], ['Character1', '$Second']],
          Type: 'Character', Style: 'NormalLeft', Next: 'DisplaySpeechBubble#31'
        },
        'DisplaySpeechBubble#31': {
          EditorPosition: [750, 300],
          Text: [addStr('E_Fam_Walk_3B', 'Same here, {CharacterName}. Every single mile.'), ['CharacterVisual', '$Second'], ['Character', '$Second'], ['Character1', '$First']],
          Type: 'Character', Style: 'NormalLeft'
        }
      }
    };
    const outTd = path.join(stagingDir, 'TheOregonTrail/Content/Events/TravelDialog/E_ExampleDialog.json');
    fs.mkdirSync(path.dirname(outTd), { recursive: true });
    fs.writeFileSync(outTd, JSON.stringify(td, null, 2));
    generatedBlocks++;
  }

  // =========================================================================
  // 2B. Item/E_Item_Guidebook_Wayfinding.json — ON-DEMAND ANYTIME IN-GAME MENU!
  //     Open Inventory -> Click Guidebook -> Click ANY Character to view their
  //     New Stats, Relationships, and the Full Party Family Tree Page anytime!
  // =========================================================================
  {
    const gb = {
      ProductionStatus: 'InProgress',
      DefaultStringTablePrefix: '',
      EditorPosition: [0, 0],
      Title: '',
      VisualScriptName: '',
      TriggerCondition: ['IsCharacterAlive', ['GroupTargeted']],
      Tags: UNIVERSAL_EVENT_TAGS,
      Locals: {
        target: ['GroupTargeted'],
        amt: 1,
        FamOGParty: ['GroupAdd', ['GroupAdd', ['GroupAlive'], ['GroupDead']], ['GroupAbandoned']],
        FamSlot0: ['SelectCharacterIndexFromGroup', 0, '$FamOGParty'],
        FamSlot1: ['SelectCharacterIndexFromGroup', 1, '$FamOGParty'],
        FamSlot2: ['SelectCharacterIndexFromGroup', 2, '$FamOGParty'],
        FamSlot3: ['SelectCharacterIndexFromGroup', 3, '$FamOGParty']
      },
      StartNode: 'IfElse#100',
      Nodes: {
        // Refund Guidebook if consumed so it stays infinite-use!
        'IfElse#100': {
          EditorPosition: [0, 0],
          Condition: ['Equal', ['CountItem', 'ItemGuidebook'], 0],
          SuccessNext: 'SetInventory#101',
          Next: 'IfElse#110'
        },
        'SetInventory#101': {
          EditorPosition: [0, 0],
          Items: [['ItemGuidebook', 1]],
          Next: 'IfElse#110'
        },
        // Route to the clicked character's exact Slot 0..3 Stats & Relationships Dossier!
        'IfElse#110': {
          EditorPosition: [0, 0],
          Condition: ['Equal', ['CountGroup', ['GroupSubtract', '$target', '$FamSlot0']], 0],
          SuccessNext: 'MenuSelect#200',
          Next: 'IfElse#111'
        },
        'IfElse#111': {
          EditorPosition: [0, 0],
          Condition: ['And', ['Greater', ['CountGroup', '$FamOGParty'], 1], ['Equal', ['CountGroup', ['GroupSubtract', '$target', '$FamSlot1']], 0]],
          SuccessNext: 'MenuSelect#201',
          Next: 'IfElse#112'
        },
        'IfElse#112': {
          EditorPosition: [0, 0],
          Condition: ['And', ['Greater', ['CountGroup', '$FamOGParty'], 2], ['Equal', ['CountGroup', ['GroupSubtract', '$target', '$FamSlot2']], 0]],
          SuccessNext: 'MenuSelect#202',
          Next: 'MenuSelect#203'
        },
        // Full Family Tree Page
        'DisplayPage#300': {
          EditorPosition: [0, 0],
          Text: [kTreePrompt, ['CharacterVisual', '$target'], ['Character', '$target']]
        },
        // Original Guidebook +1 Wayfinding action!
        'SetStat#1': {
          EditorPosition: [0, 0],
          Character: '$target',
          Stat: 'Wayfinding',
          Value: '$amt',
          Type: 'Add',
          Next: 'RevealStat#2'
        },
        'RevealStat#2': {
          EditorPosition: [0, 0],
          Character: '$target',
          Stat: 'Wayfinding'
        }
      }
    };

    const kViewTree = addStr('E_Fam_GB_ViewTree', '🌳 View Full Party Family Tree & Relationship Ledger');
    const kStudy = addStr('E_Fam_GB_Study', '📖 Study Trail Guidebook (+1 Wayfinding)');
    const kClose = addStr('E_Fam_GB_Close', 'Close Character Stats');

    for (let sIdx = 0; sIdx < 4; sIdx++) {
      const dKey = `E_Fam_Dossier_Slot${sIdx}`;
      gb.Nodes[`MenuSelect#${200 + sIdx}`] = {
        EditorPosition: [0, 0],
        Text: [dKey, ['CharacterVisual', '$target'], ['Character', '$target']],
        MenuOptions: [
          { EditorPosition: [0, 0], NextNode: 'DisplayPage#300', Text: kViewTree },
          { EditorPosition: [0, 0], NextNode: 'SetStat#1', Text: kStudy },
          { EditorPosition: [0, 0], NextNode: 'DevRerouteNode#999', Text: kClose }
        ]
      };
    }
    gb.Nodes['DevRerouteNode#999'] = { EditorPosition: [0, 0] };

    const outGb = path.join(stagingDir, 'TheOregonTrail/Content/Events/Item/E_Item_Guidebook_Wayfinding.json');
    fs.mkdirSync(path.dirname(outGb), { recursive: true });
    fs.writeFileSync(outGb, JSON.stringify(gb, null, 2));
    generatedBlocks++;
  }

  // =========================================================================
  // 3. ALL 7 SIDE-ACTIVITY HOOKS (Including REAL E_Breakdown_00_NewDaily.json!)
  // =========================================================================
  let hookedWaypoints = 0;
  function hookEventPreMenu({ enabled, relFile, tag, promptTxt, opt1, res1, stat1, item1, itemAmt1, opt2, res2, stat2 }) {
    if (!enabled) return;
    const srcPath = path.join(cacheDir, relFile);
    if (!fs.existsSync(srcPath)) return;
    const wp = JSON.parse(fs.readFileSync(srcPath, 'utf8'));
    const origStart = wp.StartNode;
    if (!origStart || !wp.Nodes[origStart]) return;

    wp.Locals.FamWpA = ['SelectCharacterIndexFromGroup', 0, ['GroupAlive']];
    wp.Locals.FamWpB = ['SelectCharacterIndexFromGroup', 1, ['GroupAlive']];

    const kP = addStr(`E_Fam_WP_${tag}_P`, promptTxt);
    const kO1 = addStr(`E_Fam_WP_${tag}_O1`, opt1);
    const kR1 = addStr(`E_Fam_WP_${tag}_R1`, res1);
    const kO2 = addStr(`E_Fam_WP_${tag}_O2`, opt2);
    const kR2 = addStr(`E_Fam_WP_${tag}_R2`, res2);
    const kSkip = addStr(`E_Fam_WP_${tag}_Skip`, 'Skip the pair activity');

    wp.Nodes['IfElse#9900'] = {
      EditorPosition: [-20000, 0],
      Condition: ['Greater', ['CountGroup', ['GroupAlive']], 1],
      SuccessNext: 'MenuSelect#9901',
      Next: origStart
    };
    wp.Nodes['MenuSelect#9901'] = {
      EditorPosition: [-19700, 0],
      Text: [kP, ['CharacterVisual', '$FamWpA'], ['Character', '$FamWpA'], ['Character1', '$FamWpB']],
      MenuOptions: [
        { EditorPosition: [-19400, -150], NextNode: 'SetStat#9902', Text: [kO1, ['Character', '$FamWpA'], ['Character1', '$FamWpB']] },
        { EditorPosition: [-19400, 0], NextNode: 'SetStat#9905', Text: [kO2, ['Character', '$FamWpA'], ['Character1', '$FamWpB']] },
        { EditorPosition: [-19400, 150], NextNode: origStart, Text: kSkip }
      ]
    };
    wp.Nodes['SetStat#9902'] = {
      EditorPosition: [-19100, -150],
      Character: ['GroupAdd', '$FamWpA', '$FamWpB'],
      Stat: stat1.stat, Value: stat1.val, Type: 'Add',
      Next: item1 ? 'SetInventory#9903' : 'DisplayPage#9904'
    };
    if (item1) {
      wp.Nodes['SetInventory#9903'] = { EditorPosition: [-18900, -150], Items: [[item1, itemAmt1]], Next: 'DisplayPage#9904' };
    }
    wp.Nodes['DisplayPage#9904'] = {
      EditorPosition: [-18700, -150],
      Text: [kR1, ['CharacterVisual', '$FamWpB'], ['Character', '$FamWpA'], ['Character1', '$FamWpB']],
      Next: origStart
    };
    wp.Nodes['SetStat#9905'] = {
      EditorPosition: [-19100, 0],
      Character: ['GroupAdd', '$FamWpA', '$FamWpB'],
      Stat: stat2.stat, Value: stat2.val, Type: 'Add',
      Next: 'DisplayPage#9906'
    };
    wp.Nodes['DisplayPage#9906'] = {
      EditorPosition: [-18700, 0],
      Text: [kR2, ['CharacterVisual', '$FamWpB'], ['Character', '$FamWpA'], ['Character1', '$FamWpB']],
      Next: origStart
    };

    // Preserve native activity logic and let the player assign the duo.
    wp.Locals.FamRoster=['GroupAdd',['GroupAdd',['GroupAlive'],['GroupDead']],['GroupAbandoned']];
    wp.Locals.FamTeam=0;
    let serial=10000;
    const put=(kind,data)=>{
      const name=kind+'#'+serial++;
      if(wp.Nodes[name])throw Error('Activity node collision '+name);
      wp.Nodes[name]={EditorPosition:[0,0],...data};
      return name;
    };
    const choose=put('MenuSelect',{Text:addStr('E_Life_Duo','Choose two companions'),MenuOptions:[]});
    const wpOptions=wp.Nodes['MenuSelect#9901'].MenuOptions;
    wpOptions.splice(2,0,{EditorPosition:[0,0],Text:addStr('E_Life_Switch','Choose another pair'),NextNode:choose});
    for(let j=0;j<4;j++)wp.Locals['FamMate'+j]=['SelectCharacterIndexFromGroup',j,'$FamRoster'];
    for(const [i,p] of allPairs.entries()){
      const x='$FamMate'+p.a,y='$FamMate'+p.b;
      const status=['Div',['GetQuestValue','ZZStudioFamily',slots[i]],unit];
      const team=put('SetLocal',{VariableName:'FamTeam',Value:status,Next:'MenuSelect#9901'});
      const second=put('SetLocal',{VariableName:'FamWpB',Value:y,Next:team});
      const first=put('SetLocal',{VariableName:'FamWpA',Value:x,Next:second});
      wp.Nodes[choose].MenuOptions.push({EditorPosition:[0,0],Text:[addStr('E_Life_DuoNames','{CharacterName} and {CharacterName1}'),['Character',x],['Character1',y]],NextNode:first,
       Condition:['And',['Greater',['CountGroup','$FamRoster'],Math.max(p.a,p.b)],['And',['IsCharacterAlive',x],['IsCharacterAlive',y]]]});
    }
    wp.Nodes[choose].MenuOptions.push({EditorPosition:[0,0],Text:kSkip,NextNode:origStart});
    const reward=put('SetStat',{Character:['GroupAdd','$FamWpA','$FamWpB'],Stat:tag==='BrokenReal'?'Morale':'Stamina',Type:'Add',Value:tag==='BrokenReal'?2:1,Next:'SetStat#9902'});
    wpOptions[0].NextNode=put('IfElse',{Condition:['Or',['Equal','$FamTeam',7],['Equal','$FamTeam',8]],SuccessNext:reward,Next:'SetStat#9902'});
    wp.Nodes['IfElse#9900'].SuccessNext=put('IfElse',{Condition:['Not',['IsScenarioType','S01_Winter']],SuccessNext:choose,Next:origStart});
    wp.StartNode = 'IfElse#9900';
    const outWp = path.join(stagingDir, relFile);
    fs.mkdirSync(path.dirname(outWp), { recursive: true });
    fs.writeFileSync(outWp, JSON.stringify(wp, null, 2));
    hookedWaypoints++;
  }

  hookEventPreMenu({
    enabled: config.sideActivities?.brokenDown,
    relFile: 'TheOregonTrail/Content/Events/E_Breakdown_00_NewDaily.json',
    tag: 'BrokenReal',
    promptTxt: '🔧 BROKEN-DOWN CAMP DUO: Stranded beside the crippled wagon, {CharacterName} and {CharacterName1} decide how to handle the stressful breakdown together:',
    opt1: 'Brace the axle (+2 Morale)',
    res1: 'Working shoulder-to-shoulder in the mud, {CharacterName} and {CharacterName1} keep panic at bay before tackling the repairs!',
    stat1: { stat: 'Morale', val: 2 * bMult }, item1: null, itemAmt1: 0,
    opt2: 'Truth or dare (+1 Stamina)',
    res2: 'Embarrassing confessions around the fire give everyone a burst of second-wind energy!',
    stat2: { stat: 'Stamina', val: 1 * bMult }
  });

  hookEventPreMenu({
    enabled: config.sideActivities?.hunting,
    relFile: 'TheOregonTrail/Content/Events/Waypoint/E_Way_Hunting.json',
    tag: 'Hunt',
    promptTxt: '🎯 CO-OP HUNTING SIDE ACTIVITY: Before the main hunt begins, {CharacterName} and {CharacterName1} size up the hunting grounds together!',
    opt1: 'Scout together (+3 Meat)',
    res1: 'Moving in sync through the tall grass, {CharacterName} and {CharacterName1} bag bonus game before the main hunt even starts!',
    stat1: { stat: 'Morale', val: 1 * bMult }, item1: 'Meat', itemAmt1: 3 * bMult,
    opt2: 'Hunting wager (+2 Stamina)',
    res2: 'Both travelers lock eyes with competitive fire—determined to out-shoot each other today!',
    stat2: { stat: 'Stamina', val: 2 * bMult }
  });

  hookEventPreMenu({
    enabled: config.sideActivities?.fishing,
    relFile: 'TheOregonTrail/Content/Events/Waypoint/E_Way_Fishing.json',
    tag: 'Fish',
    promptTxt: '🎣 RIVERSIDE FISHING DUO: At the water\'s edge, {CharacterName} and {CharacterName1} wade into the shallows together!',
    opt1: 'Fish together (+2 Fish)',
    res1: 'Skipping stones and laughing softly by the reeds, {CharacterName} and {CharacterName1} net trout and feel closer than ever.',
    stat1: { stat: 'Morale', val: 2 * bMult }, item1: 'ItemFish', itemAmt1: 2 * bMult,
    opt2: 'Splash fight (+1 Hygiene)',
    res2: 'What starts as fishing turns into soaking each other head-to-toe—washing off weeks of trail dust!',
    stat2: { stat: 'Hygiene', val: 1 * bMult }
  });

  hookEventPreMenu({
    enabled: config.sideActivities?.camping,
    relFile: 'TheOregonTrail/Content/Events/Waypoint/E_Way_Camp_Rest.json',
    tag: 'Camp',
    promptTxt: '🏕️ CAMPSITE EVENING TOGETHER: As the wagon pulls into camp, {CharacterName} and {CharacterName1} have free evening time!',
    opt1: 'Stargaze (+2 Morale)',
    res1: 'Sharing stories, secrets, and quiet warmth beside the crackling fire restores both travelers\' spirits!',
    stat1: { stat: 'Morale', val: 2 * bMult }, item1: null, itemAmt1: 0,
    opt2: 'Prank night (+2 Stamina)',
    res2: 'Tall tales and terrible frontier impressions leave the camp energized!',
    stat2: { stat: 'Stamina', val: 2 * bMult }
  });

  hookEventPreMenu({
    enabled: config.sideActivities?.gathering,
    relFile: 'TheOregonTrail/Content/Events/Waypoint/E_Way_Gather.json',
    tag: 'Gather',
    promptTxt: '🌿 FORAGING & WILDFLOWER DUO: {CharacterName} and {CharacterName1} head into the meadow together!',
    opt1: 'Gather herbs (+1 remedy)',
    res1: '{CharacterName} tucks a wildflower behind {CharacterName1}\'s ear while filling a pouch with frontier herbs!',
    stat1: { stat: 'Morale', val: 2 * bMult }, item1: 'ItemMedHerbal', itemAmt1: 1,
    opt2: 'Berry race (+2 Stamina)',
    res2: 'Purple-stained fingers and breathless laughter fuel a burst of energy!',
    stat2: { stat: 'Stamina', val: 2 * bMult }
  });

  hookEventPreMenu({
    enabled: config.sideActivities?.goldPanning,
    relFile: 'TheOregonTrail/Content/Events/Waypoint/E_Way_CT_Gold.json',
    tag: 'Gold',
    promptTxt: '🪙 GOLD FEVER PARTNER WAGER: Crouched by the glittering creek, {CharacterName} and {CharacterName1} team up with gold pans!',
    opt1: 'Pool the gold (+$5)',
    res1: 'Working one sluice together, {CharacterName} and {CharacterName1} spot extra gold flakes glinting in the pan!',
    stat1: { stat: 'Morale', val: 1 * bMult }, item1: 'Money', itemAmt1: 500 * bMult,
    opt2: 'Compare finds (+1 Stamina)',
    res2: 'After ten minutes of dramatic bickering over pyrite, both dig twice as hard!',
    stat2: { stat: 'Stamina', val: 1 * bMult }
  });

  hookEventPreMenu({
    enabled: config.sideActivities?.trading,
    relFile: 'TheOregonTrail/Content/Events/Waypoint/E_Way_Trade.json',
    tag: 'Trade',
    promptTxt: '💘 TRADING POST CHARM & HAGGLE DUO: {CharacterName} and {CharacterName1} approach the counter with a mischievous plan!',
    opt1: 'Haggle together (+$4)',
    res1: 'Between {CharacterName}\'s shameless charm and {CharacterName1}\'s sharp eye, they pocket extra coin!',
    stat1: { stat: 'Morale', val: 1 * bMult }, item1: 'Money', itemAmt1: 400 * bMult,
    opt2: 'Window shop (+2 Morale)',
    res2: 'Daydreaming over Oregon homestead goods lifts their hearts!',
    stat2: { stat: 'Morale', val: 2 * bMult }
  });

  // =========================================================================
  // 4. E_Character_Death.json — Bereavement, Widow's Vow & Affair Guilt!
  // =========================================================================
  extras.forEach(([tag,flag,promptTxt,opt1,opt2],i)=>hookEventPreMenu({
    enabled:config.sideActivities?.[flag]!==false,relFile:familyLocations[i],tag,promptTxt,opt1,opt2,
    res1:opt1+'. The two return smiling. (+2 Morale)',stat1:{stat:'Morale',val:2*bMult},
    res2:opt2+'. They feel ready for the next leg. (+1 Stamina)',stat2:{stat:'Stamina',val:bMult}
  }));
  if (config.deathGrief) {
    const origDeath = JSON.parse(
      fs.readFileSync(path.join(cacheDir, 'TheOregonTrail/Content/Events/Trigger/E_Character_Death.json'), 'utf8')
    );
    origDeath.Tags = UNIVERSAL_EVENT_TAGS;
    origDeath.Locals.FamOGParty = ['GroupAdd', ['GroupAdd', ['GroupAlive'], ['GroupDead']], ['GroupAbandoned']];
    origDeath.Locals.FamSlot0 = ['SelectCharacterIndexFromGroup', 0, '$FamOGParty'];
    origDeath.Locals.FamSlot1 = ['SelectCharacterIndexFromGroup', 1, '$FamOGParty'];
    origDeath.Locals.FamSlot2 = ['SelectCharacterIndexFromGroup', 2, '$FamOGParty'];
    origDeath.Locals.FamSlot3 = ['SelectCharacterIndexFromGroup', 3, '$FamOGParty'];

    let dId = 500;
    const dNext = p => `${p}#${dId++}`;
    let firstDeathNode = null;
    let attachDeath = n => { firstDeathNode = n; };

    for (const pair of allPairs) {
      for (const dir of [{ deadIdx: pair.a, survIdx: pair.b, role: 'A_died' }, { deadIdx: pair.b, survIdx: pair.a, role: 'B_died' }]) {
        const deadVar = `$FamSlot${dir.deadIdx}`, survVar = `$FamSlot${dir.survIdx}`;
        const maxIdx = Math.max(dir.deadIdx, dir.survIdx);
        const chk = dNext('IfElse'), st1 = dNext('SetStat'), st2 = dNext('SetStat'), page = dNext('DisplayPage'), end = dNext('DevRerouteNode');
        attachDeath(chk);

        let griefMorale = -3 * cMult, griefStam = -2 * cMult;
        let msg = '{CharacterName} collapses in tears beside {CharacterName1}\'s grave. (-Morale, -Stamina)';
        if (pair.type === 'spouses' || pair.type === 'strained_spouses') msg = '{CharacterName} kneels weeping over their spouse, {CharacterName1}, swearing a solemn vow to reach Oregon in their memory. (-Morale, -Stamina)';
        else if (pair.type === 'affair_lovers') msg = '{CharacterName} hides trembling tears at {CharacterName1}\'s grave—forced to mourn their secret affair partner in agonizing silence. (-Morale, -Stamina)';
        else if (pair.type === 'parent_child') msg = dir.role === 'B_died' ? '{CharacterName} cradles their child {CharacterName1} in unbearable grief. (-Morale, -Stamina)' : '{CharacterName} weeps beside their fallen parent, {CharacterName1}. (-Morale, -Stamina)';
        else if (pair.type === 'siblings') msg = '{CharacterName} stares in heartbreak—their sibling {CharacterName1} is gone forever. (-Morale, -Stamina)';
        else if (pair.type === 'rivals') { griefMorale = -1 * cMult; griefStam = 0; msg = '{CharacterName} stands in heavy silence over their rival {CharacterName1}\'s grave. (-Morale)'; }

        const msgKey = addStr(`E_Fam_Death_${pair.type}_${dir.deadIdx}_${dir.survIdx}`, msg);
        origDeath.Nodes[chk] = {
          EditorPosition: [0, 0],
          Condition: ['And', ['Greater', ['CountGroup', '$FamOGParty'], maxIdx], ['And', ['IsCharacterAlive', survVar], ['Equal', ['CountGroup', ['GroupSubtract', '$DeadCharacter', deadVar]], 0]]],
          SuccessNext: st1, Next: end
        };
        origDeath.Nodes[st1] = { EditorPosition: [0, 0], Character: survVar, Stat: 'Morale', Value: griefMorale, Type: 'Add', Next: griefStam !== 0 ? st2 : page };
        origDeath.Nodes[st2] = { EditorPosition: [0, 0], Character: survVar, Stat: 'Stamina', Value: griefStam, Type: 'Add', Next: page };
        origDeath.Nodes[page] = { EditorPosition: [0, 0], Text: [msgKey, ['CharacterVisual', survVar], ['Character', survVar], ['Character1', deadVar]], Next: end };
        origDeath.Nodes[end] = { EditorPosition: [0, 0] };
        if(!['parent_child','siblings'].includes(pair.type)){
          const q=['GetQuestValue','S01_Winter',slots[keys.indexOf(pair.canonKey)]];
          const stage=['Div',q,unit];
          const choose=dNext('IfElse'), close=dNext('IfElse'), memorial=dNext('SetStat'), memory=dNext('DisplayPage');
          origDeath.Nodes[chk].SuccessNext=choose;
          origDeath.Nodes[choose]={EditorPosition:[0,0],Condition:['Equal',stage,7],SuccessNext:memorial,Next:close};
          origDeath.Nodes[memorial]={EditorPosition:[0,0],Character:survVar,Stat:'Morale',Value:-2*cMult,Type:'Add',Next:memory};
          origDeath.Nodes[memory]={EditorPosition:[0,0],Text:[addStr('E_Life_Eulogy','We were strangers in Missouri. Today I bury family. (-2 Morale)'),['CharacterVisual',survVar]],Next:end};
          origDeath.Nodes[close]={EditorPosition:[0,0],Condition:['Or',['And',['GreaterOrEqual',stage,2],['LessOrEqual',stage,6]],['GreaterOrEqual',stage,11]],SuccessNext:st1,Next:pair.type==='none'?end:st1};
          if(pair.type==='none'||pair.type==='rivals'){
            const vow=dNext('DisplayPage'),sad=dNext('SetStat'),tired=dNext('SetStat');
            origDeath.Nodes[close].SuccessNext=sad;
            origDeath.Nodes[sad]={...origDeath.Nodes[st1],Value:-3*cMult,Next:tired};
            origDeath.Nodes[tired]={...origDeath.Nodes[st2],Value:-2*cMult,Next:vow};
            origDeath.Nodes[vow]={...origDeath.Nodes[page],Text:[addStr('E_Life_Vow','I will carry our promise to Oregon. (-3 Morale, -2 Stamina)'),['CharacterVisual',survVar]]};
          }
        }
        attachDeath = n => { origDeath.Nodes[end].Next = n; };
      }
    }
    if (firstDeathNode && origDeath.Nodes['IfElse#3']) {
      const winter=dNext('IfElse');
      origDeath.Nodes[winter]={EditorPosition:[0,0],Condition:['Not',['IsScenarioType','S01_Winter']],SuccessNext:firstDeathNode};
      firstDeathNode=winter;
      origDeath.Nodes['IfElse#3'].Next = firstDeathNode;
      if(origDeath.Nodes['GuidebookAchievementProgress#2'])origDeath.Nodes['GuidebookAchievementProgress#2'].Next=firstDeathNode;
      if (origDeath.Nodes['GuidebookAchievementProgress#4']) origDeath.Nodes['GuidebookAchievementProgress#4'].Next = firstDeathNode;
    }
    const outDeath = path.join(stagingDir, 'TheOregonTrail/Content/Events/Trigger/E_Character_Death.json');
    fs.mkdirSync(path.dirname(outDeath), { recursive: true });
    fs.writeFileSync(outDeath, JSON.stringify(origDeath, null, 2));
  }

  // =========================================================================
  // 5. Write ST_Events.csv
  // =========================================================================
  const origCsv = fs.readFileSync(
    path.join(cacheDir, 'TheOregonTrail/Content/StringTables/Events/ST_Events.csv'),
    'utf8'
  );
  addStr('E_Life_More','More choices');
  addStr('E_Life_MoreCamp','Campfire, journal and exit');
  addStr('E_Life_First','First page');
  const extraRows = [];
  let order = 95000;
  for (const [k, v] of strings.entries()) {
    extraRows.push(`${csvEscape(k)},${csvEscape(v)},,,,,,${order++},BASE,`);
  }
  const sep = origCsv.endsWith('\n') ? '' : '\r\n';
  const outCsv = path.join(stagingDir, 'TheOregonTrail/Content/StringTables/Events/ST_Events.csv');
  fs.mkdirSync(path.dirname(outCsv), { recursive: true });
  fs.writeFileSync(outCsv, origCsv + sep + extraRows.join('\r\n') + '\r\n');

  return {
    activeCount: activePairs.length,
    generatedEvents: generatedBlocks,
    generatedStrings: strings.size,
    hookedWaypoints,
    stringsMap: Object.fromEntries(strings)
  };
}

// ===========================================================================
// VISUAL STORY & INTERACTION NODE GRAPH BUILDER (For Mod Studio Canvas!)
// ===========================================================================
export function buildStoryNodeGraphs(config) {
  const cs = config?.customStrings || {};
  const txt = (k, def) => (typeof cs[k] === 'string' && cs[k].trim()) ? cs[k] : def;
  const nm = i => config?.slotLabels?.[i] || `Traveler ${i + 1}`;
  const activePairs = normalizePairs(config?.pairs || {}, false);
  const affair = resolveAffairCast(config || DEFAULT_REL_CONFIG, activePairs);

  return {
    partyWeb: {
      id: 'party_web',
      title: '🗺️ Live Party Relationship Web',
      nodes: [0, 1, 2, 3].map(i => {
        const coords = [
          { x: 140, y: 80 },
          { x: 580, y: 80 },
          { x: 580, y: 360 },
          { x: 140, y: 360 }
        ][i];
        const p = config?.personalities?.[i] || {};
        return {
          id: `slot_${i}`,
          type: 'character',
          x: coords.x,
          y: coords.y,
          title: `Slot ${i + 1}: ${nm(i)}`,
          badge: `💘${p.flirtiness ?? 5} 🛡️${p.loyalty ?? 7} 🔥${p.temper ?? 4} 🏡${p.nurturing ?? 6} 🃏${p.mischief ?? 5}`,
          body: `Pick #${i + 1} on selection screen. Flirtiness ${p.flirtiness ?? 5}/10 • Loyalty ${p.loyalty ?? 7}/10 • Temper ${p.temper ?? 4}/10.`
        };
      }),
      edges: Object.entries(config?.pairs || {})
        .filter(([, v]) => v && v !== 'none' && RELATIONSHIP_TYPES[v])
        .map(([k, v]) => {
          const [a, b] = k.split('_').map(Number);
          const rt = RELATIONSHIP_TYPES[v];
          return {
            from: `slot_${a}`,
            to: `slot_${b}`,
            label: `${rt.icon} ${rt.label}`,
            color: v === 'affair_lovers' || v === 'rivals' ? '#ef5350' : v === 'spouses' || v === 'sweethearts' ? '#f48fb1' : '#8be0ab'
          };
        })
    },
    arcs: [
      {
        id: 'hub_talk',
        title: '💬 Getting to Know Each Other (Multi-Turn Chat)',
        desc: 'How two strangers or companions talk back-and-forth across multiple screens to build trust, test romantic chemistry, or spark rivalry.',
        nodes: [
          { id: 'hub', type: 'trigger', x: 40, y: 190, title: '🏕️ Morning Camp Hub', badge: 'Every Dawn (All Routes)', stringKey: 'E_Fam_MasterHub', text: txt('E_Fam_MasterHub', 'Dawn breaks over the wagon. Choose an interaction for your party today—or hit the trail right away:') },
          { id: 'root', type: 'choice', x: 330, y: 190, title: '💬 Approach Companion', badge: 'Turn 1 Choice', stringKey: 'E_Fam_Talk_Root', text: txt('E_Fam_Talk_Root', '{CharacterName} walks up beside {CharacterName1} as camp stirs awake. How do you approach them?') },
          { id: 'past_bub', type: 'scene', x: 620, y: 70, title: 'Speech Bubble Opener', badge: 'Walking Bubble', stringKey: 'E_Fam_Talk_Past_Bub', text: txt('E_Fam_Talk_Past_Bub', 'Tell me the truth, {CharacterName1}—what did you leave behind back in Missouri?') },
          { id: 'past_t2', type: 'choice', x: 900, y: 70, title: 'Missouri Backstory Reply', badge: 'Turn 2 Follow-Up', stringKey: 'E_Fam_Talk_Past_T2', text: txt('E_Fam_Talk_Past_T2', '{CharacterName1} admits they left everything behind chasing one last chance—and asks why {CharacterName} really came west.') },
          { id: 'past_o1', type: 'upgrade', x: 1210, y: 0, title: 'Deep Vulnerability', badge: '+2 Morale, +15 Bond', stringKey: 'E_Fam_Talk_Past_Out1', text: txt('E_Fam_Talk_Past_Out1', '{CharacterName} confesses their own fears. A genuine bond of trust forms between them!') },
          { id: 'past_o3', type: 'upgrade', x: 1210, y: 130, title: '💘 Ignite Romantic Spark!', badge: '+2 Morale, +18 Bond → Crush', stringKey: 'E_Fam_Talk_Past_Out3', text: txt('E_Fam_Talk_Past_Out3', '"Maybe what we\'re both looking for is right here on this wagon." {CharacterName1} blushes crimson!') },
          { id: 'help_t2', type: 'choice', x: 620, y: 320, title: 'Trail Check-In / Push Buttons', badge: 'Turn 2 Follow-Up', stringKey: 'E_Fam_Talk_Help_T2', text: txt('E_Fam_Talk_Help_T2', '{CharacterName1} admits the endless miles are wearing on their nerves.') },
          { id: 'help_o1', type: 'upgrade', x: 940, y: 250, title: 'Shoulder Their Pack / Coffee', badge: '+2 Stamina, +15 Bond', stringKey: 'E_Fam_Talk_Help_Out1', text: txt('E_Fam_Talk_Help_Out1', '{CharacterName} shoulders {CharacterName1}\'s heavy pack for five miles!') },
          { id: 'help_o3', type: 'conflict', x: 940, y: 390, title: '⚔️ Spark Rivalry Feud!', badge: '-1 Morale, +2 Spite Stamina', stringKey: 'E_Fam_Talk_Help_Out3', text: txt('E_Fam_Talk_Help_Out3', 'Tempers flare into a fierce rivalry argument—both march twice as hard out of pure spite!') },
          { id: 'tier_up', type: 'upgrade', x: 1510, y: 140, title: '🌟 Tier Upgrade Milestone!', badge: 'Bond >= 30 Persistent', stringKey: 'E_Fam_TierUp_Main', text: txt('E_Fam_TierUp_Main', 'After talking and opening up on the trail, {CharacterName} and {CharacterName1}\'s relationship evolves to a deeper tier!') }
        ],
        edges: [
          { from: 'hub', to: 'root', label: 'Talk & Get to Know' },
          { from: 'root', to: 'past_bub', label: 'Ask Past' },
          { from: 'past_bub', to: 'past_t2', label: 'Opens Up' },
          { from: 'past_t2', to: 'past_o1', label: 'Share Secret' },
          { from: 'past_t2', to: 'past_o3', label: 'Flirt!' },
          { from: 'root', to: 'help_t2', label: 'Check In' },
          { from: 'help_t2', to: 'help_o1', label: 'Help / Coffee' },
          { from: 'help_t2', to: 'help_o3', label: 'Needle Them' },
          { from: 'past_o1', to: 'tier_up', label: 'Bond 30+' },
          { from: 'past_o3', to: 'tier_up', label: 'Bond 30+' },
          { from: 'help_o1', to: 'tier_up', label: 'Bond 30+' }
        ]
      },
      {
        id: 'cheating_affair',
        title: '🔥 Cheating on Spouse & Secret Affair (4 Stages)',
        desc: `Active Affair Cast: ${nm(affair.cheater)} (Cheater) ↔ ${nm(affair.lover)} (Secret Lover) behind ${nm(affair.betrayed)}'s back!`,
        nodes: [
          { id: 's1', type: 'choice', x: 40, y: 170, title: 'Stage 1: Forbidden Sparks', badge: 'Behind the Wagon', stringKey: 'E_Fam_Af1_Prompt', text: txt('E_Fam_Af1_Prompt', 'While {CharacterName}\'s partner is distracted, {CharacterName1} corners {CharacterName} behind the wagon...') },
          { id: 's1_loyal', type: 'upgrade', x: 340, y: 30, title: '🛡️ Stay Faithful to Vows', badge: '+2 Marriage Morale', stringKey: 'E_Fam_Af1_Resist', text: txt('E_Fam_Af1_Resist', '{CharacterName} steps back firmly, honoring their vows.') },
          { id: 's1_kiss', type: 'conflict', x: 340, y: 210, title: '🔥 Stolen Kiss (Affair = 1)', badge: '+2 Thrill Morale', stringKey: 'E_Fam_Af1_Kiss', text: txt('E_Fam_Af1_Kiss', 'Behind the canvas tarp, {CharacterName} and {CharacterName1} share a breathless, stolen kiss!') },
          { id: 's2', type: 'skill', x: 640, y: 210, title: 'Stage 2: Midnight Tryst', badge: 'Wayfinding Stealth Check', stringKey: 'E_Fam_Af2_Prompt', text: txt('E_Fam_Af2_Prompt', '{CharacterName1} taps twice on the wagon board after dark—inviting {CharacterName} to sneak out...') },
          { id: 's2_pass', type: 'conflict', x: 940, y: 120, title: 'Secret Tryst (Affair = 2)', badge: 'Clue Left Behind!', stringKey: 'E_Fam_Af2_Pass', text: txt('E_Fam_Af2_Pass', 'They spend a reckless midnight hour behind the ridge—leaving a dropped wildflower ribbon...') },
          { id: 's2_noise', type: 'choice', x: 940, y: 310, title: '💥 Twig Snaps! Spouse Wakes!', badge: 'Emergency Cover-Up', stringKey: 'E_Fam_Af2_Noise', text: txt('E_Fam_Af2_Noise', 'CRACK! Inside the wagon, their spouse bolts upright: "Who\'s out there?!"') },
          { id: 's3', type: 'skill', x: 1240, y: 200, title: 'Stage 3: Spouse Interrogation', badge: 'Hard Wit Check or Coffee Bribe', stringKey: 'E_Fam_Af3_Prompt', text: txt('E_Fam_Af3_Prompt', '{CharacterName1} holds up the wildflower ribbon: "Why were you sneaking off at night?!"') },
          { id: 's4', type: 'conflict', x: 1540, y: 200, title: 'Stage 4: CAUGHT RED-HANDED!', badge: 'Full Camp Showdown', stringKey: 'E_Fam_Af4_Prompt', text: txt('E_Fam_Af4_Prompt', '{CharacterName1} rounds the wagon and catches {CharacterName} in their secret lover\'s arms!') },
          { id: 's4_beg', type: 'scene', x: 1850, y: 40, title: 'Beg Forgiveness (Cold War)', badge: '-3 Spouse Morale', stringKey: 'E_Fam_Af4_Beg', text: txt('E_Fam_Af4_Beg', '{CharacterName} begs forgiveness on their knees, ending the affair in icy heartbreak.') },
          { id: 's4_flaunt', type: 'conflict', x: 1850, y: 200, title: 'Leave Spouse for Lover!', badge: 'Marriage Shattered!', stringKey: 'E_Fam_Af4_Flaunt', text: txt('E_Fam_Af4_Flaunt', '{CharacterName} takes their lover\'s hand openly in front of the stunned camp!') },
          { id: 's4_brawl', type: 'conflict', x: 1850, y: 360, title: '💥 FightCloud Camp Brawl!', badge: '-2 Health, Camera Shake', stringKey: 'E_Fam_Af4_Brawl', text: txt('E_Fam_Af4_Brawl', 'Fists and prairie dust fly as {CharacterName1} tackles the homewrecker across the fire!') }
        ],
        edges: [
          { from: 's1', to: 's1_loyal', label: 'Resist' },
          { from: 's1', to: 's1_kiss', label: 'Indulge' },
          { from: 's1_kiss', to: 's2', label: 'Next Night' },
          { from: 's2', to: 's2_pass', label: 'Stealth Pass' },
          { from: 's2', to: 's2_noise', label: 'Stealth Fail' },
          { from: 's2_pass', to: 's3', label: 'Ribbon Found' },
          { from: 's2_noise', to: 's3', label: 'Bluff / Briar Dive' },
          { from: 's3', to: 's4', label: 'Truth Unravels' },
          { from: 's4', to: 's4_beg', label: 'Repent' },
          { from: 's4', to: 's4_flaunt', label: 'Break Vows' },
          { from: 's4', to: 's4_brawl', label: 'Brawl!' }
        ]
      },
      {
        id: 'romance_night_wedding',
        title: '💕 Spend the Night & Trailside Wedding',
        desc: 'Interactive night-time sessions (Romantic, Squeaky-Wagon Comedy, Snoring) and Trailside Vows.',
        nodes: [
          { id: 'rm', type: 'choice', x: 60, y: 160, title: '💕 Romance & Night Menu', badge: 'Manual or Auto', stringKey: 'E_Fam_Rom_Menu', text: txt('E_Fam_Rom_Menu', '{CharacterName} and {CharacterName1} steal a private moment together at camp.') },
          { id: 'n1', type: 'upgrade', x: 420, y: 30, title: '🌙 Blissful Starlit Night', badge: '+2 Morale, +1 Health', stringKey: 'E_Fam_Night_Res1', text: txt('E_Fam_Night_Res1', 'Wrapped in one quilt beneath the stars, both wake glowing with warmth!') },
          { id: 'n2', type: 'scene', x: 420, y: 170, title: '😂 Squeaky Wagon Springs', badge: '+2 Morale, -1 Stamina', stringKey: 'E_Fam_Night_Res2', text: txt('E_Fam_Night_Res2', 'Wagon springs squeak loud enough to wake the oxen—nobody makes eye contact at breakfast!') },
          { id: 'n3', type: 'upgrade', x: 420, y: 310, title: '💍 Trailside Wedding & Vows', badge: '+3 Party Morale!', stringKey: 'E_Fam_Wed_Step', text: txt('E_Fam_Wed_Step', 'Cheers ring out across the prairie as {CharacterName} and {CharacterName1} exchange frontier vows!') }
        ],
        edges: [
          { from: 'rm', to: 'n1', label: 'Romantic' },
          { from: 'rm', to: 'n2', label: 'Playful Chaos' },
          { from: 'rm', to: 'n3', label: 'Proposal / Vows' }
        ]
      },
      {
        id: 'coop_modern_side',
        title: '🐻 Co-Op Grizzly Ambush, Modern Comedy & All 7 Side Activities',
        desc: 'Interactive action episodes + co-op hooks on Hunting, Fishing, Camping, Foraging, Gold Panning, Trading, and Breakdowns.',
        nodes: [
          { id: 'act', type: 'choice', x: 50, y: 170, title: '🎯 Trail Episode Selector', badge: 'Action & Comedy', stringKey: 'E_Fam_Act_Menu', text: txt('E_Fam_Act_Menu', 'Pick an interactive trail episode for today:') },
          { id: 'bear_ok', type: 'upgrade', x: 420, y: 20, title: '🐻 Heroic Grizzly Save!', badge: 'Shooting Pass → +6 Meat, +20 Bond', stringKey: 'E_Fam_Bear_Pass', text: txt('E_Fam_Bear_Pass', '{CharacterName} drops the charging grizzly and hauls {CharacterName1} to safety!') },
          { id: 'bear_ko', type: 'conflict', x: 420, y: 130, title: '🐻 Clawed Shielding Partner', badge: 'Shooting Fail → -2 Health', stringKey: 'E_Fam_Bear_Fail', text: txt('E_Fam_Bear_Fail', '{CharacterName} shields {CharacterName1}, taking a painful claw swipe (-2 Health)!') },
          { id: 'mod', type: 'scene', x: 420, y: 245, title: '🥩😂 Labeled Jerky & Thermostat War', badge: 'Modern Comedy +2 Morale', stringKey: 'E_Fam_Mod_Combo', text: txt('E_Fam_Mod_Combo', 'Emergency detective trial over stolen labeled jerky + sketching beans for Missouri followers!') },
          { id: 'wag', type: 'upgrade', x: 420, y: 365, title: '⚔️ Rivalry Foraging Wager', badge: '+4 Meat, +2 Stamina', stringKey: 'E_Fam_Riv_Wager', text: txt('E_Fam_Riv_Wager', 'Refusing to be outdone, both rivals tear across the brush and haul back extra game!') },
          { id: 'wp', type: 'trigger', x: 800, y: 180, title: '🗺️ All 7 Journey Side-Activities', badge: 'Hunt•Fish•Camp•Gather•Gold•Trade•Breakdowns', stringKey: 'E_Fam_WP_Hunt_P', text: txt('E_Fam_WP_Hunt_P', 'Before the main activity begins, {CharacterName} and {CharacterName1} team up or wager together!') }
        ],
        edges: [
          { from: 'act', to: 'bear_ok', label: 'Hunt Pass' },
          { from: 'act', to: 'bear_ko', label: 'Hunt Fail' },
          { from: 'act', to: 'mod', label: 'Modern Humor' },
          { from: 'act', to: 'wag', label: 'Rival Wager' }
        ]
      }
    ]
  };
}
