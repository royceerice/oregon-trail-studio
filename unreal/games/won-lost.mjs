// A test, not a game: a page with two buttons, "I won" and "I lost". It shows that the story hears which one it was.
import {blueprint, games, standins, widget, words, fill, color, STORY, backToStory} from '../forge.mjs';
const PAGE = '/Game/StudioGames/WBP_StudioWonLost';
const button = (name, text) => widget('Button', name, {}, [words(name + 'Words', text, 28, '#101010')], {Padding: '(Bottom=16)'});
export default () => ({
  standins,
  blueprints: [
    blueprint({
      path: PAGE, parent: 'UserWidget', variables: {Story: STORY},
      root: widget('CanvasPanel', 'Root', null, [
        fill(widget('Border', 'Back', {BrushColor: color('#1a1626')})),
        {...widget('VerticalBox', 'Page', null, [words('Title', 'Did it work out?', 44), button('WonButton', 'I won'), button('LostButton', 'I lost')]), slot: {LayoutData: '(Offsets=(Left=0,Top=0,Right=700,Bottom=400),Anchors=(Minimum=(X=0.5,Y=0.5),Maximum=(X=0.5,Y=0.5)),Alignment=(X=0.5,Y=0.5))'}},
      ]),
      events: [{widget: 'WonButton', steps: backToStory(true)}, {widget: 'LostButton', steps: backToStory(false)}],
    }),
    games({PlayChase1: {page: PAGE}, PlayChase2: {page: PAGE}, PlayChase3: {page: PAGE}}),
  ],
});
