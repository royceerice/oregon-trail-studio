// How the roads and towns of a campaign look (route.scenery, town.scenery) and what comes with a look.
//
// The game draws a road from a row of DT_RouteTableData (trail tiles, background, horizon, hunting
// ground), named by Routes.DepartureVisualLink / ArrivalVisualLink, and a town from a row of
// DT_LocationTableData (one level), named by LocationVisuals.VisualLink. The fog tables use the same
// names. A campaign's roads and towns are new database rows, so each can name any of the game's looks.
//
// A road's land decides the rest of what belongs to a landscape: the region (weather, animals, wear and
// hygiene), which of the game's random events can come up, the fishing water and the usual illness.
// Without a look a road is a copy of Route04 and a town looks like Fort Kearny, as before looks existed.
//
// Not offered: T_CompatibilityTest(Route), which are the game's own test rows, and the road HotDesert, a row
// without ground, background or horizon that no road of the game uses, and the town FortWallaWalla, which no
// town of the game uses either. In both the wagon hangs in the sky.
import assert from 'node:assert/strict';

export const DEFAULT_ROAD = 'PrairiesFlat', DEFAULT_TOWN = 'FortKearny';

// Region, EventTagGroup, FishingEnvironment, FishingFishGroup, IllnessGroup of Routes rows. The values are
// those of the game's own roads in such country (Route04, 07, 10n, 11n, 14, 16, 18).
export const LANDS = {
  prairie: {name: 'Prairie', row: {Region: 'Prairies', EventTagGroup: 'Prairie_Filter', FishingEnvironment: 'ForestFishingArena', FishingFishGroup: 'Leg1AndJunk', IllnessGroup: 'Dysentery'}},
  hills: {name: 'Hills', row: {Region: 'HillyPrairies', EventTagGroup: 'HillyPraries_Filter', FishingEnvironment: 'PrairiesFishingArena', FishingFishGroup: 'Leg2AndJunk', IllnessGroup: 'Default'}},
  river: {name: 'River', row: {Region: 'Water', EventTagGroup: 'SnakeRiver_Filter', FishingEnvironment: 'DesertFishingArena', FishingFishGroup: 'Leg4AndJunk', IllnessGroup: 'Default'}},
  dry: {name: 'Dry country', row: {Region: 'Desert', EventTagGroup: 'Desert_Filter', FishingEnvironment: 'DesertFishingArena', FishingFishGroup: 'Leg3AndJunk', IllnessGroup: 'Default'}},
  desert: {name: 'Hot desert', row: {Region: 'Desert', EventTagGroup: 'DesertHot_Filter', FishingEnvironment: 'DesertFishingArena', FishingFishGroup: 'Leg3AndJunk', IllnessGroup: 'Default'}},
  mountain: {name: 'Mountains', row: {Region: 'Mountains', EventTagGroup: 'Mountain_Filter', FishingEnvironment: 'SnowyFishingArena', FishingFishGroup: 'Leg5AndJunk', IllnessGroup: 'Cold'}},
  forest: {name: 'Forest', row: {Region: 'Forest', EventTagGroup: 'Mountain_Filter', FishingEnvironment: 'PineForestFishingArena', FishingFishGroup: 'Leg5AndJunk', IllnessGroup: 'Default'}},
};

// Row of DT_RouteTableData -> [name in the Studio, land].
export const ROADS = {
  PrairiesFlat: ['Flat prairie', 'prairie'],
  PrairiesPawnee: ['Pawnee prairie', 'prairie'],
  TransitionKansasRiver: ['Prairie, down to a river', 'prairie'],
  PrairiesHills: ['Prairie hills', 'hills'],
  TransitionSouthPass: ['Prairie hills into dry country', 'hills'],
  RaftRiverValley: ['Raft River valley', 'hills'],
  GranitePass: ['Granite pass', 'hills'],
  ThousandSpringsValley: ['Thousand Springs valley', 'hills'],
  BigBlueRiver: ['Big Blue River', 'river'],
  TransitionAlcoveSprings: ['Blue River banks', 'river'],
  RiverValley: ['Green river valley', 'river'],
  SnakeRiver: ['Snake River', 'river'],
  SnakeRiverN: ['Snake River, north bank', 'river'],
  SnakeRiverS: ['Snake River, south bank', 'river'],
  DevilsGate: ['Devil’s Gate', 'river'],
  TruckeeRiver: ['Truckee River', 'river'],
  PrairiesDry: ['Dry grassland', 'dry'],
  NorthTrail: ['Dry north trail', 'dry'],
  TransitionNorthTrail: ['Desert into the north trail', 'dry'],
  GreatBasinNorth: ['Great Basin', 'dry'],
  CarlinCanyonAscent: ['Canyon, going up', 'dry'],
  CarlinCanyonDescent: ['Canyon, going down', 'dry'],
  TruckeeMeadows: ['Truckee meadows', 'dry'],
  Desert: ['Desert', 'desert'],
  '40MileDesert': ['Forty Mile Desert', 'desert'],
  S_LostHollow: ['Lost Hollow (dream country)', 'desert'],
  ConiferousForest: ['Mountain firs', 'mountain'],
  ConiferousForestSnow: ['Mountain firs in snow', 'mountain'],
  MountainForest: ['Mountain forest', 'mountain'],
  CarsonPassAscent: ['Mountain pass, going up', 'mountain'],
  CarsonPassDescent: ['Mountain pass, going down', 'mountain'],
  MtHood: ['Mount Hood', 'mountain'],
  BarlowRoad: ['Barlow Road', 'mountain'],
  DallesForest: ['Forest above the Columbia', 'forest'],
  FoothillsForest: ['Foothill forest', 'forest'],
  CaliforniaForest: ['California forest', 'forest'],
  CaliforniaForestDescent: ['California forest, going down', 'forest'],
};

// Row of DT_LocationTableData -> [name in the Studio, kind].
export const TOWN_KINDS = {fort: 'Forts', town: 'Towns and posts', village: 'Villages and camps', wild: 'Open country', river: 'Rivers and lakes'};
export const TOWNS = {
  FortKearny: ['Fort Kearny', 'fort'],
  FortLaramie: ['Fort Laramie', 'fort'],
  FortBridger: ['Fort Bridger', 'fort'],
  FortHall: ['Fort Hall', 'fort'],
  CT_FortHall: ['Fort Hall, 1851', 'fort'],
  FortBoise: ['Fort Boise', 'fort'],
  FortNezPerces: ['Fort Nez Percés', 'fort'],
  Independence: ['Independence', 'town'],
  OregonCity: ['Oregon City', 'town'],
  TheDalles: ['The Dalles', 'town'],
  JulesburgTradingPost: ['Julesburg trading post', 'town'],
  CT_MormonStation: ['Mormon Station', 'town'],
  CT_JohnsonRanch: ['Johnson’s Ranch', 'town'],
  CT_SuttersMill: ['Sutter’s Mill', 'town'],
  CT_GrizzlyFlats: ['Grizzly Flats mining camp', 'town'],
  S_Rendezvous: ['Trappers’ rendezvous', 'village'],
  S_Treaty_LakotaVillage: ['Lakota village', 'village'],
  S_Lenape1_LakotaCamp: ['Lakota camp', 'village'],
  S_Lenape1_CrowVillage: ['Crow village', 'village'],
  S_Pawnee1_PawneeVillage: ['Pawnee village', 'village'],
  S_TallTales_PawneeVillage: ['Pawnee village by the river', 'village'],
  S_Pawnee1_WinterQuarters: ['Winter quarters', 'village'],
  S_TallTales_BeckwourthCampsite: ['Trapper’s campsite', 'village'],
  FortKearnyClearing: ['Large clearing', 'wild'],
  AlcoveSprings: ['Alcove Springs', 'wild'],
  Julesburg: ['Open plain', 'wild'],
  CourthouseRock: ['Courthouse Rock', 'wild'],
  ChimneyRock: ['Chimney Rock', 'wild'],
  IndependenceRock: ['Independence Rock', 'wild'],
  PartingOfTheWays: ['Parting of the Ways', 'wild'],
  SodaSprings: ['Soda Springs', 'wild'],
  BlueMountains: ['Blue Mountains', 'wild'],
  S01_Start: ['Snowed-in mountains', 'wild'],
  S_Lenape1_Trail: ['Trail in the open', 'wild'],
  S_LostHollow: ['Lost Hollow (dream country)', 'wild'],
  CT_RegisterRock: ['Register Rock', 'wild'],
  CT_CityOfRocks: ['City of Rocks', 'wild'],
  CT_HumboldtWells: ['Humboldt Wells', 'wild'],
  CT_EmigrantPass: ['Emigrant Pass', 'wild'],
  CT_Lovelock: ['Lovelock', 'wild'],
  CT_TruckeeMeadows: ['Truckee Meadows', 'wild'],
  CT_CarsonPass: ['Carson Pass', 'wild'],
  CT_TragedySprings: ['Tragedy Springs', 'wild'],
  CT_LakeTahoe: ['Lake Tahoe', 'river'],
  KansasRiverCrossing: ['Kansas River', 'river'],
  BlueRiverCrossing: ['Blue River', 'river'],
  GreenRiverCrossingN: ['Green River, north', 'river'],
  GreenRiverCrossingS: ['Green River, south', 'river'],
  SnakeRiverCrossing1: ['Snake River, first crossing', 'river'],
  SnakeRiverCrossing2: ['Snake River, second crossing', 'river'],
  ThreeIslandLookout: ['Three Island lookout', 'river'],
  ThreeIslandCrossing: ['Three Island Crossing', 'river'],
  ThreeIslandCrossingDry: ['Three Island Crossing, low water', 'river'],
  ThreeIslandCrossingWet: ['Three Island Crossing, high water', 'river'],
  CT_AmericanFalls: ['American Falls', 'river'],
  CT_RaftRiverCrossing: ['Raft River', 'river'],
  CT_GooseRiverCrossing: ['Goose River', 'river'],
  CT_Winnemucca: ['Winnemucca', 'river'],
  RaftStart: ['Columbia River landing', 'river'],
  S_ColumbiaRiverEnd: ['Columbia River, end of the raft trip', 'river'],
  S_TallTales_MissouriRiver: ['Missouri River', 'river'],
};

const known = (list, id, what, where) => assert(Object.hasOwn(list, id), `${where}: the game has no ${what} called "${id}".`);

// The fields a road's look puts in its Routes row, on top of the Route04 copy.
export function roadRow(scenery, where = 'Road') {
  if (!scenery) return {};
  if (scenery === 'HotDesert') scenery = 'Desert'; // offered until it was seen in the game
  known(ROADS, scenery, 'road scenery', where);
  return {...LANDS[ROADS[scenery][1]].row, ArrivalVisualLink: scenery, DepartureVisualLink: scenery};
}

// What a town's look changes: its LocationVisuals fields and its people. null for a town without a look.
// Fort Kearny's own people talk about Fort Kearny, so other looks keep only the ones who sell a service.
// They stand where the original town with this look has that service, or stay unseen (HiddenNPC, which the
// game uses itself) and are reached through the town's menu.
export function townLook(stock, scenery, where = 'Town') {
  if (!scenery || scenery === DEFAULT_TOWN || scenery === 'FortWallaWalla') return null; // the last one was offered until it was seen in the game
  known(TOWNS, scenery, 'town scenery', where);
  const rows = Object.entries(stock.LocationVisuals).filter(([, v]) => v.VisualLink === scenery);
  const places = new Set(rows.map(([k]) => k.split('#')[0]));
  const spots = {};
  for (const [k, v] of Object.entries(stock.LocationNPCs)) if (places.has(k.split('#')[1]) && v.ServicesType !== 'None') spots[v.ServicesType] ??= v.SpawnPoint;
  const people = {};
  for (const [k, v] of Object.entries(stock.LocationNPCs)) {
    const [who, at, year] = k.split('#');
    if (at === DEFAULT_TOWN && v.TalkEvent === 'E_NULL' && v.ServicesType !== 'None') people[who + '#' + year] = {...v, SpawnPoint: spots[v.ServicesType] || 'HiddenNPC'};
  }
  return {visual: {VisualLink: scenery, Camera: rows[0]?.[1].Camera || 'Location', ServicesDescription: 'LocationServicesDesc_Generic'}, people};
}

// The pages shown when the party comes to a town and leaves it (LocationEvents Pre and Post). They follow
// the game's own (E_Loc_FortKearnyClearing_Pre, E_Loc_FortKearny_Post): hide the HUD on the way in, show
// the page, and let someone who went for help find the party again. Title and text are plain keys of
// ST_Events.csv. heal: the page the game's forts have, where one traveler gets well.
const event = (Title, Synopsis, StartNode, Nodes) => ({
  ProductionStatus: 'InProgress', Synopsis, DefaultStringTablePrefix: '', EditorPosition: [0, 0], Title, VisualScriptName: '', Locals: {}, StartNode,
  Nodes: Object.fromEntries(Object.entries(Nodes).map(([k, n], i) => [k, {EditorPosition: [i * 260, 0], ...n}])),
});
export function arrivalEvent({title, text, heal}) {
  const e = event(title, 'The party comes to a town of a Studio campaign.', 'Wait#1', {
    'Wait#1': {Type: 'MoveToModelPercent', Data: ':PreLocationHideHudPercent', Next: 'SetUIState#2'},
    'SetUIState#2': {Type: 'HideHUD', Duration: 0, Enabled: false, Next: 'Wait#3'},
    'Wait#3': {Type: 'MoveToModelPercent', Data: ':PreLocationShowHudPercent', Next: 'SetUIState#4'},
    'SetUIState#4': {Type: 'HideHUD', Duration: 0, Enabled: true, Next: 'DisplayPage#5'},
    'DisplayPage#5': {Text: text, Next: heal ? 'SetPartyHUDVisibility#8' : 'IfElse#6'},
    'IfElse#6': {Condition: ['Equal', ['GetQuestValue', 'BrokenDown', 'HelpChar'], 0], Next: 'QueueEvent#7'},
    'QueueEvent#7': {Event: 'E_Breakdown_00_ReturnHelpChar'},
    ...(heal ? {
      'SetPartyHUDVisibility#8': {Enabled: true, Next: 'MenuSelect#9'},
      'MenuSelect#9': {Text: heal, MenuOptions: [{EditorPosition: [0, 0], NextNode: 'SetStat#10', Type: 'CharacterSelect', Character: '$Party', VariableName: 'HealTarget'}]},
      ...Object.fromEntries(['Health', 'Morale', 'Hygiene', 'Stamina'].map((Stat, i) => ['SetStat#' + (10 + i), {Character: '$HealTarget', Stat, Value: 6, Type: 'Add', Next: i < 3 ? 'SetStat#' + (11 + i) : 'SetPartyHUDVisibility#14'}])),
      'SetPartyHUDVisibility#14': {Next: 'IfElse#6'},
    } : {}),
  });
  if (heal) e.Locals = {Party: ['GroupAlive'], HealTarget: 0};
  return e;
}
export function leavingEvent({title, text}) {
  return event(title, 'The party leaves a town of a Studio campaign.', 'SetUIState#1', {
    'SetUIState#1': {Type: 'HideHUD', Duration: 0, Enabled: false, Next: 'SetVisualState#2'},
    'SetVisualState#2': {Type: 'TryMoving', Next: 'Wait#3'},
    'Wait#3': {Type: 'RealSeconds', Data: ':PostLocationHideHUDTime', Next: 'SetUIState#4'},
    'SetUIState#4': {Type: 'HideHUD', Duration: 0, Enabled: true, Next: 'SelectRoute#5'},
    'SelectRoute#5': {Next: 'SetVisualState#6'},
    'SetVisualState#6': {Type: 'Moving', Next: 'DisplayPage#7'},
    'DisplayPage#7': {Text: text},
  });
}

// For the editor: every look with its name and group.
export const sceneryCatalog = () => ({
  roads: Object.entries(ROADS).map(([id, [name, land]]) => ({id, name, group: LANDS[land].name})),
  towns: Object.entries(TOWNS).map(([id, [name, kind]]) => ({id, name, group: TOWN_KINDS[kind]})),
  road: DEFAULT_ROAD, town: DEFAULT_TOWN,
});
