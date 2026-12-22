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
// steps: name -> one of
//   {set: variable, to: value, next}            {roll: variable, from, to, next}      a whole number, both included
//   {take: dollars, next}  {give: dollars, next}
//   {when: [compare, value, value], yes, no}    compare as in COMPARE
//   {page: text, values: {Num0: value}, options: [{text, money, next}], win}
//       money: only open to players with that many dollars; win: the game's sound for a success plays before it
//   {end: true | false}                         whether it worked out
// value: a number, '$variable' or ['Add' | 'Sub', value, value]. Variables start at 0 in every game.
const COMPARE = {Equal: (a, b) => a === b, Greater: (a, b) => a > b, GreaterOrEqual: (a, b) => a >= b, Less: (a, b) => a < b, LessOrEqual: (a, b) => a <= b};
export const STAKE = {min: 1, max: 100};
const dollars = n => '$' + n;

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
    const pull = text => ({text, money: stake, next: 'pull'}), leave = {text: 'Walk away', next: 'leave'};
    const tally = 'Paid in so far: ${Num0}. Paid out: ${Num1}.', values = {Num0: '$In', Num1: '$Out'};
    steps.start = {page: pays.map(p => `${p.name} pay ${dollars(p.times * stake)}.`).join(' ') + `\nOne pull costs ${dollars(stake)}.`, options: [pull('Pull the handle'), leave]};
    steps.pull = {take: stake, next: 'paid'};
    steps.paid = {set: 'In', to: ['Add', '$In', stake], next: 'spin'};
    steps.spin = {roll: 'Roll', from: 1, to: 100, next: 'row1'};
    pays.forEach((p, i) => {
      steps['row' + (i + 1)] = {when: ['LessOrEqual', '$Roll', p.upTo], yes: 'win' + (i + 1), no: i + 1 < pays.length ? 'row' + (i + 2) : 'blank'};
      steps['win' + (i + 1)] = {give: p.times * stake, next: 'won' + (i + 1)};
      steps['won' + (i + 1)] = {set: 'Out', to: ['Add', '$Out', p.times * stake], next: 'show' + (i + 1)};
      steps['show' + (i + 1)] = {page: `${p.face}\n${p.name}! The machine pays ${dollars(p.times * stake)}.\n${tally}`, values, win: true, options: [pull('Pull again, ' + dollars(stake)), leave]};
    });
    lost((face, name) => { steps[name] = {page: `${face}\nNothing.\n${tally}`, values, options: [pull('Pull again, ' + dollars(stake)), leave]}; });
    steps.leave = {when: ['Greater', '$Out', '$In'], yes: 'ahead', no: 'behind'};
    steps.ahead = {end: true}; steps.behind = {end: false};
    return steps;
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

// round: what one round is called in the editor.
export const GAMES = {slots: {name: 'Slot machine', round: 'a pull', build: slots}};
export const isGame = kind => Object.hasOwn(GAMES, kind);
export const gameSteps = c => GAMES[c.game].build({stake: c.stake || 0, percent: c.percent || 50});

// ---- playing one ------------------------------------------------------------------------------------
// begin(chance) -> play; turn(play, money, rand) goes on to the next page or the end:
//   {page: text, options: [{text, open, next}], win} or {end}. pick(play, option) takes a choice.
// play.net is what the player has won (or lost) so far, in dollars.
export const begin = c => ({steps: gameSteps(c), at: 'start', vars: {}, net: 0, pages: 0});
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
    play.at = s.when ? COMPARE[s.when[0]](value(s.when[1]), value(s.when[2])) ? s.yes : s.no : s.next;
  }
  throw Error('The game does not come to a page.');
}
export const pick = (play, option) => { play.at = option.next; };
// Plays a whole game without a player: up to so many rounds, then the last choice (leaving).
export function finish(c, money, rand = Math.random, rounds = 5) {
  const play = begin(c);
  for (;;) {
    const t = turn(play, money, rand);
    if ('end' in t) return {failed: !t.end, money: play.net};
    pick(play, play.pages <= rounds && t.options[0].open ? t.options[0] : t.options.at(-1));
  }
}
if (typeof window !== 'undefined') window.tableGames = {GAMES, STAKE, isGame, gameSteps, begin, turn, pick, finish};
