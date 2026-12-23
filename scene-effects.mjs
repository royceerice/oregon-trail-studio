// Turns a story choice (public/scene-rules.mjs) into nodes of the game's morning event. Used by scene
// journeys (journeys.mjs) and campaign scenes (campaign-story.mjs); every node and expression has a
// form the stock events use.
//
// Order inside one outcome: effects, then the next scene is saved, then time passes, then the result
// page. So leaving the game on the result page neither repeats an effect nor loses the place.
// The event local StudioCampaignScene is the scene's number while its page shows; on a result page it
// is 10000 x (choice number) + scene number, and 5000 more when the choice did not work out. Only the
// lab probe reads it. StudioWho and StudioGone hold the traveler a check or an effect picked.
// On the pages of a minigame (public/table-games.mjs) it is 100000 x (page of this game, from 1) more than on the
// choice's result page, so that every page has a number of its own. The game's variables are locals named StudioGame….
// During a hunt it is 1000000000 more than on the result page, and 0 when the hunt is over. During a game made in
// Unreal (unreal-minigames.mjs) it is 1500000000 more, and 0 after it.
// Facts are variables of the event's own quest, named StudioFact<hash of project and fact id>, so
// renaming or reordering them keeps saves. registerFacts (campaign-story.mjs) adds them to the quest.
import {createHash} from 'node:crypto';
import {storageQuest} from './save-state.mjs';
import {gates,outcomes,WEATHER} from './public/scene-rules.mjs';
import {gameSteps, GAMES} from './public/table-games.mjs';

export const FACT = /^StudioFact[0-9a-f]{12}$/;
export const factVariable = (project, fact) => 'StudioFact' + createHash('sha256').update(project + '\0' + fact).digest('hex').slice(0, 12);
export const resultPage = (scene, choice, failed) => 10000 * (choice + 1) + (failed ? 5000 : 0) + scene;
export const GAME_PAGE = 100000, HUNT_PAGE = 1000000000, MADE_PAGE = 1500000000;

// Balanced And of conditions (the event system's And takes two).
export const all = list => list.length === 1 ? list[0] : ['And', all(list.slice(0, list.length >> 1)), all(list.slice(list.length >> 1))];
const PARTY = ['GroupAlive'];
export const AWAY = ['#away1', '#away2', '#away3']; // three can be away from a party of four
// The game's number for the traveler in place 1, 2, 3, 4 of the party is 1, 2, 4, 8, and a group is their
// sum: seen in the lab, where 4 sent away the third one and 3 was nobody. 0 is nobody.
export const travelerNumber = place => 1 << (place - 1);
// How a traveler is, asked of the game: whether they are in its group of the dead, as its river crossings do. Not
// with IsCharacterAlive: that says no about somebody who is only away (docs/FINDINGS.md). The event's variable that
// holds their number starts with it, because the game's events ask about variables, never about a bare number.
export function personIs(sd, person, state) {
  const name = 'StudioPerson' + person, who = '$' + name;
  sd.Locals = {...sd.Locals, [name]: travelerNumber(person)};
  if (state === 'here') return ['Greater', ['CountGroup', PARTY], ['CountGroup', ['GroupSubtract', PARTY, who]]];
  const dead = ['Greater', ['CountGroup', ['GroupIntersect', ['GroupDead'], who]], 0];
  return state === 'dead' ? dead : ['Not', dead];
}
const COMPARE = {atLeast: 'GreaterOrEqual', below: 'Less', is: 'Equal'};

// The sky and weather a scene brings (scene.weather), set just before its page. They last a day unless
// another scene or the game's own weather changes them. Returns the node to go to first.
export function weatherNodes(scene, node, page) {
  if (!scene.weather) return page;
  const [, sky, weather] = WEATHER[scene.weather];
  const lasts = Profile => Profile ? {Profile, DurationHours: 24} : {};
  return node('SetSkyConfig', {...lasts(sky), TransitionDuration: 20, Next: node('SetWeatherConfig', {...lasts(weather), Next: page})});
}

// project: {id}; sd: the event; node(type, data) and str(text) add a node or a text and return its id;
// advance(to, next) adds the node that saves the next scene; resume: {Next} after the scene, or {}.
// enter(to): the first node of a scene that comes right away (scene.now), else nothing.
// Returns option(choice, scene number, choice number) -> a MenuSelect option.
// items: own item id -> its key in the game (own-items.mjs).
export function choiceCompiler({project, sd, node, str, advance, resume, enter = () => undefined, items = new Map()}) {
  const itemKey = id => items.get(id) || id;
  const local = name => { sd.Locals = {...sd.Locals, [name]: 0}; return '$' + name; };
  const next = id => id ? {Next: id} : {};
  const fact = id => factVariable(project.id, id);
  const condition = n => {
    if (n.kind === 'person') return personIs(sd, n.person, n.state);
    const value = n.kind === 'money' ? ['CountItem', 'Money'] : n.kind === 'item' ? ['CountItem', itemKey(n.item)] : n.kind === 'stat' ? ['GetCharacterStat', n.stat, '$Char1']
      : n.kind === 'party' ? ['CountGroup', PARTY] : ['GetQuestValue', storageQuest, fact(n.fact)];
    return [COMPARE[n.op], value, n.kind === 'money' ? n.value * 100 : n.value]; // the game counts money in cents
  };
  const give = (item, n, then) => node('SetInventory', {Items: [[item, n < 0 ? ['Sub', 0, -n] : n]], ...next(then)});

  function effect(e, then) {
    switch (e.kind) {
      case 'money': case 'item': {
        const item = e.kind === 'money' ? 'Money' : itemKey(e.item), n = e.kind === 'money' ? e.value * 100 : e.value;
        if (n > 0 || !e.upTo) return give(item, n, then);
        return node('IfElse', {Condition: ['GreaterOrEqual', ['CountItem', item], -n], SuccessNext: give(item, n, then), Next: node('SetInventory', {Items: [[item, 0, 'Set']], ...next(then)})});
      }
      case 'stat': return node('SetStat', {Character: {leader: '$Char1', party: PARTY, random: '$StudioWho'}[e.who], Stat: e.stat, Value: e.value, Type: 'Add', ...next(then)});
      case 'wagon': return e.value < 0 ? node('DamageWagon', {Type: 'Weakened', SlotCount: -e.value, ...next(then)}) : node('RepairWagon', {SlotCount: e.value, ...next(then)});
      case 'leave': case 'return': {
        // Nobody to leave (the leader is alone) or to come back: the story goes on without it.
        // Who is away is remembered in quest variables, last one first, as the game's own breakdown
        // event does (HelpChar). They are in GroupAbandoned too, but bringing them back from that group did not
        // work in an early lab test (docs/FINDINGS.md, open).
        // A named traveler (e.person, their place in the party)
        // goes on the same list and can come back from anywhere in it, so named and unnamed ones mix.
        // Named, but dead, already away (for the story or for the game's own breakdown event), or the
        // leader by now because the first one died: they do not leave. Not on the list: they do not come
        // back. The rest of the choice happens all the same.
        const who = local('StudioGone'), away = AWAY.map(fact), saved = v => ['GetQuestValue', storageQuest, v];
        const shift = (values, id) => values.reduceRight((n, [v, value]) => node('SetQuestVariable', {QuestVariable: v, SetDataFunc: value, ...next(n)}), id);
        if (e.kind === 'leave') {
          const group = ['GroupSubtract', PARTY, '$Char1'];
          const go = shift([[away[2], saved(away[1])], [away[1], saved(away[0])], [away[0], who]], node('PartyAbandon', {Reason: 'Away', Character: who, ...next(then)}));
          if (e.person != null) {
            const here = ['Greater', ['CountGroup', group], ['CountGroup', ['GroupSubtract', group, who]]];
            return node('SetLocal', {VariableName: 'StudioGone', Value: travelerNumber(e.person), Next: node('IfElse', {Condition: here, SuccessNext: go, ...next(then)})});
          }
          const pick = node('SetLocal', {VariableName: 'StudioGone', Value: ['SelectCharacterFromGroup', group], Next: go});
          return node('IfElse', {Condition: ['Greater', ['CountGroup', group], 0], SuccessNext: pick, ...next(then)});
        }
        if (e.person != null) {
          // Taken off the list wherever they are on it; those who left before them move up.
          const back = node('SetLocal', {VariableName: 'StudioGone', Value: travelerNumber(e.person), Next: node('PartyRejoin', {Character: who, ...next(then)})});
          const off = i => shift(away.slice(i).map((v, j, rest) => [v, j + 1 < rest.length ? saved(rest[j + 1]) : 0]), back);
          return away.reduceRight((other, v, i) => node('IfElse', {Condition: ['Equal', saved(v), travelerNumber(e.person)], SuccessNext: off(i), ...next(other)}), then);
        }
        const go = shift([[away[0], saved(away[1])], [away[1], saved(away[2])], [away[2], 0]], node('PartyRejoin', {Character: who, ...next(then)}));
        const pick = node('SetLocal', {VariableName: 'StudioGone', Value: saved(away[0]), Next: go});
        return node('IfElse', {Condition: ['Equal', saved(away[0]), 0], ...(then ? {SuccessNext: then} : {}), Next: pick});
      }
      case 'fact': return node('SetQuestVariable', {QuestVariable: fact(e.fact), SetDataFunc: e.op === 'add' ? ['Add', ['GetQuestValue', storageQuest, fact(e.fact)], e.value] : e.value, ...next(then)});
    }
    throw Error('Unknown effect ' + e.kind);
  }

  // One way a choice turns out, as the id of its first node.
  function outcome(out, code) {
    let then = enter(out.to) || resume.Next;
    if (out.result.trim()) {
      const after = node('SetLocal', {VariableName: 'StudioCampaignScene', Value: code, ...next(then)});
      const page = node('MenuSelect', {Text: str(out.result.trim()), MenuOptions: [{EditorPosition: [0, 0], Text: str('Continue'), NextNode: after}]});
      then = node('SetLocal', {VariableName: 'StudioCampaignScene', Value: code, Next: page});
    }
    const hours = out.effects.filter(e => e.kind === 'time').reduce((n, e) => n + e.value, 0);
    if (hours) then = node('AddTime', {Value: hours, Type: 'Add', RunConsumeRations: true, RunTravelHygiene: false, RestScalePercent: 100, ...next(then)});
    then = advance(out.to, then);
    for (const e of out.effects.filter(e => e.kind !== 'time').reverse()) then = effect(e, then);
    if (out.morale) then = node('SetStat', {Character: '$Char1', Stat: 'Morale', Value: out.morale, Type: 'Add', Next: then});
    // Every "random traveler" of one outcome is the same person.
    if (out.effects.some(e => e.who === 'random')) { local('StudioWho'); then = node('SetLocal', {VariableName: 'StudioWho', Value: ['SelectCharacterFromGroup', PARTY], Next: then}); }
    return then;
  }

  // A minigame between the choice and its two outcomes: won and lost are the ids of their first nodes. Paying,
  // paying out and numbers in a text have the forms of the game's own wager (E_Way_Camp_Party), a sum in a page's
  // text those of its gold digging, which also goes back to an earlier page as these do. Returns the first node.
  const texts = new Map(), text = t => texts.get(t) || texts.set(t, str(t)).get(t);
  function minigame(c, scene, k, won, lost) {
    const steps = gameSteps(c), used = new Set(), number = '$StudioCampaignScene';
    const own = v => { used.add(v); local('StudioGame' + v); return 'StudioGame' + v; };
    const value = v => Array.isArray(v) ? [v[0], value(v[1]), value(v[2])] : typeof v === 'string' ? '$' + own(v.slice(1)) : v;
    const first = new Map(), links = []; // steps lead back to earlier ones: all nodes first, then the links between them
    const link = (id, field, step, at = sd.Nodes[id]) => links.push([at, field, step]);
    for (const [name, s] of Object.entries(steps)) {
      if ('end' in s) { first.set(name, s.end ? won : lost); continue; }
      let id;
      if (s.page) {
        const menu = node('MenuSelect', {
          Text: s.values ? [text(s.page), ...Object.entries(s.values).map(([key, v]) => [key, value(v)])] : text(s.page),
          MenuOptions: s.options.map(x => ({EditorPosition: [0, 0], ...(x.money ? {Condition: ['GreaterOrEqual', ['CountItem', 'Money'], x.money * 100], DisplayIfDisabled: true} : {}), Text: text(x.text)})),
        });
        s.options.forEach((x, i) => link(menu, 'NextNode', x.next, sd.Nodes[menu].MenuOptions[i]));
        id = node('SetLocal', {VariableName: number.slice(1), Value: ['Add', number, GAME_PAGE], Next: s.win ? node('AudioActionUI', {Action: 'Play_OT_UI_IG_Event_Suceed', Next: menu}) : menu});
      } else if (s.when) { id = node('IfElse', {Condition: [s.when[0], value(s.when[1]), value(s.when[2])]}); link(id, 'SuccessNext', s.yes); link(id, 'Next', s.no); }
      else {
        id = s.roll ? node('SetLocal', {VariableName: own(s.roll), Value: ['RandomInt', s.from, s.to]}) : s.set ? node('SetLocal', {VariableName: own(s.set), Value: value(s.to)}) : give('Money', (s.give || -s.take) * 100);
        link(id, 'Next', s.next);
      }
      first.set(name, id);
    }
    for (const [at, field, step] of links) if (first.get(step)) at[field] = first.get(step);
    const start = node('SetLocal', {VariableName: number.slice(1), Value: resultPage(scene, k, false), ...next(first.get('start'))});
    return [...used].reduce((then, v) => node('SetLocal', {VariableName: own(v), Value: 0, Next: then}), start);
  }

  // A hunt, in the forms of the game's own (E_Breakdown_00_NewDaily; with a place, the hunting dream of E_Way_Camp_Rest).
  // The best shot goes. As there, one person carries 25 pounds for each point of stamina, and at least 50.
  function hunt(c, scene, k, won, lost) {
    const meat = local('StudioGameMeat'), pelts = local('StudioGamePelts'), hunter = local('StudioWho'), limit = local('StudioGameLimit');
    let then = won;
    if (c.keep) {
      const take = node('SetInventory', {Items: [['Meat', meat]], Next: node('SetInventory', {Items: [['ItemPeltLarge', pelts]], ...next(won)})});
      const cut = node('IfElse', {Condition: ['Greater', meat, limit], SuccessNext: node('SetLocal', {VariableName: 'StudioGameMeat', Value: limit, Next: take}), Next: take});
      then = node('SetLocal', {VariableName: 'StudioGameLimit', Value: ['Mul', ['GetCharacterStat', 'Stamina', hunter], 25],
        Next: node('IfElse', {Condition: ['Less', limit, 50], SuccessNext: node('SetLocal', {VariableName: 'StudioGameLimit', Value: 50, Next: cut}), Next: cut})});
    }
    const game = node('HuntingMinigame', {PrimaryAnimalType: c.animal, PrimaryAnimalSpawnRate: 'Average', SecondaryAnimalSpawnRate: c.place ? 'None' : 'Few', PartyMember: hunter,
      MeatAquiredReturnVariable: 'StudioGameMeat', PeltsAquiredReturnVariable: 'StudioGamePelts',
      ...(c.place ? {Weather: 'Clear', HuntTime: 60, Location: c.place + 'HuntingArena', TimeOfDay: 9} : {}),
      Next: node('SetLocal', {VariableName: 'StudioCampaignScene', Value: 0, Next: node('IfElse', {Condition: ['Greater', meat, 0], ...(then ? {SuccessNext: then} : {}), ...next(lost)})})});
    return [['StudioGameMeat', 0], ['StudioGamePelts', 0], ['StudioWho', ['SelectCharacterWithMaxStatFromGroup', 'Shooting', PARTY]], ['StudioCampaignScene', HUNT_PAGE + resultPage(scene, k, false)]]
      .reduce((after, [VariableName, Value]) => node('SetLocal', {VariableName, Value, Next: after}), node('DisplayBlankPage', {Next: game}));
  }

  // A game made in Unreal. The event waits in CallScript until the game's page calls EventContinue. Then comes a menu
  // with the two ways it can go, still behind that page, and the page picks one of them (SetMenuOption) and closes. A
  // player only sees this menu if the page is missing, and then can still go on.
  function made(c, scene, k, won, lost) {
    sd.VisualScriptName = 'BP_StudioGames';
    const over = then => node('SetLocal', {VariableName: 'StudioCampaignScene', Value: 0, ...next(then)});
    const [good, bad] = gameSteps(c).start.options.map(x => x.text);
    const menu = node('MenuSelect', {Text: text(GAMES[c.game].name), MenuOptions: [[good, won], [bad, lost]].map(([t, then]) => ({EditorPosition: [0, 0], Text: text(t), NextNode: over(then)}))});
    return node('SetLocal', {VariableName: 'StudioCampaignScene', Value: MADE_PAGE + resultPage(scene, k, false), Next: node('DisplayBlankPage', {Next: node('CallScript', {FunctionName: GAMES[c.game].made(c), Next: menu})})});
  }

  return function option(o, scene, k) {
    const [good, bad] = outcomes(o), c = o.chance;
    let NextNode = outcome(good, resultPage(scene, k, false));
    if (c) {
      const failed = outcome(bad, resultPage(scene, k, true));
      if (c.kind === 'luck') NextNode = node('IfElse', {Condition: ['LessOrEqual', ['RandomInt', 1, 100], c.percent], SuccessNext: NextNode, Next: failed});
      else if (c.kind === 'game') NextNode = (c.game === 'hunt' ? hunt : GAMES[c.game].made ? made : minigame)(c, scene, k, NextNode, failed);
      else if (c.kind === 'if') NextNode = node('IfElse', {Condition: condition(c.need), SuccessNext: NextNode, Next: failed});
      else {
        const member = c.who === 'leader' ? '$Char1' : local('StudioWho');
        NextNode = node('SkillCheck', {OnFailed: failed, StatToCheck: c.stat, PartyMember: member, Difficulty: c.difficulty, RevealTiming: 'RevealStatOnUse', Next: NextNode});
        if (c.who !== 'leader') NextNode = node('SetLocal', {VariableName: 'StudioWho', Value: c.who === 'best' ? ['SelectCharacterWithMaxStatFromGroup', c.stat, PARTY] : ['SelectCharacterFromGroup', PARTY], Next: NextNode});
      }
    }
    const needs = gates(o).map(condition);
    return {EditorPosition: [0, 0], ...(needs.length ? {Condition: all(needs), ...(o.hide ? {} : {DisplayIfDisabled: true})} : {}), Text: str(o.label), NextNode};
  };
}
