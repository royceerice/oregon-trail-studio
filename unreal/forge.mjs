// A short way to write the Blueprints of a minigame. It turns rules like
//   ['if', ['<', '$Fuel', 1], [['set', 'Over', true]]]
// into the nodes and links the add-on (OregonTrailGames/Source/StudioForge) understands. The format is in README.md.
//
// Values:  a number, true/false, 'text' for names and words, '$Variable' (also a widget by its name), '@Input' of the
//          event or function, or a list: ['+', a, b]. The words of OPS, or a call that only asks:
//          ['Class:Function', {Input: value}].
// Steps:   ['set', 'Variable', value]   ['if', condition, [steps], [otherwise]]   ['run', 'OwnFunction']
//          ['do', 'Class:Function', {self: value, Input: value}, answer => [steps]]   ['wait', seconds] (only in events)
//          ['answer', value] ends a function that answers something.
const M = 'KismetMathLibrary', AB = ['A', 'B'];
export const OPS = {
  '+': ['Add_FloatFloat', AB], '-': ['Subtract_FloatFloat', AB], '*': ['Multiply_FloatFloat', AB], '/': ['Divide_FloatFloat', AB], '%': ['Fmod', ['Dividend', 'Divisor'], 'Remainder'],
  '<': ['Less_FloatFloat', AB], '>': ['Greater_FloatFloat', AB], '<=': ['LessEqual_FloatFloat', AB], '>=': ['GreaterEqual_FloatFloat', AB],
  and: ['BooleanAND', AB], or: ['BooleanOR', AB], not: ['Not_PreBool', ['A']],
  min: ['FMin', AB], max: ['FMax', AB], abs: ['Abs', ['A']], sin: ['Sin', ['A']], floor: ['FFloor', ['A']], choose: ['SelectFloat', ['bPickA', 'A', 'B']],
  random: ['RandomFloatInRange', ['Min', 'Max']], randomWhole: ['RandomIntegerInRange', ['Min', 'Max']], float: ['Conv_IntToFloat', ['InInt']], xy: ['MakeVector2D', ['X', 'Y']],
  whole: ['FTrunc', ['A']], toward: ['FInterpTo_Constant', ['Current', 'Target', 'DeltaTime', 'InterpSpeed']],
};
const CLASSES = {
  KismetMathLibrary: '/Script/Engine.KismetMathLibrary', KismetSystemLibrary: '/Script/Engine.KismetSystemLibrary', KismetTextLibrary: '/Script/Engine.KismetTextLibrary', KismetInputLibrary: '/Script/Engine.KismetInputLibrary',
  GameplayStatics: '/Script/Engine.GameplayStatics', WidgetLayoutLibrary: '/Script/UMG.WidgetLayoutLibrary', CanvasPanelSlot: '/Script/UMG.CanvasPanelSlot', WidgetBlueprintLibrary: '/Script/UMG.WidgetBlueprintLibrary', Widget: '/Script/UMG.Widget', UserWidget: '/Script/UMG.UserWidget', Image: '/Script/UMG.Image', TextBlock: '/Script/UMG.TextBlock', ProgressBar: '/Script/UMG.ProgressBar',
};
export const EVENT_BASE = '/Game/Blueprints/Events/BP_EventBase', GAME_MODE = '/Script/TOTSimulation.OTGameMode';
export const classOf = path => path.startsWith('/Script/') ? path : path + '.' + path.split('/').pop() + '_C';
const classPath = name => CLASSES[name] || classOf(name);

// One graph. parts: [{event, class, steps} | {widget, on, steps}] for the event graph, or the steps of one function.
export function graph(name, parts) {
  const nodes = [], links = []; let n = 0, start = '';
  const add = (kind, data) => { const id = kind + ++n; nodes.push({id, kind, ...data}); return id; };
  const node = id => nodes.find(x => x.id === id);
  // Puts a value into an input of a node: written into it, or linked from the node that gives it.
  function feed(id, pin, v) {
    const from = value(v);
    if ('fixed' in from) (node(id).pins ||= {})[pin] = from.fixed; else links.push([from.pin, id + '.' + pin]);
  }
  function call(what, inputs, extra = {}) {
    const [c, f] = what.includes(':') ? what.split(':') : ['', what], id = add('call', {...(c ? {class: classPath(c)} : {}), function: f, ...extra});
    for (const [pin, v] of Object.entries(inputs || {})) feed(id, pin, v);
    return id;
  }
  function value(v) {
    if (typeof v === 'number' || typeof v === 'boolean') return {fixed: String(v)};
    if (typeof v === 'string') {
      if (v === '$self') return {pin: add('self') + '.self'};
      if (v[0] === '$') return {pin: add('get', {variable: v.slice(1)}) + '.' + v.slice(1)};
      if (v[0] === '@') return {pin: start + '.' + v.slice(1)};
      return {fixed: v};
    }
    if (v.pin) return v;
    const [op, ...rest] = v;
    if (op.includes(':')) return {pin: call(op, rest[0]) + '.' + (rest[1] || 'ReturnValue')};
    const [f, inputs, out] = OPS[op] || (() => { throw Error('Unknown word ' + op); })();
    if (rest.length !== inputs.length) throw Error(op + ' takes ' + inputs.length + ' values');
    return {pin: call(M + ':' + f, Object.fromEntries(inputs.map((p, i) => [p, rest[i]]))) + '.' + (out || 'ReturnValue')};
  }
  // Runs the steps after the open ends (white pins) and returns the ends that are open then.
  function steps(list, ends) {
    const go = (id, pin = 'then') => { for (const e of ends) links.push([e, id + '.execute']); ends = [id + '.' + pin]; };
    for (const s of list) {
      const [what, a, b, c] = s;
      if (what === 'set') { const id = add('set', {variable: a}); feed(id, a, b); go(id); }
      else if (what === 'run') go(call(a));
      else if (what === 'do') { const id = call(a, b); go(id); if (c) ends = steps(c({pin: id + '.ReturnValue'}), ends); }
      else if (what === 'wait') go(call('KismetSystemLibrary:Delay', {Duration: a}));
      else if (what === 'cast') { const id = add('cast', {class: classPath(b)}); feed(id, 'Object', a); go(id); ends = steps(c({pin: id + '.result'}), ends); }
      else if (what === 'tell') { const id = add('set', {class: classPath(a), variable: b[0]}); feed(id, 'self', b[1]); feed(id, b[0], b[2]); go(id); }
      else if (what === 'answer') { const id = add('result', {}); feed(id, 'ReturnValue', a); for (const e of ends) links.push([e, id + '.execute']); ends = []; }
      else if (what === 'if') {
        const id = add('branch', {}); feed(id, 'Condition', a); for (const e of ends) links.push([e, id + '.execute']);
        ends = [...steps(b, [id + '.then']), ...steps(c || [], [id + '.else'])];
      } else throw Error('Unknown step ' + what);
    }
    return ends;
  }
  for (const p of Array.isArray(parts[0]) ? [{steps: parts}] : parts) {
    start = p.event ? add('event', {name: p.event, class: classPath(p.class || 'UserWidget')}) : p.widget ? add('widgetEvent', {widget: p.widget, event: p.on || 'OnClicked'}) : add('entry');
    steps(p.steps, [start + '.then']);
  }
  return {name, nodes, links};
}
const TYPES = {number: 'float', boolean: 'bool', string: 'name'};
// variables: name -> first value, or {type, class, value}. functions: name -> steps. events: the parts of the event graph.
export function blueprint({path, parent, variables = {}, functions = {}, events = [], root, defaults}) {
  return {
    path, parent: classPath(parent), ...(root ? {root} : {}), ...(defaults ? {defaults} : {}),
    variables: Object.entries(variables).map(([name, v]) => typeof v === 'object' ? {name, ...v, ...(v.class ? {class: classPath(v.class)} : {})} : {name, type: TYPES[typeof v], value: String(v)}),
    functions: Object.keys(functions),
    graphs: [...(events.length ? [graph('EventGraph', events)] : []), ...Object.entries(functions).map(([name, s]) => graph(name, s))],
  };
}

// ---- widgets ----------------------------------------------------------------------------------------
export const widget = (kind, name, set, children, slot) => ({class: '/Script/UMG.' + kind, name, ...(set ? {set} : {}), ...(slot ? {slot} : {}), ...(children ? {children} : {})});
// at: a place on a canvas, in points of a page of 1920 by 1080. fill: all of it.
export const at = (w, x, y, width, height, z = 0) => ({...w, slot: {LayoutData: `(Offsets=(Left=${x},Top=${y},Right=${width},Bottom=${height}))`, ZOrder: String(z)}});
export const color = (hex, a = 1) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return `(R=${c[0].toFixed(4)},G=${c[1].toFixed(4)},B=${c[2].toFixed(4)},A=${a})`; };
export const words = (name, text, size, hex = '#ffffff', more = {}) => widget('TextBlock', name, {Text: text, Font: `(Size=${size})`, ColorAndOpacity: `(SpecifiedColor=${color(hex)})`, Justification: 'Center', ...more});
export const picture = (name, texture, width, height, more = {}) => widget('Image', name, {Brush: `(ImageSize=(X=${width},Y=${height}),ResourceObject=Texture2D'"${texture}.${texture.split('/').pop()}"')`, ...more});
export const fill = w => ({...w, slot: {LayoutData: '(Offsets=(Left=0,Top=0,Right=0,Bottom=0),Anchors=(Minimum=(X=0,Y=0),Maximum=(X=1,Y=1)))'}});

// ---- what every game shares ---------------------------------------------------------------------------
export const standins = [{path: EVENT_BASE, parent: '/Script/Engine.Actor', functions: ['EventStart', 'EventEnd', 'EventContinue']}];
export const STUDIO_GAMES = '/Game/Blueprints/Events/BP_StudioGames';
// The Blueprint a story's morning event names. One function for each way to start a game: name -> {page, before}, where
// before gives numbers to the page's variables.
export function games(starts) {
  return blueprint({path: STUDIO_GAMES, parent: EVENT_BASE, functions: Object.fromEntries(Object.entries(starts).map(([name, {page, before = {}}]) => [name, [
    ['do', 'WidgetBlueprintLibrary:Create', {WidgetType: classOf(page)}, any => [['cast', any, page, made => [
      ['tell', page, ['Story', made, '$self']], ...Object.entries(before).map(([k, v]) => ['tell', page, [k, made, v]]),
      ['do', 'UserWidget:AddToViewport', {self: made, ZOrder: 500}],
    ]]]],
  ]]))});
}
// A page of 1920 by 1080 points, as large as the screen allows, with dark borders where it does not fit.
export const screen = (name, children, back = '#0c0a10') => widget('CanvasPanel', 'Root', null, [
  fill(widget('Border', 'Back', {BrushColor: color(back)})),
  fill(widget('ScaleBox', 'Fit', {Stretch: 'ScaleToFit'}, [widget('SizeBox', 'Size', {bOverride_WidthOverride: 'True', WidthOverride: '1920', bOverride_HeightOverride: 'True', HeightOverride: '1080'}, [widget('CanvasPanel', name, {Clipping: 'ClipToBounds'}, children)])])),
]);
// The way back into the story, as steps of an event (they wait): the page stays up and covers a menu with two answers,
// which comes after EventContinue. SetMenuOption picks one of them, as the game's own buttons do. 0 is won, 1 is lost.
export const STORY = {type: 'object', class: EVENT_BASE};
export const backToStory = won => [
  ['do', EVENT_BASE + ':EventContinue', {self: '$Story'}], ['wait', .5],
  ['cast', ['GameplayStatics:GetGameMode', {}], GAME_MODE, mode => [['do', GAME_MODE + ':SetMenuOption', {self: mode, Option: won ? 0 : 1}]]],
  ['wait', .3], ['do', 'Widget:RemoveFromParent'],
];
