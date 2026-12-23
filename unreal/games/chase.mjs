// The car chase: a red car on a road to the left, slower traffic ahead, and the police behind. The player steers up and
// down. Every bump lets the police come closer; at the last one they are caught (lost). At the end of the road they got
// away (won). The rules below are data: forge.mjs makes Blueprints of them, and unreal/play.mjs plays them for tests.
import {blueprint, widget, at, words, picture, color, screen, STORY, backToStory} from '../forge.mjs';
import * as art from './chase-art.mjs';
export const PAGE = '/Game/StudioGames/WBP_StudioChase', TEXTURES = '/Game/StudioGames/Chase/T_StudioChase_';
export const LEVELS = [ // how fast they come up to the others, seconds, bumps until it is over, room between two rows, and how often two come side by side
  {fast: 620, long: 30, bumps: 4, room: [1150, 1600], pairs: .2},
  {fast: 880, long: 35, bumps: 3, room: [1060, 1450], pairs: .4},
  {fast: 1120, long: 40, bumps: 3, room: [1060, 1400], pairs: .55},
];
export const CARS = [['Yellow', art.sedan('#d8b04a', '#a37f2c', '#f0d27a')], ['Truck', art.truck()], ['Pickup', art.pickup()], ['Camper', art.camper()], ['Grey', art.sedan('#8f9aa6', '#646e7a', '#b9c2cb')], ['Green', art.sedan('#6b8a4e', '#4a6236', '#93b071')]];
const Z = 4, HERO = art.hero(), POLICE = [art.police(true), art.police(false)], THEIRS = 900; // the speed of the others
export const LANES = [624, 736, 848, 960], TOP = 616, BOTTOM = 968, HERE = 1190; // where the wheels are, and how far to the right the player is

const all = f => CARS.flatMap((c, i) => f(i, c)), put = (name, x, y) => ['do', 'Widget:SetRenderTranslation', {self: '$' + name, Translation: ['xy', x, y]}];
const see = (name, much) => ['do', 'Widget:SetRenderOpacity', {self: '$' + name, InOpacity: much}], show = (name, on) => ['do', 'Widget:SetVisibility', {self: '$' + name, InVisibility: on ? 'SelfHitTestInvisible' : 'Collapsed'}];
const front = (name, y) => ['do', 'CanvasPanelSlot:SetZOrder', {self: ['WidgetLayoutLibrary:SlotAsCanvasSlot', {Widget: '$' + name}], InZOrder: ['whole', ['/', y, 8]]}];
const byLevel = pick => ['choose', ['<', '$Level', 1.5], pick(LEVELS[0]), ['choose', ['<', '$Level', 2.5], pick(LEVELS[1]), pick(LEVELS[2])]], is = n => ['and', ['>', '$Phase', n - .5], ['<', '$Phase', n + .5]];
const key = (...names) => names.map(n => ['KismetInputLibrary:EqualEqual_KeyKey', {A: ['KismetInputLibrary:GetKey', {Input: '@InKeyEvent'}], B: n}]).reduce((a, b) => ['or', a, b]);
const UP = key('Up', 'W', 'Gamepad_DPad_Up', 'Gamepad_LeftStick_Up'), DOWN = key('Down', 'S', 'Gamepad_DPad_Down', 'Gamepad_LeftStick_Down'), GO = key('Enter', 'SpaceBar', 'Gamepad_FaceButton_Bottom', 'Virtual_Accept');
const handled = ['answer', ['WidgetBlueprintLibrary:Handled', {}]];

// Phase: 0 before the start, 1 on the road, 2 it is over. X0, Y0 … are the others.
export const variables = {
  Level: 2, Phase: 0, Won: false, Up: false, Down: false, Leaving: false, Left: false, Dt: 0, Time: 0, After: 0, Y: LANES[2], VY: 0, Pace: 1, Near: 0, Hurt: 0, Hits: 0, Way: 0, Scroll: 0, PoliceX: 2200, PoliceY: LANES[2],
  Fast: 700, Long: 30, Most: 3, RoomA: 1000, RoomB: 1400, Pairs: .3, Front: -300, Lane: 0, Next: 0, Twice: false,
  ...Object.fromEntries(all(i => [['X' + i, -9000], ['Y' + i, LANES[0]]])),
};
export const functions = {
  Begin: [['if', is(0), [
    ['set', 'Fast', byLevel(l => l.fast)], ['set', 'Long', byLevel(l => l.long)], ['set', 'Most', byLevel(l => l.bumps)], ['set', 'RoomA', byLevel(l => l.room[0])], ['set', 'RoomB', byLevel(l => l.room[1])], ['set', 'Pairs', byLevel(l => l.pairs)],
    ['set', 'Phase', 1], show('Intro', false), ...all(i => [['run', 'Place'], ['set', 'X' + i, '$Next'], ['set', 'Y' + i, ['+', LANES[0], ['*', '$Lane', 112]]], front('Car' + i, '$Y' + i)]),
  ]]],
  // Where the next of the others comes from: Next and Lane, more often than not the lane the player is in. Sometimes it comes beside the last one, never a third.
  Place: [['if', ['and', '$Twice', ['and', ['<', '$Front', -400], ['<', ['random', 0, 1], '$Pairs']]], [
    ['set', 'Next', ['-', '$Front', ['random', 0, 60]]], ['set', 'Lane', ['%', ['+', '$Lane', ['float', ['randomWhole', 1, 3]]], 4]], ['set', 'Twice', false],
  ], [
    ['set', 'Next', ['min', -400, ['-', '$Front', ['random', '$RoomA', '$RoomB']]]], ['set', 'Lane', ['choose', ['<', ['random', 0, 1], .55], ['floor', ['/', ['-', '$Y', 568], 112]], ['float', ['randomWhole', 0, 3]]]], ['set', 'Twice', true], ['set', 'Front', '$Next'],
  ]]],
  Drive: [
    ['set', 'Time', ['+', '$Time', '$Dt']], ['set', 'Hurt', ['max', 0, ['-', '$Hurt', '$Dt']]],
    ['set', 'Pace', ['toward', '$Pace', ['choose', ['and', is(2), ['not', '$Won']], 0, 1], '$Dt', .7]],
    ['set', 'VY', ['toward', '$VY', ['*', ['choose', is(1), 520, 0], ['-', ['choose', '$Down', 1, 0], ['choose', '$Up', 1, 0]]], '$Dt', 3600]],
    ['set', 'Y', ['min', BOTTOM, ['max', TOP, ['+', '$Y', ['*', '$VY', '$Dt']]]]],
    ['set', 'Scroll', ['+', '$Scroll', ['*', ['*', ['+', '$Fast', THEIRS], '$Pace'], '$Dt']]], ['set', 'Near', ['-', ['*', ['+', '$Fast', THEIRS], '$Pace'], THEIRS]],
    ['set', 'PoliceX', ['toward', '$PoliceX', ['choose', is(0), 2200, ['choose', is(1), ['-', 1830, ['*', '$Hits', ['/', 330, '$Most']]], ['choose', '$Won', 2500, 1470]]], '$Dt', 300]],
    ['set', 'PoliceY', ['toward', '$PoliceY', '$Y', '$Dt', 170]],
    ['if', is(1), [['set', 'Way', ['+', '$Way', ['/', ['*', '$Dt', '$Pace'], '$Long']]], ['if', ['>=', '$Way', 1], [['set', 'Won', true], ['run', 'Over']]]], [['set', 'After', ['+', '$After', '$Dt']]]],
  ],
  Traffic: [['set', 'Front', ['+', '$Front', ['*', '$Near', '$Dt']]], ...all((i, [, im]) => [
    ['set', 'X' + i, ['+', '$X' + i, ['*', '$Near', '$Dt']]],
    ['if', ['and', is(1), ['>', '$X' + i, 2250]], [['run', 'Place'], ['set', 'X' + i, '$Next'], ['set', 'Y' + i, ['+', LANES[0], ['*', '$Lane', 112]]], front('Car' + i, '$Y' + i)]],
    ['if', ['and', ['<', ['abs', ['-', '$X' + i, HERE]], (im.width + HERO.width) * Z / 2 - 14], ['<', ['abs', ['-', '$Y' + i, '$Y']], 62]], [
      // Somebody in front is pushed ahead, never driven through. It counts once in a while, not all the time.
      ['if', ['<', '$X' + i, HERE - 130], [['set', 'X' + i, HERE - (im.width + HERO.width) * Z / 2 + 14]]], ['if', ['and', is(1), ['<=', '$Hurt', 0]], [['run', 'Bump']]],
    ]],
  ])],
  Bump: [['set', 'Hits', ['+', '$Hits', 1]], ['set', 'Hurt', 1.8], ['set', 'Pace', .45], ['if', ['>=', ['+', '$Hits', .5], '$Most'], [['set', 'Won', false], ['run', 'Over']]]],
  Over: [
    ['set', 'Phase', 2], ['set', 'After', 0], ['set', 'Up', false], ['set', 'Down', false],
    ['if', '$Won', [show('Caught', false), ...all(i => [['if', ['<', '$X' + i, -200], [['set', 'X' + i, -99999]]]])], [show('Away', false)]], show('End', true),
  ],
  Draw: [
    put('Hills', ['-', ['%', ['*', '$Scroll', .05], 1920], 1920], 0), put('Road', ['-', ['%', '$Scroll', art.TILE * Z], art.TILE * Z], 0),
    put('CactusA', ['-', ['%', '$Scroll', 2900], 300], 0), put('CactusB', ['-', ['%', ['+', '$Scroll', 1500], 4300], 300], 0), put('Sign', ['-', ['%', ['+', '$Scroll', 900], 7100], 300], 0),
    put('Hero', HERE - HERO.width * Z / 2, ['+', ['-', '$Y', HERO.height * Z], ['*', ['sin', ['*', '$Time', 24]], 2]]), ['do', 'Widget:SetRenderTransformAngle', {self: '$Hero', Angle: ['*', '$VY', -.007]}], front('Hero', '$Y'),
    see('Hero', ['choose', ['and', ['>', '$Hurt', 0], ['>', ['sin', ['*', '$Time', 32]], 0]], .35, 1]),
    put('Smoke', ['+', HERE + HERO.width * Z / 2 - 10, ['*', ['sin', ['*', '$Time', 9]], 14]], ['-', '$Y', 100]), see('Smoke', ['min', 1, '$Hurt']),
    ...['PoliceA', 'PoliceB'].flatMap((n, i) => [put(n, '$PoliceX', ['+', ['-', '$PoliceY', HERO.height * Z], ['*', ['sin', ['*', '$Time', 21]], 2]]), front(n, '$PoliceY'), see(n, ['choose', ['>', ['sin', ['*', '$Time', 15]], 0], i, 1 - i])]),
    ...all((i, [, im]) => [put('Car' + i, ['-', '$X' + i, im.width * Z / 2], ['-', '$Y' + i, im.height * Z])]),
    ['do', 'Widget:SetRenderScale', {self: '$Bar', Scale: ['xy', ['max', .001, ['min', 1, '$Way']], 1]}],
    see('Warning', ['choose', ['and', is(1), ['and', ['>', ['+', '$Hits', 1.5], '$Most'], ['>', ['sin', ['*', '$Time', 7]], -.4]]], 1, 0]),
  ],
  Go: [['if', is(0), [['run', 'Begin']], [['if', ['and', is(2), ['>', '$After', .8]], [['set', 'Leaving', true]]]]]],
  // The page has the keyboard and the controller while it is up, and keeps every key to itself.
  OnKeyDown: [['if', UP, [['set', 'Up', true]], [['if', DOWN, [['set', 'Down', true]], [['if', GO, [['run', 'Go']]]]]]], handled],
  OnKeyUp: [['if', UP, [['set', 'Up', false]], [['if', DOWN, [['set', 'Down', false]]]]], handled],
};
export const events = [
  {event: 'Tick', steps: [
    ['set', 'Dt', ['min', '@InDeltaTime', .05]], ['run', 'Drive'], ['run', 'Traffic'], ['run', 'Draw'], ['do', 'Widget:SetKeyboardFocus', {}],
    ['if', ['and', '$Leaving', ['not', '$Left']], [['set', 'Left', true], ['if', '$Won', backToStory(true), backToStory(false)]]],
  ]},
  {widget: 'DriveButton', steps: [['run', 'Go']]}, {widget: 'EndButton', steps: [['run', 'Go']]},
  ...['Up', 'Down'].flatMap(w => [{widget: w + 'Button', on: 'OnPressed', steps: [['set', w, true]]}, {widget: w + 'Button', on: 'OnReleased', steps: [['set', w, false]]}]),
];

const pictures = {Sky: art.sky(), Hills: art.hills(), Road: art.road(), Cactus: art.cactus(), Sign: art.sign(), Hero: HERO, PoliceA: POLICE[0], PoliceB: POLICE[1], Smoke: art.smoke(), Up: art.arrow(true), Down: art.arrow(false), ...Object.fromEntries(CARS)};
const img = (name, of, x = 0, y = 0, z = 0, more) => at(picture(name, TEXTURES + of, pictures[of].width * Z, pictures[of].height * Z, more), x, y, pictures[of].width * Z, pictures[of].height * Z, z);
const plain = (name, hex, x, y, w, h, z, more) => at(widget('Image', name, {ColorAndOpacity: color(hex), ...more}), x, y, w, h, z);
const button = (name, text) => widget('Button', name, {IsFocusable: 'False', BackgroundColor: color('#f2c14e')}, [{...words(name + 'Words', text, 34, '#241a10'), slot: {Padding: '(Left=54,Top=12,Right=54,Bottom=12)'}}], {HorizontalAlignment: 'HAlign_Center', Padding: '(Top=26)'});
const panel = (name, x, y, w, h, set, children) => at(widget('Border', name, {BrushColor: color('#1c1420', .92), Padding: '(Left=50,Top=36,Right=50,Bottom=36)', HorizontalAlignment: 'HAlign_Fill', VerticalAlignment: 'VAlign_Center', ...set}, [widget('VerticalBox', name + 'Box', null, children)]), x, y, w, h, 400);
const line = (name, text, size, hex) => ({...words(name, text, size, hex, {AutoWrapText: 'True'}), slot: {Padding: '(Bottom=12)'}});
const steer = (w, y) => at(widget('Button', w + 'Button', {IsFocusable: 'False', BackgroundColor: color('#1c1420', .55)}, [picture(w + 'Arrow', TEXTURES + w, 96, 96)]), 40, y, 150, 130, 300);
export const page = () => blueprint({
  path: PAGE, parent: 'UserWidget', variables: {Story: STORY, ...variables}, functions, events, defaults: {bIsFocusable: 'True'},
  root: screen('World', [
    img('SkyPicture', 'Sky'), img('Hills', 'Hills', 0, 208, 1), img('Road', 'Road', 0, 424, 2), img('CactusA', 'Cactus', 0, 352, 3), img('CactusB', 'Cactus', 0, 352, 3), img('Sign', 'Sign', 0, 344, 3),
    img('Hero', 'Hero', 0, 0, 100), img('PoliceA', 'PoliceA', 0, 0, 90), img('PoliceB', 'PoliceB', 0, 0, 90), img('Smoke', 'Smoke', 0, 0, 200), ...CARS.map(([n], i) => img('Car' + i, n, 0, 0, 80)),
    plain('BarBack', '#1c1420', 504, 44, 912, 30, 300), plain('Bar', '#f2c14e', 510, 50, 900, 18, 301, {RenderTransformPivot: '(X=0,Y=0.5)'}),
    at(words('Warning', 'They are right behind you!', 34, '#ffd9c9'), 460, 90, 1000, 60, 301), steer('Up', 760), steer('Down', 910),
    panel('Intro', 460, 240, 1000, 480, {}, [line('Title', 'CAR CHASE', 58, '#f2c14e'), line('What', 'Stay out of the traffic until the bar is full. Every bump lets them come closer.', 30), line('How', 'Up and down: arrow keys, W and S, the stick, or the two arrows on the screen.', 26, '#cfc4d6'), button('DriveButton', 'Drive')]),
    panel('End', 560, 300, 800, 360, {Visibility: 'Collapsed'}, [line('Away', 'You got away.', 54, '#f2c14e'), line('Caught', 'They caught you.', 54, '#ff9a86'), button('EndButton', 'Continue')]),
  ]),
});
// out: where the pictures are written for Unreal to read.
export const textures = write => Object.entries(pictures).map(([name, im]) => ({path: TEXTURES + name, file: write(name + '.png', im.png())}));
