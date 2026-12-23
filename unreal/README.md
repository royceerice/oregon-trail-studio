# Minigames made in Unreal

**State on 2026-12-23: written, not run yet.** The add-on's code passes the compiler, but Epic's build tool stops until the .NET Framework SDK is installed (docs/FINDINGS.md, "Installing Unreal Engine 4.27").

- `OregonTrailGames/`: the Unreal 4.27 project. `work/unreal-games.mjs` copies it to `Documents/Unreal Projects/OregonTrailGames` and builds there. Change it here, not there.
- `OregonTrailGames/Source/StudioForge/`: an add-on for the editor that makes Blueprints from a text file, without windows and clicking.
- `games/*.json`: the games. `proof.json` is the smallest one: a page with a button that hands the story back.

```
node work/unreal-games.mjs proof
```

The steps are `sync`, `build`, `make` and `cook`; `--only make,cook` runs some of them. The result is in `cache/unreal-games/<game>/TheOregonTrail/Content`, ready for a pack.

## The text file

- `standins`: empty copies of the game's own classes, with the names of the functions we call. They let the editor compile our Blueprints. They never go into a pack: in the game the real ones are used.
- `blueprints`: ours. Each has a `path`, a `parent`, and optionally `variables`, `functions`, a widget tree (`root`) and `graphs`.
- A widget has `class`, `name`, `set` (its properties, in the form Unreal writes them as text), `slot` (its place in its parent) and `children`.
- A graph has `nodes` and `links`. Kinds of nodes: `entry`, `event`, `custom`, `widgetEvent`, `call`, `get`, `set`, `cast`, `branch`, `self`. A link is `["node.pin", "node.pin"]`; `then` and `execute` are the white pins, `result` is what a cast gives. `pins` sets fixed values.
