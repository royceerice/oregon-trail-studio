// Table games for stories: a choice whose outcome is played for instead of rolled (chance.kind 'game' in
// scene-rules.mjs). Each game is written once, as steps. scene-effects.mjs turns the steps into the pages
// and dice of the game's morning event, and the functions below play the same steps in the Studio's
// play-through and in the tests. So both follow the same rules. No imports, no DOM.
//
// Two ways to play one:
//   stake > 0   for money: every round costs that many dollars and the game pays by its own table. The player
//               stops when they like. It works out when they leave with more than they put in.
//   stake 0     for whatever the story gives: a few free rounds, and percent is the chance that it works out.
//
// Hunts are different: the game's own hunting is played there, and scene-effects.mjs starts it. The Studio cannot
// play it, so here the player says how it went. It works out when they bring something down. The car chase is the same
// for the Studio: it is a game of our own, made in Unreal (unreal/games/studio.mjs).
//
// steps: name -> one of
//   {set: variable, to: value, next}            {roll: variable, from, to, next}      a whole number, both included
//   {take: dollars, next}  {give: dollars, next}  {bring: {item: count}, next}         items they come back with
//   {when: [compare, value, value], yes, no}    compare as in COMPARE
//   {page: text, values: {Num0: value}, options: [{text, money, next}], win}
//       money: only open to players with that many dollars; win: the game's sound for a success plays before it
//   {end: true | false}                         whether it worked out
// value: a number, '$variable' or ['Add' | 'Sub', value, value]. Variables start at 0 in every game.
const COMPARE = {Equal: (a, b) => a === b, Greater: (a, b) => a > b, GreaterOrEqual: (a, b) => a >= b, Less: (a, b) => a < b, LessOrEqual: (a, b) => a <= b};
export const STAKE = {min: 1, max: 100};
const dollars = n => '$' + n;
// What games for money share: the running count under every page, the way out, and a round that takes the stake.
const TALLY = 'Paid in so far: ${Num0}. Paid out: ${Num1}.', PAID = {Num0: '$In', Num1: '$Out'}, LEAVE = {text: 'Walk away', next: 'leave'};
const leaving = {leave: {when: ['Greater', '$Out', '$In'], yes: 'ahead', no: 'behind'}, ahead: {end: true}, behind: {end: false}};
const pay = (steps, name, stake, next) => { steps[name] = {take: stake, next: name + 'In'}; steps[name + 'In'] = {set: 'In', to: ['Add', '$In', stake], next}; };
const payOut = (steps, name, amount, next) => { steps[name] = {give: amount, next: name + 'Out'}; steps[name + 'Out'] = {set: 'Out', to: ['Add', '$Out', amount], next}; };

// ---- slot machine -----------------------------------------------------------------------------------
// Out of 100 pulls for money, 22 pay something, and on average 91 cents of a dollar come back.
export const SLOTS = {pays: [
  {upTo: 2, times: 15, face: '[ BELL ]  [ BELL ]  [ BELL ]', name: 'Three bells'},
  {upTo: 9, times: 5, face: '[ CHERRY ]  [ CHERRY ]  [ CHERRY ]', name: 'Three cherries'},
  {upTo: 22, times: 2, face: '[ CHERRY ]  [ CHERRY ]  [ LEMON ]', name: 'Two cherries'},
], blanks: ['[ LEMON ]  [ BELL ]  [ PLUM ]', '[ BELL ]  [ BELL ]  [ PLUM ]', '[ PLUM ]  [ LEMON ]  [ CHERRY ]', '[ LEMON ]  [ LEMON ]  [ BELL ]', '[ BELL ]  [ PLUM ]  [ BELL ]', '[ PLUM ]  [ CHERRY ]  [ LEMON ]'], free: 3};

function slots({stake, percent}) {
  const {pays, blanks, free} = SLOTS, steps = {}, lost = go => {
    steps.blank = {roll: 'Face', from: 1, to: blanks.length, next: 'blank1'};
    blanks.forEach((face, i) => { steps['blank' + (i + 1)] = i + 1 < blanks.length ? {when: ['Equal', '$Face', i + 1], yes: 'face' + (i + 1), no: 'blank' + (i + 2)} : {set: 'Face', to: i + 1, next: 'face' + (i + 1)}; go(face, 'face' + (i + 1)); });
  };
  if (stake) {
    const pull = text => ({text, money: stake, next: 'pull'}), leave = LEAVE, tally = TALLY, values = PAID;
    steps.start = {page: pays.map(p => `${p.name} pay ${dollars(p.times * stake)}.`).join(' ') + `\nOne pull costs ${dollars(stake)}.`, options: [pull('Pull the handle'), leave]};
    pay(steps, 'pull', stake, 'spin');
    steps.spin = {roll: 'Roll', from: 1, to: 100, next: 'row1'};
    pays.forEach((p, i) => {
      steps['row' + (i + 1)] = {when: ['LessOrEqual', '$Roll', p.upTo], yes: 'win' + (i + 1), no: i + 1 < pays.length ? 'row' + (i + 2) : 'blank'};
      payOut(steps, 'win' + (i + 1), p.times * stake, 'show' + (i + 1));
      steps['show' + (i + 1)] = {page: `${p.face}\n${p.name}! The machine pays ${dollars(p.times * stake)}.\n${tally}`, values, win: true, options: [pull('Pull again, ' + dollars(stake)), leave]};
    });
    lost((face, name) => { steps[name] = {page: `${face}\nNothing.\n${tally}`, values, options: [pull('Pull again, ' + dollars(stake)), leave]}; });
    return {...steps, ...leaving};
  }
  // The luck is settled first: on a good day the bells come on one of the free pulls.
  steps.start = {page: `Three bells win. You have ${free} pulls.`, options: [{text: 'Pull the handle', next: 'luck'}]};
  steps.luck = {roll: 'Luck', from: 1, to: 100, next: 'lucky'};
  steps.lucky = {when: ['LessOrEqual', '$Luck', percent], yes: 'which', no: 'never'};
  steps.which = {roll: 'Good', from: 1, to: free, next: 'pull'};
  steps.never = {set: 'Good', to: 0, next: 'pull'};
  steps.pull = {set: 'Pulls', to: ['Add', '$Pulls', 1], next: 'hit'};
  steps.hit = {when: ['Equal', '$Pulls', '$Good'], yes: 'bells', no: 'blank'};
  steps.bells = {page: `${pays[0].face}\n${pays[0].name}!`, win: true, options: [{text: 'Continue', next: 'ahead'}]};
  lost((face, name) => {
    steps[name] = {when: ['Equal', '$Pulls', free], yes: name + 'last', no: name + 'more'};
    steps[name + 'more'] = {page: `${face}\nNothing. That was pull {Num0} of ${free}.`, values: {Num0: '$Pulls'}, options: [{text: 'Pull again', next: 'pull'}]};
    steps[name + 'last'] = {page: `${face}\nNothing. That was the last one.`, options: [{text: 'Continue', next: 'behind'}]};
  });
  steps.ahead = {end: true}; steps.behind = {end: false};
  return steps;
}

// ---- blackjack --------------------------------------------------------------------------------------
// Every card is as likely as any other. The dealer draws up to 16 and stays on 17. A win pays double, the same
// count gives the money back. Somebody who draws up to 15 gets about 93 cents of a dollar back.
function blackjack({stake}) {
  const steps = {}, deal = text => ({text, money: stake, next: 'deal'}), all = {...PAID, Num2: '$You', Num3: '$Dealer'};
  // One card for You or Dealer. An ace is 11, or 1 when that would be too many (Soft counts the aces that are 11).
  const draw = (name, who, next) => {
    const soft = who + 'Soft', at = n => name + n;
    Object.assign(steps, {
      [name]: {roll: 'Card', from: 1, to: 13, next: at('Ten')},
      [at('Ten')]: {when: ['Greater', '$Card', 10], yes: at('Face'), no: at('Ace')}, [at('Face')]: {set: 'Card', to: 10, next: at('Add')},
      [at('Ace')]: {when: ['Equal', '$Card', 1], yes: at('Eleven'), no: at('Add')}, [at('Eleven')]: {set: 'Card', to: 11, next: at('Soft')}, [at('Soft')]: {set: soft, to: ['Add', '$' + soft, 1], next: at('Add')},
      [at('Add')]: {set: who, to: ['Add', '$' + who, '$Card'], next: at('Over')},
      [at('Over')]: {when: ['Greater', '$' + who, 21], yes: at('Save'), no: next}, [at('Save')]: {when: ['Greater', '$' + soft, 0], yes: at('One'), no: next},
      [at('One')]: {set: who, to: ['Sub', '$' + who, 10], next: at('Less')}, [at('Less')]: {set: soft, to: ['Sub', '$' + soft, 1], next},
    });
  };
  const over = (name, text, win) => { steps[name] = {page: text + '\n' + TALLY, values: Object.fromEntries(Object.entries(all).filter(([k]) => (text + TALLY).includes('{' + k + '}'))), ...(win ? {win} : {}), options: [deal('Next hand, ' + dollars(stake)), LEAVE]}; };
  steps.start = {page: `Closest to 21 wins. The dealer draws up to 16 and stays on 17.\nA hand costs ${dollars(stake)} and pays ${dollars(2 * stake)}.`, options: [deal('Deal me in'), LEAVE]};
  pay(steps, 'deal', stake, 'clear0');
  ['You', 'YouSoft', 'Dealer', 'DealerSoft'].forEach((v, i, l) => { steps['clear' + i] = {set: v, to: 0, next: i + 1 < l.length ? 'clear' + (i + 1) : 'first'}; });
  draw('first', 'You', 'second'); draw('second', 'You', 'shown'); draw('shown', 'Dealer', 'count');
  steps.count = {when: ['Equal', '$You', 21], yes: 'dealer', no: 'turn'};
  steps.turn = {page: 'You have {Num2}. The dealer shows {Num3}.', values: {Num2: '$You', Num3: '$Dealer'}, options: [{text: 'Another card', next: 'hit'}, {text: 'Stay', next: 'dealer'}]};
  draw('hit', 'You', 'bust'); steps.bust = {when: ['Greater', '$You', 21], yes: 'busted', no: 'count'};
  steps.dealer = {when: ['Less', '$Dealer', 17], yes: 'more', no: 'burst'}; draw('more', 'Dealer', 'dealer');
  steps.burst = {when: ['Greater', '$Dealer', 21], yes: 'winB', no: 'better'}; steps.better = {when: ['Greater', '$You', '$Dealer'], yes: 'win', no: 'same'}; steps.same = {when: ['Equal', '$You', '$Dealer'], yes: 'back', no: 'lose'};
  payOut(steps, 'win', 2 * stake, 'won'); payOut(steps, 'winB', 2 * stake, 'wonB'); payOut(steps, 'back', stake, 'even');
  over('busted', 'You have {Num2}. That is too many.');
  over('won', `You have {Num2}, the dealer has {Num3}. You win ${dollars(2 * stake)}.`, true); over('wonB', `The dealer has {Num3}, and that is too many. You win ${dollars(2 * stake)}.`, true);
  over('even', 'You both have {Num2}. You get your money back.'); over('lose', 'You have {Num2}, the dealer has {Num3}. The dealer wins.');
  return {...steps, ...leaving};
}

// ---- the big wheel ----------------------------------------------------------------------------------
// Of 52 places 24 say 1, 8 say 5, 2 say 20, and 18 are clowns. One and five give back 92 cents of a dollar, twenty 81.
export const WHEEL = {places: 52, bets: [{number: 1, upTo: 24, times: 2}, {number: 5, upTo: 32, times: 6}, {number: 20, upTo: 34, times: 21}]};
function wheel({stake, percent}) {
  const {places, bets} = WHEEL, steps = {};
  if (stake) {
    const on = [...bets.map(b => ({text: `${dollars(stake)} on ${b.number}`, money: stake, next: 'bet' + b.number})), LEAVE];
    steps.start = {page: bets.map(b => `${b.number} pays ${dollars(b.times * stake)}.`).join(' ') + `\nA spin costs ${dollars(stake)}. The clown pays nobody.`, options: on};
    for (const b of bets) steps['bet' + b.number] = {set: 'Bet', to: b.number, next: 'spin'};
    pay(steps, 'spin', stake, 'stop'); steps.stop = {roll: 'Stop', from: 1, to: places, next: 'at0'};
    bets.forEach((b, i) => {
      steps['at' + i] = {when: ['LessOrEqual', '$Stop', b.upTo], yes: 'is' + i, no: i + 1 < bets.length ? 'at' + (i + 1) : 'clown'};
      steps['is' + i] = {when: ['Equal', '$Bet', b.number], yes: 'win' + i, no: 'miss' + i};
      payOut(steps, 'win' + i, b.times * stake, 'won' + i);
      steps['won' + i] = {page: `The wheel stops on ${b.number}. That is yours! It pays ${dollars(b.times * stake)}.\n${TALLY}`, values: PAID, win: true, options: on};
      steps['miss' + i] = {page: `The wheel stops on ${b.number}. You had {Num2}.\n${TALLY}`, values: {...PAID, Num2: '$Bet'}, options: on};
    });
    steps.clown = {page: `The wheel stops on the clown. You had {Num2}.\n${TALLY}`, values: {...PAID, Num2: '$Bet'}, options: on};
    return {...steps, ...leaving};
  }
  steps.start = {page: 'One spin. Which number is yours?', options: bets.map(b => ({text: 'Number ' + b.number, next: 'bet' + b.number}))};
  for (const b of bets) steps['bet' + b.number] = {set: 'Bet', to: b.number, next: 'luck'};
  steps.luck = {roll: 'Luck', from: 1, to: 100, next: 'lucky'}; steps.lucky = {when: ['LessOrEqual', '$Luck', percent], yes: 'yours', no: 'clown'};
  const page = (text, next, win) => ({page: text, values: {Num0: '$Bet'}, ...(win ? {win} : {}), options: [{text: 'Continue', next}]});
  steps.yours = page('The wheel slows down. It stops on {Num0}. That is yours!', 'ahead', true); steps.clown = page('The wheel slows down. It touches {Num0}, and then it moves on to the clown.', 'behind');
  steps.ahead = {end: true}; steps.behind = {end: false};
  return steps;
}

// ---- a hunt -----------------------------------------------------------------------------------------
// Animals of the game's own hunts, with the pounds of meat one gives (GameDB HuntingAnimals; each has one pelt).
export const ANIMALS = {Deer: ['a deer', 20], Bison: ['a bison', 30], Elk: ['an elk', 20], Moose: ['a moose', 20], Pronghorn: ['a pronghorn', 20], BlackBear: ['a black bear', 30], GrizzlyBear: ['a grizzly bear', 30], Coyote: ['a coyote', 10], Fox: ['a fox', 10], Beaver: ['a beaver', 5], Rabbit: ['a rabbit', 5], Raccoon: ['a raccoon', 5], Squirrel: ['a squirrel', 5]};
// Where: '' is the hunting ground of the road they are on. It is always morning there (docs/FINDINGS.md, Minigames).
export const PLACES = {'': 'where they are', Desert: 'in the desert', Forest: 'in a forest', Prairies: 'on the prairie', Snow: 'in the snow'};
export const huntText = c => (ANIMALS[c.animal]?.[0] || '?') + (c.place ? ', ' + (PLACES[c.place] || '?') : '');
function hunt(c) {
  const [name, meat] = ANIMALS[c.animal], bring = 'They bring down ' + name;
  return {
    start: {page: `The hunt itself is played in the game: ${huntText(c)}.\nHow does it go this time?`, options: [{text: bring, next: c.keep ? 'carry' : 'hit'}, {text: 'They come back with nothing', next: 'miss'}]},
    carry: {bring: {Meat: meat, ItemPeltLarge: 1}, next: 'hit'}, hit: {end: true}, miss: {end: false},
  };
}

// ---- a car chase ------------------------------------------------------------------------------------
// Made in Unreal. The level sets how fast it is, how close the cars come and how many bumps the car takes.
export const LEVELS = {Easy: 'easy', Normal: 'normal', Hard: 'hard'};
const chase = c => ({
  start: {page: `The chase itself is played in the game: ${LEVELS[c.level]}.\nHow does it go this time?`, options: [{text: 'They get away', next: 'away'}, {text: 'They are caught', next: 'caught'}]},
  away: {end: true}, caught: {end: false},
});

// ask: the game is played in the real game only, and the Studio asks how it went. ask holds the words for both ways:
// [title in the editor, on a card, after the play-through]. made: made in Unreal, started by this function of BP_StudioGames.
// round: what one round is called in the editor. paid: can be played for money. luck: can be played for what the
// story gives, with the chance it sets. auto: which button to press when nobody plays (finish), otherwise the first.
export const GAMES = {
  slots: {name: 'Slot machine', round: 'a pull', paid: true, luck: true, build: slots},
  blackjack: {name: 'Blackjack', round: 'a hand', paid: true, build: blackjack, auto: (play, t) => t.options[1].text === 'Stay' && play.vars.You > 15 ? 1 : 0},
  wheel: {name: 'Big wheel', round: 'a spin', paid: true, luck: true, build: wheel, auto: (play, t, rand) => Math.floor(rand() * 3)},
  hunt: {name: 'Hunt', build: hunt, auto: (play, t, rand) => rand() < .6 ? 0 : 1, start: {animal: 'Deer', place: '', keep: true},
    ask: {won: ['When they bring something down', 'if they hit', 'brought down'], lost: ['When they come back with nothing', 'if they miss', 'nothing']}, note: 'The game’s own hunting: the best shot of the party goes, and it needs ammunition. The play-through only asks how it went.'},
  chase: {name: 'Car chase', build: chase, auto: (play, t, rand) => rand() < .6 ? 0 : 1, start: {level: 'Normal'}, made: c => 'PlayChase' + (Object.keys(LEVELS).indexOf(c.level) + 1),
    ask: {won: ['When they get away', 'if they get away', 'got away'], lost: ['When they are caught', 'if they are caught', 'caught']}, note: 'A game made for the Studio: the player steers a car through traffic with somebody behind them. The play-through only asks how it went.'},
};
// The settings a game starts with in the editor.
export const newGame = game => ({game, stake: GAMES[game].paid ? 5 : 0, percent: 50, ...GAMES[game].start});
export function gameProblem(c) {
  if (!isGame(c.game)) return 'Choose a minigame.';
  const g = GAMES[c.game], whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
  if (c.stake && !g.paid) return g.name + ' is not played for money.';
  if (c.stake && !whole(c.stake, STAKE.min, STAKE.max)) return `A minigame for money costs ${STAKE.min} to ${STAKE.max} whole dollars a round.`;
  if (g.paid && !g.luck && !c.stake) return g.name + ' is played for money: say what ' + g.round + ' costs.';
  if (g.luck && !c.stake && !whole(c.percent, 1, 99)) return 'Luck is 1 to 99 percent.';
  if (c.game === 'hunt' && !Object.hasOwn(ANIMALS, c.animal)) return 'Choose an animal to hunt.';
  if (c.game === 'hunt' && !Object.hasOwn(PLACES, c.place || '')) return 'Choose where they hunt.';
  if (c.game === 'chase' && !Object.hasOwn(LEVELS, c.level)) return 'Choose how hard the chase is.';
}
// One line for cards and lists.
export const gameText = c => !isGame(c.game) ? '?' : c.game === 'hunt' ? 'Hunt, ' + huntText(c) : c.game === 'chase' ? 'Car chase, ' + (LEVELS[c.level] || '?') : GAMES[c.game].name + ', ' + (c.stake ? '$' + c.stake + ' ' + GAMES[c.game].round : c.percent + '% luck');
export const isGame = kind => Object.hasOwn(GAMES, kind);
export const gameSteps = c => GAMES[c.game].build({...c, stake: c.stake || 0, percent: c.percent || 50});

// ---- playing one ------------------------------------------------------------------------------------
// begin(chance) -> play; turn(play, money, rand) goes on to the next page or the end:
//   {page: text, options: [{text, open, next}], win} or {end}. pick(play, option) takes a choice.
// play.net is what the player has won (or lost) so far, in dollars, play.items what they bring back.
export const begin = c => ({steps: gameSteps(c), at: 'start', vars: {}, net: 0, items: {}, pages: 0});
export function turn(play, money, rand = Math.random) {
  const value = v => Array.isArray(v) ? v[0] === 'Add' ? value(v[1]) + value(v[2]) : value(v[1]) - value(v[2]) : typeof v === 'string' ? play.vars[v.slice(1)] || 0 : v;
  for (let i = 0; i < 1000; i++) {
    const s = play.steps[play.at];
    if ('end' in s) return {end: s.end};
    if (s.page) {
      play.pages++;
      return {page: s.page.replace(/\{(\w+)\}/g, (_, k) => value(s.values[k])), win: !!s.win, options: s.options.map(o => ({...o, open: !o.money || money + play.net >= o.money}))};
    }
    if (s.roll) play.vars[s.roll] = s.from + Math.floor(rand() * (s.to - s.from + 1));
    if (s.set) play.vars[s.set] = value(s.to);
    if (s.take) play.net -= s.take;
    if (s.give) play.net += s.give;
    if (s.bring) for (const [k, n] of Object.entries(s.bring)) play.items[k] = (play.items[k] || 0) + n;
    play.at = s.when ? COMPARE[s.when[0]](value(s.when[1]), value(s.when[2])) ? s.yes : s.no : s.next;
  }
  throw Error('The game does not come to a page.');
}
export const pick = (play, option) => { play.at = option.next; };
// How a finished game goes into the play's step (scene-rules.mjs, apply).
export const ended = (play, t) => ({failed: !t.end, money: play.net, ...(Object.keys(play.items).length ? {items: play.items} : {})});
// Plays a whole game without a player: up to so many rounds, then the last choice (leaving).
export function finish(c, money, rand = Math.random, rounds = 5) {
  const play = begin(c);
  for (;;) {
    const t = turn(play, money, rand);
    if ('end' in t) return ended(play, t);
    const o = play.pages <= rounds && t.options[GAMES[c.game].auto?.(play, t, rand) || 0];
    pick(play, o?.open ? o : t.options.at(-1));
  }
}
if (typeof window !== 'undefined') window.tableGames = {GAMES, STAKE, ANIMALS, PLACES, LEVELS, isGame, newGame, begin, turn, pick, ended, finish};
