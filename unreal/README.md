# Minigames made in Unreal

**State on 2026-12-23: the car chase is built, plays in the test copy of the game, and the story hears whether the player got away.** Building needs Unreal Engine 4.27, Visual Studio Build Tools 2022 with C++, and the .NET Framework 4.8 SDK (docs/FINDINGS.md, "Installing Unreal Engine 4.27"). Playing does not: the finished files go into the story's pack.

```
node work/unreal-games.mjs studio
```

This builds all games of the Studio into `cache/unreal-games/studio` (about half a minute). `unreal-minigames.mjs` puts them into the pack of every story that plays one. The finished files are not in the repository, so run this once on every computer that builds packs. Without them the Studio says so and stops.

| File | What it is |
|---|---|
| `games/studio.mjs` | The list of the games in the build, and the function that starts each: `PlayChase1` to `PlayChase3` of the Blueprint `BP_StudioGames` |
| `games/chase.mjs`, `games/chase-art.mjs` | The car chase: rules, page and levels, and its pictures, drawn pixel by pixel in code |
| `forge.mjs` | The short way to write rules and pages. Makes the nodes and links Unreal needs |
| `play.mjs` | Plays the same rules without Unreal, for tests. `node work/chase-test.mjs` plays 720 chases in a few seconds |
| `pixels.mjs` | Draws small pictures and writes them as PNG |
| `games/proof.json`, `games/won-lost.mjs` | Two test pages: a button that goes back to the story (`node work/unreal-game-lab.mjs <staged trial> proof`), and one button each for won and lost (`STUDIO_GAMES=won-lost node work/games-lab.mjs --demo=chase-demo`) |
| `OregonTrailGames/` | The Unreal 4.27 project. `work/unreal-games.mjs` copies it to `Documents/Unreal Projects/OregonTrailGames` and builds there. Change it here, not there |
| `OregonTrailGames/Source/StudioForge/` | An add-on for the editor. It makes Blueprints and pictures from a text file, without windows and clicking |
| `OregonTrailGames/Source/TOTSimulation/` | An empty stand-in with the names of the game's own class `OTGameMode`, so that our Blueprints compile. It never goes into a pack |

## Making another game

1. Write `games/<name>.mjs` like `chase.mjs`: `variables`, `functions` and `events` as rules, a page with `screen(…)`, and pictures. The rules are lists such as `['if', ['<', '$Fuel', 1], [['set', 'Over', true]]]`; the words are at the top of `forge.mjs`.
2. End with `backToStory(true)` or `backToStory(false)` in an event. The page keeps the variable `Story`.
3. Test the rules with `play.mjs` before opening Unreal: can a careful player win, does somebody who does nothing lose?
4. Add the page to `games/studio.mjs`, and the game to `GAMES` in `public/table-games.mjs` with `made` (which function starts it) and `ask` (the words for both ways). Then the editor, the play-through and the packs know it. For story scripts add its code in `story-import.mjs`.
5. Try it in the lab: `node work/games-lab.mjs --demo=chase-demo --gameplay=won,lost,won --look`. `--gameplay=keys` presses real keys. A new game needs somebody to play it: `story.driving` in `work/campaign-sim.lua` drives the car.

Good to know:
- A page is 1920 by 1080 points and is shown as large as the screen allows.
- A random number is made anew every time it is read, so put it into a variable first.
- `wait` works only in events, not in functions. A function that has to end the game sets a variable, and `Tick` does the rest.
- A function with the name of one of Unreal's own (`OnKeyDown`) replaces it and must `answer`.

## The text file for the add-on

`forge.mjs` writes it, so nobody has to. `work/unreal-games.mjs` leaves it in `cache/unreal-games/<game>/spec.json`.

- `standins`: empty copies of the game's own Blueprints, with the names of the functions we call. They never go into a pack: in the game the real ones are used.
- `textures`: `path` in the game and the PNG `file`.
- `blueprints`: ours. Each has a `path`, a `parent`, and optionally `variables`, `functions`, a widget tree (`root`), `defaults` (properties of the Blueprint itself) and `graphs`.
- A widget has `class`, `name`, `set` (its properties, in the form Unreal writes them as text), `slot` (its place in its parent) and `children`.
- A graph has `nodes` and `links`. Kinds of nodes: `entry`, `result`, `event`, `custom`, `widgetEvent`, `call`, `get`, `set`, `cast`, `branch`, `self`. A link is `["node.pin", "node.pin"]`; `then` and `execute` are the white pins, `result` is what a cast gives. `pins` sets fixed values.
