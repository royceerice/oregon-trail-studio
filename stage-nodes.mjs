// Turns the stage of a scene (scene.stage, public/stage-rules.mjs) into nodes of the game's morning event: people
// come in, walk, change their pose, speak in bubbles, the camera moves, the picture fades. Every node has a form
// the game's own events use (E_General_01, E_General_17, E_Breakdown_00_NewDaily, E_Way_Camp_Rest).
//
// The steps play in order before the scene's page. What they leave on the stage stays behind the page and the page
// after a choice. People of the story (project.cast) are event characters: each keeps a local of its own,
// StudioActor<n>, and StudioStage is the group of all who came in, so clearing the stage is one step. A morning can
// only hold 32 people, travelers included (seen in the lab: the 29th stranger never came), so somebody who was on
// the stage before in the same morning is moved and shown again, not made anew. Travelers are p1 to p4, by their
// place in the party. A step for a traveler who is dead or away is passed over: the event would wait for somebody
// who never moves.
import {VIEWS, SOUNDS, EFFECTS, PROPS, PACES, ONCE, tenths, spot, propSpot, placeName, traveler, stepTime, bubbleTimes, bubbleStyle} from './public/stage-rules.mjs';
import {personIs} from './scene-effects.mjs';

export const STAGE_PAGE = 2000000000; // the scene's number while its steps play. Only the lab probe reads it.
export const staged = project => (project.scenes || []).some(s => s.stage?.length);
const next = id => id ? {Next: id} : {};

// project; sd: the event; node, str: as in campaign-story.mjs. Returns {play(scene, number, page), hide(then),
// tidy(then)}: the ids of the first nodes of a scene's steps, of clearing the stage, and of clearing it and
// letting the wagon go on.
export function stageCompiler({project, sd, node, str}) {
  const cast = project.cast || [], used = new Set((project.scenes || []).flatMap(s => (s.stage || []).map(d => d.who)));
  const actor = id => 'StudioActor' + (cast.findIndex(c => c.id === id) + 1);
  sd.Locals = {...sd.Locals, StudioStage: 0, StudioProps: 0, StudioSpot: 0}; // StudioProps: the number of the scene whose objects stand there
  for (const c of cast) if (used.has(c.id)) sd.Locals[actor(c.id)] = 0;
  const people = who => who === 'party' ? ['GroupAlive'] : traveler(who) ? '$StudioPerson' + traveler(who) : '$' + actor(who);
  const place = to => spot(to) ? placeName(spot(to)) : ''; // no place: a traveler's own
  const go = (d, to, then) => node('WalkTo', {Characters: people(d.who), AnimationWalk: 'Walk', AnimationIdle: 'Idle', Easing: 'Linear', Position: place(to), Speed: PACES[d.pace || ''][1], EasingParam: 20, Wait: d.wait !== false, ...next(then)});
  const visible = (who, on, then) => node('SetCharacterVisible', {Characters: who, Enabled: on, ...next(then)});

  function step(d, then) {
    const time = tenths(stepTime(d)), wait = d.wait !== false;
    const pause = id => wait && time ? node('Wait', {Type: 'RealSeconds', Data: time, ...next(id)}) : id;
    switch (d.do) {
      case 'enter': {
        const c = cast.find(x => x.id === d.who), a = actor(d.who), Position = place(d.from || d.at);
        const face = f => node('SetCharacterAnimation', {Characters: '$' + a, Animation: 'Idle', Facing: f, ...next(then)});
        const after = d.from ? go(d, d.at, d.face && wait ? face(d.face) : then) : face(d.face || 'Right');
        const known = node('SetLocal', {VariableName: 'StudioStage', Value: ['GroupAdd', '$StudioStage', '$' + a], Next: after});
        const fresh = node('AddEventNPCInstant', {Name: str(c.name), Visual: c.look, Position, VariableName: a, SpawnModel: true, Next: known});
        const again = node('SetCharacterMove', {Characters: '$' + a, Position, Duration: 0, Wait: true, Next: visible('$' + a, true, after)});
        return node('IfElse', {Condition: ['Greater', '$' + a, 0], SuccessNext: again, Next: fresh});
      }
      case 'exit': {
        const gone = visible(people(d.who), false, then);
        return d.to ? go(d, d.to, gone) : gone;
      }
      case 'walk': return go(d, d.to, then);
      case 'pose': return node('SetCharacterAnimation', {Characters: people(d.who), Animation: d.pose, Facing: d.face || 'Left', ...(ONCE.includes(d.pose) ? {OneShot: true, ...(wait ? {Wait: true} : {})} : {}), ...next(then)});
      case 'say': { // a long line is several bubbles, one after another
        for (const b of bubbleTimes(d).reverse()) {
          const long = tenths(b.time);
          then = node('DisplaySpeechBubble', {Text: [str(b.text), ['CharacterVisual', people(d.who)]], Type: 'Character', Style: bubbleStyle({...d, text: b.text}), Duration: long, Queue: false, ...next(wait ? node('Wait', {Type: 'RealSeconds', Data: long, ...next(then)}) : then)});
        }
        return then;
      }
      case 'camera': return node('SetCamera', {...(VIEWS[d.view].camera ? {Type: VIEWS[d.view].camera} : {}), Easing: 'EaseInOut', Duration: time, Wait: wait, ...next(then)});
      case 'fade': return node('SetUIState', {Type: 'FadeToBlack', Duration: time, Enabled: d.to === 'black', ...next(pause(then))});
      case 'shake': return node('SetCameraShake', {Type: d.how === 'hard' ? 'Heavy' : 'Light', Duration: time, ...next(then)});
      case 'effect': {
        const on = Characters => node('PlayCharacterVFX', {Characters, Effect: EFFECTS[d.effect][1], Delay: 0, ...next(then)});
        if (d.who) return on(people(d.who));
        // At a place: PlayVFX showed nothing in the lab. The game's own explosions (E_Way_CT_Gold) happen to a hidden tin can.
        const Position = place(d.at), again = node('SetCharacterMove', {Characters: '$StudioSpot', Position, Duration: 0, Wait: true, Next: on('$StudioSpot')});
        const fresh = node('AddEventNPCInstant', {Name: 'G_Nothing', Visual: 'Can_Damaged', Position, VariableName: 'StudioSpot', SpawnModel: true, Next: visible('$StudioSpot', false, on('$StudioSpot'))});
        return node('IfElse', {Condition: ['Greater', '$StudioSpot', 0], SuccessNext: again, Next: fresh});
      }
      // Not AddProp: that one lets the wagon drive on until it reaches the object (seen in the lab).
      case 'prop': return node('AddPropInstant', {Visual: PROPS[d.prop][1], Position: placeName(propSpot(d)), ...next(then)});
      case 'sound': return node(SOUNDS[d.sound][1], {Action: SOUNDS[d.sound][2], ...next(then)});
      case 'wait': return time ? node('Wait', {Type: 'RealSeconds', Data: time, ...next(then)}) : then;
    }
    throw Error('Unknown stage step ' + d.do);
  }

  const hide = then => node('IfElse', {Condition: ['Greater', '$StudioStage', 0], SuccessNext: visible('$StudioStage', false, then), ...next(then)});
  const placesOf = scene => [...new Set((scene.stage || []).filter(d => d.do === 'prop').map(d => placeName(propSpot(d))))];
  return {
    play(scene, number, page) {
      if (!scene.stage?.length) return page;
      let then = node('SetLocal', {VariableName: 'StudioCampaignScene', Value: number, Next: page});
      for (const d of [...scene.stage].reverse()) {
        const at = step(d, then), t = traveler(d.who);
        then = t && at !== then ? node('IfElse', {Condition: personIs(sd, t, 'here'), SuccessNext: at, Next: then}) : at;
      }
      if (placesOf(scene).length) then = node('SetLocal', {VariableName: 'StudioProps', Value: number, Next: then});
      return node('SetLocal', {VariableName: 'StudioCampaignScene', Value: STAGE_PAGE + number, Next: node('DisplayBlankPage', {Next: node('SetVisualState', {Type: 'Stopped', Next: then})})});
    },
    // before: [[scene, number]], the scenes a choice can come from. Their objects are taken away again.
    hide(then, before = []) {
      for (const [scene, number] of before) {
        const list = placesOf(scene); if (!list.length) continue;
        let gone = node('SetLocal', {VariableName: 'StudioProps', Value: 0, Next: then});
        for (const Position of list) gone = node('RemoveProp', {Position, Next: gone});
        then = node('IfElse', {Condition: ['Equal', '$StudioProps', number], SuccessNext: gone, Next: then});
      }
      return hide(then);
    },
    tidy: then => hide(node('SetCamera', {Easing: 'EaseInOut', Duration: 20, Wait: false, Next: node('SetCharacterMove', {Characters: ['GroupAlive'], Position: '', Duration: 0, Wait: false, Next: node('SetVisualState', {Type: 'TryMoving', ...next(then)})})})),
  };
}
