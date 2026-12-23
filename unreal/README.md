# Minigames made in Unreal

**State on 2026-12-23: `proof` was built and played in the test copy of the game.** It needs Unreal Engine 4.27, Visual Studio Build Tools 2022 with C++, and the .NET Framework 4.8 SDK (docs/FINDINGS.md, "Installing Unreal Engine 4.27").

- `OregonTrailGames/`: the Unreal 4.27 project. `work/unreal-games.mjs` copies it to `Documents/Unreal Projects/OregonTrailGames` and builds there. Change it here, not there.
- `OregonTrailGames/Source/StudioForge/`: an add-on for the editor that makes Blueprints from a text file, without windows and clicking.
- `games/*.json`: the games. `proof.json` is the smallest one: a page with a button that hands the story back.

```
node work/unreal-games.mjs proof
```

The steps are `sync`, `build`, `make` and `cook`; `--only make,cook` runs some of them. The result is in `cache/unreal-games/<game>/TheOregonTrail/Content`, ready for a pack. `node work/unreal-game-lab.mjs <staged trial> proof` puts it into a copy of a lab trial, before the first staged scene.

## The text file

- `play`: what the story calls (`blueprint`, `function`), and what the lab's probe presses (`page`, `button`).
- `standins`: empty copies of the game's own classes, with the names of the functions we call. They let the editor compile our Blueprints. They never go into a pack: in the game the real ones are used.
- `blueprints`: ours. Each has a `path`, a `parent`, and optionally `variables`, `functions`, a widget tree (`root`) and `graphs`.
- A widget has `class`, `name`, `set` (its properties, in the form Unreal writes them as text), `slot` (its place in its parent) and `children`.
- A graph has `nodes` and `links`. Kinds of nodes: `entry`, `event`, `custom`, `widgetEvent`, `call`, `get`, `set`, `cast`, `branch`, `self`. A link is `["node.pin", "node.pin"]`; `then` and `execute` are the white pins, `result` is what a cast gives. `pins` sets fixed values.
