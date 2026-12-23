# Claude progress: native graphical maps

## What the owner wants (2026-12-21, read this first)

"I want to make sure that I can make my own stories or recreate stories in the same Oregon Trail kind of style but with its own changes for each story like theme, items, addons, minigames, etc."

Stories to recreate: Blow, Fear and Loathing in Las Vegas, National Lampoon's Vegas Vacation, Beavis and Butt-Head travel America, and EuroTrip. Added the same day: stories in the style of Mad Max, Supernatural (the TV show) and Road 96 (the game). Added on 2026-12-22: Jay and Silent Bob, and Harold & Kumar. All of them have a full script now, and eight more by Codex (session 20).

**The owner's order (2026-12-22): Codex is no longer used, Claude does everything. First bring all 18 stories to 200 scenes each. Then play Next of Kin for Hire in the game, but ask the owner before starting that.** Both are done: the owner said yes on 2026-12-22, and it was played on 2026-12-23.

The plan, its order and who does what are in [docs/GAMEPLAN.md](docs/GAMEPLAN.md). Steps 1 to 4 are built: choices that matter (session 9), places (13), items, and minigames (19). **On 2026-12-23 the owner asked for a visual scene editor like Ren'Py's, and to focus on minigames made in Unreal. The editor is built (session 22), Unreal Engine 4.27 is installed, and the first action game, a car chase, is played in the test copy and changes the story (session 23). Next: more games and other looks for the chase (docs/GAMEPLAN.md, step 4).** What is already known, ruled out or still open is in [docs/FINDINGS.md](docs/FINDINGS.md): read it before investigating, and add to it every time something is settled.

The assignment was custom town markers, road geometry, backgrounds, and the animated wagon following
user-designed roads on the in-game leg map, built on the native branch system.

## Status (2026-12-21, second session)

All four goals work and pass headlessly in the isolated lab, from editor to pack to running game:

| Goal | State |
|---|---|
| Town pins in the right place, order and labels | Done in session 1. Codex integrated it into `packProfile` and the editor. |
| Backgrounds | Done. Roads are painted into `T_Map_LegS01_Background`, and an optional uploaded background is supported. |
| **Custom marker art** | **New.** Any uploaded image becomes a real pin sprite. The game loads it and draws it at its own size. |
| **Curved roads with the wagon following them** | **New.** Each road into a custom town can bend (a quadratic curve). The game's own tween moves the wagon along that curve. |

Pixels have still never been rendered (the lab runs with NullRHI, which draws nothing). Every check works at the widget and tween level.

The handoff line "Do not claim custom graphical pins … verified" in `CLAUDE_HANDOFF.md` is Codex's to update. It can now say: custom pins are verified at widget level and headlessly, not on screen.

## Files changed this session

| File | Change |
|---|---|
| `map-marker.mjs` (new) | Generates marker art. For each town with `nativeMap.towns[id].art`, it builds a Texture2D package `Content/Studio/Map/T_StudioMarker_<key>` and a PaperSprite `S_StudioMarker_<key>` (both cloned from the Fort Kearny pin). It also appends a `DT_LegLocationVisuals` row `Studio<key>`, copied from `Leg1_FortKearny` with the new Image path, keeping every stock row byte-for-byte. Exports `markerArt()` for validation. |
| `map-curves.mjs` (new) | Curved roads. A small Kismet assembler plus `patchBaseLayout()`, which rewrites `WBP_Map_Base_Layout.PlayDepartAnimation` and `CompleteWagonAnimation`. Also exports `bendVector()` and `bezier()`. |
| `map-asset.mjs` | Adds `renameName()`, `addImport()`, and `Vector4`/`IntPoint` struct parsing. |
| `native-map.mjs` | Calls `compileMarkers`, and generated art takes priority over `marker`. Handles `bend`: the curve vector goes into the custom node's `RenderTransformPivot`, roads are painted as Béziers, and the patched base layout ships only when a bend exists. `paintRoads` accepts polylines with a continuous dash pattern. `ensureMapAssets` also extracts the base layout and the marker templates. `order[].visual` is now reported. |
| `server.mjs` | Three small additions in the branch path. Stage validation checks `pin.art` with `markerArt()` and keeps `pin.bend` inside 0–100. The pack conflict check also covers `DT_LegLocationVisuals` when art is used, and `WBP_Map_Base_Layout` when bends are used. |
| `public/workshop.js` | `branchPins` keeps `art` and `bend`. A new `markerUpload()` per branch town adds a "Custom marker image" file input (PNG/WebP, fitted inside 256 px, transparency kept) with a preview and a "Remove image" button. Each road into a custom town gets a draggable bend handle on the leg board (double-click straightens it). The preview path is drawn as the same quadratic curve the compiler uses. |
| `work/branch-browser.cjs` | Now also uploads a marker image for Cedar Camp and drags Ash Ford's bend handle. It asserts the saved data, the packed marker and base-layout files, and the `Studio<key>` VisualLink. It also writes `pin` and curved-road expectations into `work/editor-map-expect.json`. |
| `work/map-sim.lua` | Logs `pin i size W,H tex=<texture>` for every node, read from what `WBP_Map_Node.Draw` produced. Animation samples now report the drawn position, which is slot position plus render translation. |
| `work/map-verify.mjs` | Strips CR from the report and uses multiline patterns. Skips `pin` lines when reading clickable pins. Checks curved roads against the painted Bézier and requires the wagon to actually bulge off the straight chord. |
| `work/native-map-lab.mjs` | The default demo now includes a generated 72×96 teardrop pin for Cedar Camp and bends on the roads into Cedar Camp and Ash Ford. Adds `pin` patterns. |
| `work/map-marker-test.mjs` (new) | Offline test: the generated texture, sprite and data table parse back with the exact pixels, sizes, references, absolute bulk and skip offsets, and name hashes. All stock rows are unchanged. |
| `work/map-trial-v2Rre0/` | The latest passing lab trial. You can delete it. |

`native-branch.mjs`, `native.mjs`, `trail.mjs`, `atlas.mjs` and `index.html` were not touched. No projects, staging, native-ids, saves or live-install files were touched.

## Project data (branch mode, all optional)

```json
"nativeMap": {
  "towns": {
    "ash":   { "x": 52, "y": 70, "marker": "Leg1_KansasRiverCrossing", "bend": { "x": 65.6, "y": 83.7 } },
    "cedar": { "x": 79, "y": 71, "art": { "width": 72, "height": 96, "pixels": "<base64 RGBA>" } }
  },
  "pixels": "<base64 RGBA 1024x668>"
}
```
- `art`: 16–512 px on each side (the editor fits uploads inside 256 px). It overrides `marker`.
- `bend`: the control point, in map percent, of the **first** road into that town (in route-table order). It sets that town's curve vector D, and every other road into the same town uses the same D. Roads into stock towns (the exits to Fort Kearny) stay straight.

## How it works (discoveries)

### Marker art
- `WBP_Map_Node.SetLocationImage` reads `DT_LegLocationVisuals[VisualLink].Image`, which is a soft path to a PaperSprite, and calls `LoadAsset_Blocking`. `Draw()` then sets the pin image slot size to `SizeUV × SourceSize` from `GetSpriteAtlasData` and binds `AtlasTexture` to an `M_Common_ColorMaterial` instance.
- Every stock pin is one uncompressed `PF_B8G8R8A8` texture (TC_EditorIcon, UI group, NeverStream, one inline mip) plus a full-frame sprite. In the cooked Texture2D, the inline bulk-data offset and the platform-data skip offset are **absolute file offsets** (header size plus position in `.uexp`), so they must be recomputed when the header changes length.
- Loose packages under `/Game/Studio/Map/` load from the mod pak through the soft path. No asset-registry entry is needed.

### Curved roads
- The tween (`BP_Tween`) runs all of its easings in parallel. `BPFL_Tween_UtilityFunctions` is called by name on its CDO (`EX_LocalVirtualFunction`), so `MakeWidgetTransformEasing` needs only a new FName. The easing classes call `KismetMathLibrary.Ease(…, BlendExp=2)`, and `EEasingFunc` 5 (EaseIn) gives t².
- A quadratic Bézier from P0 through C to P1 equals a linear slot move P0 → (P1 − D) plus a render translation 0 → D on EaseIn, where **D = P0 + P1 − 2C**.
  - **PlayDepartAnimation** now resets the wagon translation, sets `target = target − pivot + 0.5`, and adds `MakeWidgetTransformEasing(self, CurrentPosition, {Translation: pivot − 0.5, Scale 1, Shear 0, Angle 0}, EaseIn, self)` to the tween array.
  - **CompleteWagonAnimation** first adds the final translation to the slot position, then zeroes the translation. So the rest of the game sees the stock end state.
- **Data carrier:** the destination node's `RenderTransformPivot` stores D + (0.5, 0.5).
  - Map nodes never change their own render transform. Only their `OptionButton` is scaled, so the pivot has no visual effect.
  - No stock layout (all 15 `WBP_Maps_Layout_*`) or `WBP_Map_Node` serializes a pivot or transform, so stock D = 0 on every leg.
  - The wagon root widget has an identity transform. Only its ox and wagon child images use transforms.
- **Cooked 4.27 Kismet sizes:** on disk, object refs are 4 bytes, FNames 8, and property paths `4 + 8n + 4`. In memory they are 8, 12 and 8. `EX_Context`'s skip field is the **in-memory** size of its r-value expression. The function header stores both sizes, and the loader reads by in-memory size, so it must be exact.
- **`FWidgetTransform` is a UMG struct (`/Script/UMG.WidgetTransform`), not SlateCore.** The first attempt imported it from SlateCore, and the game crashed reading 0x70 (`PropertyLink` of a null struct in `execStructConst`). That crash and its minidump are in `work/native-lab/profile/Saved/Crashes/`.

## Tests run this session (sequential, lab exclusive, all passing at the end)

| Test | Result |
|---|---|
| `node work/map-marker-test.mjs` | `marker test passed 6 files` |
| `node work/map-asset-test.mjs <scratch extraction>` | Byte-identical round trips; 795 name hashes |
| `node work/native-map-lab.mjs` → `test-map.ps1 -Pack work/map-trial-v2Rre0/StudioMap_P.pak -Expect …` | `pin 3 size 72.0,96.0 tex=T_StudioMarker_…`; the shipped marker on Ash Ford (`pin 5 … tex=T_Map_Location_KansasRiverCrossing`); both curved departures on the road (14 and 28 samples), bulging 47.5 and 65.8 units as predicted, ending on the clicked pins; `map verification passed 2 departures` |
| `node work/branch-browser.cjs --default` | Passed. Covers marker upload, bend drag, stage, build, unpack, original rows, and the expected conflict rejection. |
| `test-map.ps1` on the editor pack with `work/editor-map-expect.json` | Passed. Marker pin 256×174; curved Cedar → Ash road bulged 15.8 (expected 15.9). |
| `test-editor.ps1` (travel, buy, reload) | `arrival saved`, `checkout saved`, `reload passed` |
| `atlas-browser.cjs`, `independent-test.cjs`, `event-browser.cjs` | All passed |
| `node --check` on all changed modules | OK |

After each lab run, the lab `StudioProbe_P.pak` and the probe `main.lua` were restored. I verified that each time.

**PowerShell 7 is not installed on this machine.** `work/test-editor.ps1` uses `-Encoding utf8NoBOM`, which is PS7-only. I ran a scratch copy under Windows PowerShell 5.1 that writes the probe with `[IO.File]::WriteAllText` instead. The original script is unchanged. `work/native-lab/previous-editor.pack` is an older leftover, not created by these runs.

## Limitations
- **Bends are per destination town.** All roads into one town share its curve vector. Each road is one quadratic curve (no S-curves or multi-point polylines). Roads into stock towns cannot bend.
- **The patched `WBP_Map_Base_Layout` is shared by every leg** and ships only when a bend exists. Stock roads are unchanged by construction (D = 0), but no stock-road departure was driven in the lab with the patch installed. A pack that also overrides `WBP_Map_Base_Layout` is now reported as a conflict.
- `PlayArriveAnimation` (the return-to-previous move) is still straight.
- Marker art is a single, unanimated sprite with no separate highlight or visited variant. The "not visited" desaturation is applied by the game's material as before.
- Leg 1 only, one branch per build, and nothing has been checked on screen.

## Next steps (recommended)
1. A rendered visual check on a non-NullRHI test machine (never the live install): pins, transparency, road paint and wagon motion.
2. Drive one stock departure (e.g. Independence → Kansas River) in the lab with a bend-bearing pack, to confirm D = 0 behaviour directly.
3. Per-road bends, if needed. The data carrier could become a per-road table (for example a new array variable on `WBP_Maps_Layout_1` read by an override of `PlayDepartAnimation`), lifting the shared-D limitation. Multi-segment roads would need chained tweens from `CompleteWagonAnimation`.
4. Other legs (`WBP_Maps_Layout_2…5`) once branches can start elsewhere. The marker and curve code is leg-agnostic.

---
## Independent native campaigns (Claude, session 3, 2026-12-21)

### New files
- `native-campaign.mjs`: standalone campaign DB compiler (`compileCampaign`, `campaignLegs`). It handles a custom start and finish, 1–8 connected legs, towns, roads and shops, and a scenario row and type. It also writes the scenario-finish event, a fixed party, and the starting money, supplies, wagon, oxen, pace, ration, date and difficulty. Strings go to ST_Database.csv (DBStringTable). Stock rows are verified unchanged.
- `native-campaign-assets.mjs`: native UI assets.
  - A DT_ScenarioVisuals row for the journey card. Its title, description, objective, success text, leg count and difficulty all use string-table references.
  - DT_LegMapVisuals rows, one per leg.
  - A cloned leg layout (`/Game/Studio/Map/WBP_Studio<LegKey>`) and background (`T_Studio<LegKey>`) per leg, with roads, bends and marker support.
- `native-map.mjs`: only gained an appended `mapInternals` export of existing helpers. No behaviour change.
- `map-asset.mjs`: FText history -1/0/11 readers and TextProperty arrays.
- Lab: `work/campaign-demo.json` ("Silver Creek Road", 2 legs, 6 towns), `work/native-campaign-lab.mjs` (`--db-only` = stock visuals), `work/campaign-sim.lua` (probe), `work/test-campaign.ps1 -Phases menu,travel,reload,stock` and `work/campaign-verify.mjs`.

### VERIFIED headlessly in work/native-lab (full pack: DB + journey card + per-leg maps)
`work/test-campaign.ps1 -Phases menu,play,travel,reload,stock` passes all 57 checks in `work/campaign-verify.mjs` from a clean build (52 before per-leg pin checks were added). Earlier full runs also passed twice in a row, with no crash reports.
- **Journey menu (real front end).** The probe goes title → main menu → JOURNEYS (the real bound click events) → Travel tab. The campaign card shows **SILVER CREEK ROAD**, Sightseer, unlocked. The native info screen shows "2 Legs", its own description and objective, and START JOURNEY. The info screen shows the campaign's card image (`campaign.card`, a stock `S_Main_*` sprite) and the party portraits (`S_Common_ButtonIcon_<Class>_<Female|Male>_01`, generated from `campaign.party`). Both are validated against the pak listing.
- **START JOURNEY (play phase).** Pressing the real info-screen button goes through `L_LoadingSceen` into `L_World` with the campaign. It arrives with the fixed party, $950, the starting store, the leg-1 map and only campaign roads. The travel and reload phases still launch through `SetLaunchScenario` for speed.
- **Custom start.** The journey starts at Willow Landing with:
  - the fixed party Hattie/Silas/Mercy/Abel, with saved classes;
  - $950, 1852-04-12 08:00, the Murphy wagon, 4 oxen and the custom supplies;
  - the starting store (12 goods, 3 wagons);
  - only the custom roads offered.
- **Per-leg native maps.** `WBP_Map_Menu.CreateMap` loads `WBP_Studio<Leg1Key>_C` showing exactly Willow Landing | Cedar Bluff | Fox Hollow | Red Rock Junction. From Red Rock Junction on it loads `WBP_Studio<Leg2Key>_C` with Red Rock Junction | Pine Pass | Silver Creek. Roads are chosen the player's way, by clicking the destination pin (`SetRouteSelected`).
- **Curved roads on custom legs.** The probe samples the wagon path. Bent roads curve (max offset 116 and 136 canvas units); straight roads stay straight (offset 1).
- **Leg transition and saves.** The native leg transition shows in the save (`CompletedLegs`, `LeastDaysForEachLeg`). The campaign has its own save slot `TrailRun.ZZStudioCamp<ns>`.
- **Reload.** The save is fed to a fresh process and resumes at Pine Pass in leg 2 on the leg-2 map. The wagon follows the curved road to Silver Creek, and the journey finishes natively: state 11, `ScenarioTypesComplete`, a high score, and the run is removed from the save.
- **Stock preserved.** With the campaign pack installed, the default journey still starts with $600 on the stock Route01 from Independence, with no campaign roads.

### Crash found and fixed
- **Texture offsets.** A renamed texture clone changes the header size. Its inline bulk-data offset and platform-data skip offset are absolute file positions, so both now move by the size difference. `cloneBackground` asserts the result. Marker textures already did this; the leg background is now handled the same way.
- **Probe crash, not a game crash.** The intermittent access violation came from the probe:
  - It scanned every TextBlock (`FindAllOf`) after rebuilding the map, and could touch the previous, already-collected map. Labels are now read only from valid objects of the current map.
  - It also no longer lets travel run while the wagon tween is still playing.
- Bisect notes, in case it comes back:
  - The renamed layout clone alone works.
  - Pivots work with the stock base layout.
  - The patched base layout is byte-identical to Codex's verified `work/map-trial-v2Rre0` build, which passes `work/test-map.ps1`.

### Custom journey card art
- Set `campaign.cardArt = {width, height, pixels}` (base64 RGBA, 64–2048 px per side). `native-campaign-assets.mjs` cover-fits it to the stock 839×839 card. It ships `/Game/Studio/Map/T_StudioCard_<scenario>` (uncompressed, one inline mip) plus a full-frame PaperSprite `S_StudioCard_<scenario>`. Both are built with the map-marker builders, now exported as `spriteBuilders` (an appended line, no behaviour change). The card row's ButtonImage points at the sprite.
- When a picture is chosen (`cardArt` or stock `card`), the row's `AnimationClass` is set to None. The animated scene (`WBP_JourneyAnim_*`) is otherwise drawn over the image. Stock still-image journeys (S_Leg1–5, S03_Fiddle, S_TwoCamps) work the same way.
- Verified: the info screen loads `S_StudioCard_…`. The offscreen frame `work/campaign-shots/menu-1.png` shows the art with the title, 2 Legs, Sightseer, description, objective and four party portraits. The full five-phase suite passes with the art.
- Composition: the info screen shows a portrait crop of the square image, with the shopkeeper and portrait strip over the bottom-left. Keep the subject near the centre.
- The journey list card draws the same sprite (`GameImage`). The probe logs the card's brushes, and the verifier checks it in every menu run. In the offscreen frame `menu-1.png`, the card is focused in Journeys - Travel, with the leg pips and Sightseer label over the art.
- The demo art is procedural (`work/campaign-card-demo.mjs`). `campaign-demo.json` sets `"cardArt": "demo"`, and the lab script swaps in the image.
- The studio editor's card upload stores `campaign.cardArt` (see Studio integration below).

### Offscreen frames
`test-campaign.ps1 -Phases menu,travel,reload -Offscreen` captures the info screen (menu) and one game-rendered frame per departure (`Shot ShowUI`) into `work/campaign-shots/<phase>-N.png`. As in map-sim.lua, the probe attaches the layout straight to the viewport for the capture.
- `travel-1.png` shows the leg-1 map with only Willow Landing, Cedar Bluff, Fox Hollow and Red Rock Junction, the painted roads, and the HUD at APR 12 and $950.
- `reload-1.png` shows the leg-2 map with the wagon mid-curve leaving Pine Pass toward Silver Creek.
- `travel-3.png` shows the leg-2 map on its own stock base (`LegS05`, snowy pines), with the wagon leaving Red Rock Junction.

### Per-leg map backgrounds
- `legs[].map.base` picks one of 14 stock backgrounds: LegS01–05, Global, CT_Leg1–3, CT_Global, LostHollow, PushedWest, TallTales or WinterMigration. The default is LegS01, so earlier projects are unchanged. All 14 are single-export uncompressed B8G8R8A8 1024×668 textures, and `cloneBackground` clones whichever is chosen. An unknown name fails with the list. `legs[].map.pixels` still replaces the pixels entirely.
- `native-campaign-lab.mjs` checks each built leg texture against its base. In the demo, leg 1 (LegS01) has 98.3% of pixels unchanged and leg 2 (LegS05) 99.1%; the rest are painted roads.

### Play-phase start check
`GetMilesTraveled` is the profile's lifetime `TotalMilesTraveled`, not the run's distance. Launching through START JOURNEY plays an arrival into the first town, which adds real-time miles to it. This produced 23 and 38 while Codex's family-lab game ran at the same time. The play phase now checks `OTGameMode.GetScenarioTravelProgress` and `GetRouteProgress` (both 0), plus $950 and the leg-1 starting roads. The travel phase still checks miles=0 after `SetLaunchScenario`. Native-lab and family-lab can run at once, but contention slows phases, so the runner's `-Seconds 240` is safer then. One earlier reload phase timed out that way, with no crash dump.

### Studio integration (Claude, session 4, 2026-12-21; Codex paused)
Campaigns are now a project type in the Story, Trail & Scene Workshop: **＋ Native campaign**. They save, check, stage and build through the server, with no lab scripts needed.

**Changed Codex files.** Backups are in the session scratchpad only.
- `server.mjs`:
  - `mode:"campaign"` is kept by `normalizeStudioProject` (`campaign`, `legs` up to 8).
  - Staging runs `checkCampaign`: `validateCampaignArt`, then a dry `compileCampaign` (ledger untouched), then `checkPinSpacing`.
  - `packProfile` builds a staged campaign with `compileCampaign` + `compileCampaignAssets`. It then reuses the branch pack, verify and ledger-commit path.
  - New `packConflicts` refuses a build when another pak in ~mods ships any file the build writes.
  - New endpoints:
    - `GET /api/campaign-catalog`: classes, traits, class starting items, items, wagons, paces, rations, difficulties, 18 card images, 14 backgrounds, markers and map node geometry.
    - `POST /api/campaign-check`: `{ok, legs:[{members, roads}]}` or the first problem.
- `public/workshop.js`: the list button and one dispatch line to `campaignEditor`. `public/index.html`: one script tag.
- `map-marker.mjs`: only the appended `spriteBuilders` export.

**New files.**
- `public/campaign-editor.js`. The editor has these sections:
  - status: a live check that shows each leg's towns, plus Save, Stage, Unstage and Copy;
  - the journey card: title, difficulty, texts, a stock picture or a custom upload cover-fitted to 839²;
  - the start: towns, store, date, money, oxen, wagon, pace and rations;
  - supplies;
  - the party: the player's choice or a fixed four with name, gender, class and traits (each class lists the items it brings);
  - towns with shops;
  - roads;
  - legs: name, end town, stock background or a custom upload fitted to 1024×668, per-town stock marker or uploaded marker art, and a draggable map with pins and road-bend knobs, drawn with the builder's own geometry.
- `work/campaign-server-test.mjs`: an API regression on port 3498 with a temporary GAME_DIR and workspace.
- `work/campaign-browser.cjs`: Playwright drives the editor end to end, then builds, compares with the lab compiler and leaves `StudioCampaign_P.pak` and `campaign-expect.txt` in `work/trial/campaign-ui-*` for the lab.

**Bugs found and fixed through the editor test.**
- **LegLocations marker rows.** The rows were matched on compact JSON, but the DB is pretty-printed, so a stock marker on a campaign town failed the build. The match is now whitespace-tolerant.
- **Pin pictures were per town, not per leg.** A town shared by two legs got one picture everywhere. `legs[i].map.towns[id].marker/.art` now applies to that leg only.
- **Stacked pins.** Automatic pin positions were fixed the first time a town appeared in a leg. Editing roads or leg ends could stack two towns on one spot, and in game the wagon then had no distance to animate. Untouched pins (`auto:true`) now follow the leg's towns in the compiler's default spread; dragging a pin or bending a road into it fixes it. `checkPinSpacing` (64 canvas units) refuses stacked pins in the check, at stage and at build.
- **Class items.** These are added on top of the campaign's money and supplies by the game itself: ClassItems, e.g. Banker brings $50, so $777 starts at $827. The lab's expectations now include them, and the editor shows them.
- **Number fields.** These are stored as numbers.

**Probe and verifier.**
- Map labels and pin pictures are now read from the map's own `Locations` nodes: `LocationName` through `StaticFindObject` + `.Text`, and `DestinationImage`. Map reports no longer scan every TextBlock or Image.
- A new check: each leg map draws exactly the pictures chosen for its towns (`pins=` in the expect file). The demo now uses two stock markers and one generated marker.
- Wagon sampling waits up to 400 ticks for the wagon to start moving, then samples 80 ticks.

**Verified, all sequential with the lab used exclusively.**
- `node work/campaign-server-test.mjs`: passed. It covers the catalog, a broken campaign reported, a bad background refused, stacked pins refused, stage, build, the ledger committed, 27 files byte-identical to the lab compiler, stock rows preserved and the conflict rejected.
- `node work/campaign-browser.cjs`: passed. The UI-built "Hawk Rest Road" covers:
  - 4 towns, 4 roads, 2 legs;
  - 1850-05-03 09:00, $777, 5 oxen, a Small Conestoga, Strenuous pace, Hard difficulty;
  - extra ammo, a fixed party with a Banker;
  - a custom card, a custom leg-1 background, LegS05 for leg 2;
  - a stock and an uploaded marker, a dragged pin and a bent road.

  The build is byte-identical to the lab compiler.
- That editor-built pak in game: `test-campaign.ps1 -Phases menu,play,travel,reload,stock` passes all 53 checks. They cover:
  - the list card and info card, with the custom art and portraits;
  - START JOURNEY;
  - $827, the date and the party;
  - per-leg layouts, towns and pin pictures;
  - curved roads;
  - the leg transition, save, reload in a fresh process and the native finish;
  - stock preserved.
- The lab demo (`work/campaign-demo.json`) passes all 57 checks afterwards. The probe is restored (= `work/ash-sim.lua`), and `StudioProbe_P.pak` is restored from its backup.

**Experimental / not verified.**
- Build & Install against the live game was not run, by design. The server build path was exercised only with GAME_DIR in `work/trial`.
- The editor was only driven by Playwright; there was no manual UI review.

### Combined branch + campaign packs (Claude, session 5, 2026-12-21; Codex paused)
A profile now stages its main journey (a native branch, or any other mode) **and up to 8 native campaigns**, and one Build & Install packs them all. Before this change, staging a campaign replaced the staged journey.

**Changed files.**
- Mine: `native-campaign.mjs`, `native-campaign-assets.mjs`, `public/campaign-editor.js`, `work/campaign-*`.
- Codex's:
  - `server.mjs`: staging and `packProfile`;
  - `public/workshop.js`: staged campaigns;
  - `map-marker.mjs`: the `compileMarkers` `tableDir` argument;
  - `work/map-sim.lua`: probe fixes;
  - `work/native-map-lab.mjs`: now uses `lab-expect.mjs`.
- New: `work/lab-expect.mjs`, `work/native-combined-lab.mjs`, `work/combined-server-test.mjs`, `work/campaign-demo-2.json`.
- No live install, real save, profile data or `native-ids` outside `work/trial` was written.

**How the builds combine** (`packProfile`, in this order):
1. The main journey is built as before. For a branch, that is `compileBranch` and then `compileNativeMap`.
2. Each staged campaign, in staging order, runs `compileCampaign` and `compileCampaignAssets`, appending to what is already in the stage.
- **Database and strings.** `compileCampaign` chains onto a staged `GameDB.json`/`ST_Database.csv` when one exists:
  - Template rows (Route04, FortKearny, S_OregonTrail, …) always come from the stock DB, so another journey's edits never leak into a campaign.
  - Location `UniqueID`s continue after the highest one already present. Saves and profiles store town keys, never UniqueIDs (checked in the lab saves).
  - String-table Order numbers continue after the highest present (from 920001; branches use 910001 on).
  - Every row already staged must be unchanged, and the staged DB's stock rows must equal stock.
  - Built alone, a campaign is byte-identical to before (lab build compared against a build from before the change).
- **Shared tables.** `DT_LegLocationVisuals` (markers), `DT_LegMapVisuals` (leg maps) and `DT_ScenarioVisuals` (journey cards) are read from the stage when an earlier build already wrote them, and the new rows are appended. Re-reading a `writePackage` output works through three chained builds. `compileMarkers` (`map-marker.mjs`) gained an optional `tableDir` argument for this.
- **Curved-road base layout.** `WBP_Map_Base_Layout` is the same patch for everyone. It is written once, and a different staged copy is refused.
- **Pack check.** `packConflicts` checks the union of all native files against other paks in ~mods. The pack is verified file by file before any ID ledger is committed, and then every ledger (the branch and each campaign) is committed.
- **Build result.** `nativeMap` is the branch map summary (if any), plus `files` and `campaigns:[{title, scenario, legs}]`. The single `campaign` field was replaced; only the tests read it.

**Staging (`server.mjs`)**
- `<profile>/active-campaigns.json` holds the staged campaign snapshots.
  - `stagedCampaigns(base)` also counts a campaign staged the old way, in `active-journey.json`.
  - `mainJourney(base)` ignores that old-style campaign.
- **Stage.** Staging a campaign adds it to the list, or updates it in place, keeping the build order. It never touches the main journey. A ninth campaign is refused.
- **Unstage.** For a staged campaign, unstage removes it from the list. Otherwise it clears the main journey, and the campaigns stay staged.
- **Responses.** `GET` and `POST /api/studio-projects` return `staged` (the main journey id) and `campaigns` (ids). `countStagedOverrides` counts staged campaigns.

**Editor**
- `public/workshop.js`:
  - tracks `stagedCampaigns`;
  - marks every staged project with ◆;
  - the Overview lists "Native campaigns built with it";
  - the branch confirm says that staged campaigns stay staged.
- `public/campaign-editor.js` shows "Staged · built together with journey X and campaigns Y", with Stage or Restage and Unstage. The old "replace the staged journey" confirm is gone.

**Lab and test files**
- `work/lab-expect.mjs` (new): shared expectations, `mapExpect`, `campaignExpect`, `prepareCampaign` and the demo pins.
  - `native-map-lab.mjs` and `native-campaign-lab.mjs` now use it.
  - Both produce byte-identical stages and expect files to before the refactor.
- `work/native-combined-lab.mjs` (new): builds branch + campaigns in one stage. It checks that:
  - every build's own files are byte-identical to that build made alone;
  - every campaign row equals its solo row (except UniqueID);
  - stock and branch rows are unchanged;
  - UniqueIDs and string orders are unique;
  - each shared table holds the stock rows plus every build's rows in order;
  - the base layout equals the patch.

  It writes `map-expect.json` and `campaign-expect-<n>.txt`, including `branchroads=` and `saveroads=`.
- `work/campaign-demo-2.json` (new): "Lantern Ridge Trail". It has 2 legs and 5 towns, LegS02 and CT_Leg2 backgrounds, a stock card, a Studebaker wagon, Meager rations, no fixed party, stock markers on both legs, one generated marker and a bend.
- `work/combined-server-test.mjs` (new): an API regression, described under Verified.
- `work/campaign-browser.cjs` gained a combined step:
  - a branch is staged next to the UI-built campaign;
  - the editor shows "built together with journey Ash Ford Branch";
  - Restage keeps the branch staged;
  - the combined build holds both, and the campaign's generated files are unchanged from its solo build.
- `work/campaign-verify.mjs`:
  - The stock phase allows the branch's own entry road (`branchroads=`) and still refuses campaign roads.
  - Money and supplies add the class items of a party the player made, read from the save (a random Banker adds $50).
- `work/campaign-sim.lua`: travels the roads into the save town at normal speed (`saveroads=`). At 10× a fast tick sometimes skipped the arrival step where the game saves (seen once in two runs, at the first town after a leg change). The game exposes no other save function (`OTGameMode` only has the `GameSave` event).
- `work/map-sim.lua` (Codex's map probe) has two fixes:
  - **Labels.** Pin labels are read by object path (`StaticFindObject` + `.Text`) instead of a `FindAllOf("TextBlock")` scan. That scan crashed UE4SS once with the bigger combined pack (EXCEPTION_ACCESS_VIOLATION inside UE4SS.dll, not the game).
  - **Animation timing.** The wagon animation is followed from its first movement, for up to 400 ticks. Once, a loading hitch made the 4-tick still check declare the animation done before it started.

  The solo branch still passes `test-map.ps1` with the fixed probe.

**Verified, sequential with the lab used exclusively**
- `node work/native-combined-lab.mjs`: Ash Ford branch + Silver Creek Road + Lantern Ridge Trail in one 18.7 MB pack with 48 files. The tables gained 3 marker rows, 4 leg-map rows and 2 card rows. All checks above pass.
- `node work/combined-server-test.mjs`: passed.
  - **Build:** stage branch + 2 campaigns, then one build. Its 48 files are byte-identical to the combined lab build, and all 3 ledgers are committed.
  - **Staging changes:** unstaging a campaign rebuilds without it. Clearing the branch keeps the campaigns, which then build alone. An old-style main-slot campaign is listed, built and unstaged.
  - **Limits and conflicts:** a ninth campaign is refused, restaging keeps the order, and a conflicting pak in ~mods is refused.
- `node work/campaign-server-test.mjs` and `node work/campaign-browser.cjs`: passed, including the combined UI step.
- In game, on the lab-built combined pack (same files as the server's):
  - `test-map.ps1`: the branch's Leg 1 map passes, twice, with the fixed probe. That covers 9 pins, the generated and stock markers, and 2 departures with the curved road.
  - Campaign 1: `menu,play,travel,reload,stock` passes 58 checks. The stock journey offers Route01 plus only the branch entry road.
  - Campaign 2: `menu,travel,reload` passes 41 checks, and travel passed twice more.
- **Final run, on the pack the studio server built** (`node work/combined-server-test.mjs --keep`, in `work/trial/combined-nx0nxp`):
  - `test-map.ps1` passes: 2 departures on road, including the curved one.
  - Campaign 1 passes 58 checks: `menu,play,travel,reload,stock`.
  - Campaign 2 passes 41 checks: `menu,travel,reload`.
  - With the updated probe, the editor-built solo campaign (`work/trial/campaign-ui-WBKeBI`) still passes 53 checks.
  - No crash reports. The probe was restored to `work/ash-sim.lua` and `StudioProbe_P.pak` to its backup.

**Not verified**
- Build & Install into the live game (by design).
- Campaign 2's `play` phase: START JOURNEY without a fixed party opens party creation, which the probe does not drive.
- More than two campaigns in game. The 8-campaign limit was only exercised at staging.

### Visual editors (Claude, session 5, 2026-12-21; Codex paused)
The workshop gained visual, drag-and-drop editors and in-game screen previews. Every compiler is unchanged: the editors write the same project data the forms do, plus studio-only layout fields.

**Story map** (`public/story-board.js`, new). The first tab of scene journeys ("Daily scenes" and "Branching scenes by mileage").
- **Acts:** the project's story beats (`p.story`) drawn as chapter columns, plus a column for scenes in no act. The **Story** tab is renamed **Acts**, and the Scenes tab's "Story beat" is now "Act".
- **Scenes:** cards showing the place, a text snippet and the choices. Each choice ends in a dot coloured by morale.
- **Wiring:**
  - drag a choice's dot onto a scene to link it;
  - drag it onto empty space to create the next scene (named after the choice);
  - drag it onto "End the journey here" to end there.
- **Moving and adding:**
  - drag a card by its title bar into another act, or onto a place chip to set where it happens;
  - double-click empty space for a new scene;
  - Arrange lays scenes out by depth from the opening scene;
  - Undo (Ctrl+Z) and Delete work.
- **View:** zoom with −/+, Fit or Ctrl+wheel, and pan by dragging. **Wide** hides the project list.
- **Problems** mirror `validate()` in journeys.mjs: missing narration, unlabelled choices, a scene with no path from the opening scene, and loops with no way out. Each is shown on its card and in a status chip that jumps to the first one.
- **Inspector:** edits the selected scene or act. Morale is a −2…+2 switch. It also sets the opening scene, duplicates and deletes.
- **Stored data:** card positions are kept as `scene.board={x,y}`, relative to the act column. `compileJourney` ignores them, and a full stage and build was verified with them present.

**In-game screen preview** (`public/game-screens.js`, new).
- `gameScreens.morning()` draws the morning event ("A NEW DAY") at the game's 1280×720 layout. It's measured from Codex's native capture `work/family-release/captures/033-E_Life_Hill.png`.
- Text and buttons follow `compileJourney`: a MenuSelect page shows the place, title and narration on separate lines, with one button per choice in three columns; a DisplayPage shows "Continue".
- It uses the game's own fonts (Exo 2 Bold, Press Start 2P) and textures (T_Esc, and the food and cash icons tinted green).
- A full-size render was compared with the capture by eye; it is close, but the page background is an approximation.
- `gameScreens.compare()` switches between Before, After and a wipe slider.
- **Before** is the staged copy of the project if it is the staged journey, else its last save. The inspector lists what changed (narration, place, choice labels, links, morale). Cards show NEW or EDITED.

**Journey flow for campaigns** (`public/route-board.js`, new). It sits at the top of the campaign editor, under its status.
- **Layout:** legs as columns (with the leg's map background as a thumbnail), towns as cards laid out by road distance from the leg start, roads as arrows labelled with miles and name. Towns no leg reaches sit in a last column, flagged.
- **Adding:** drag a town's orange dot onto another town to add a road, or onto empty space to add a town with a road to it.
- **Editing:** click a town, road or leg to edit it beside the board.
  - Towns: rename, arrival text, make it the start or final town, "End leg N here" (split), "Join legs", remove the town with its roads.
  - Roads: miles, name, reverse, remove.
- Every change reruns the editor's server check.

**Other changes**
- `public/workshop.js` (Codex's):
  - the Story map and Acts tabs;
  - `stagedJourney` and `savedCopies` as "before" sources;
  - wide-mode cleanup;
  - one dark field style for every editor (the campaign editor's fields were browser-default white).
- `public/campaign-editor.js`: the Journey flow section, and "1 road" grammar in the check line.
- `server.mjs`:
  - `GET /api/studio-projects` also returns `stagedJourney` (the staged main-journey snapshot);
  - new `GET /api/game-font?name=Exo2|PressStart2P` extracts the .ufont from the install's pak into `cache/extracted` (read only) and serves it as font/ttf;
  - the three new scripts are allowlisted.
- `public/index.html`: three script tags.
- Assets now in `cache/extracted`, copied read-only from the install's pak: the two fonts, T_Esc, T_Common_Icon_Food/Cash_Shadow, T_Messages_BG, T_Common_BG and T_Common_Popup_BG.
- `work/preview-server.mjs` and `.claude/launch.json` (new): a UI preview server on port 3499. GAME_DIR and the workspace are a copy in `work/trial/preview`, so port 3498 stays free for the tests.

**Verified** (all with a temporary GAME_DIR and workspace on port 3498, never the live install):
- `node work/story-board-browser.cjs` (new): passed. It covers:
  - the example opening on the Story map;
  - Wide mode, adding and renaming an act;
  - dragging a card into the act and onto a place;
  - relinking a choice, which flags the unreachable scene, then Ctrl+Z restoring it;
  - dragging a choice to empty space to create a scene;
  - the preview text and buttons matching the scene;
  - double-click to create and Delete to remove;
  - save, edit, then EDITED, the diff, the "Before · last save" text and the wipe slider;
  - the Acts and Scenes labels;
  - stage: `stagedJourney` carries the acts, links, places and positions, the preview shows "No changes · compared with the staged build", and the build's ST_Events.csv holds the edited text;
  - the font endpoint.
- `node work/route-board-browser.cjs` (new): passed. On the starter campaign:
  - a new town as a dead end, reported by the server check; then a road onward, ready again;
  - road miles edited;
  - split at Middle Crossing gives 2 legs and the check agrees; join;
  - reversing River Road is refused by the check, and reversing it back fixes it;
  - removing a town with its roads;
  - staged with the board's towns and roads.
- Reruns: `campaign-browser.cjs`, `campaign-server-test.mjs` and `combined-server-test.mjs` all passed.

**Not verified**
- Manual use by a person. Playwright and the preview pane only.
- The preview's colours and layout were matched by eye against one native capture. Live game rendering of a studio scene was not captured.

### Campaign stories, more game screens, Render in game (Claude, session 6, 2026-12-21; Codex paused)
Done from the "still to do" list: story scenes inside campaigns, three more before/after screens, the optional Render in game button and the optional party-creation probe.

**Story scenes inside campaigns** (`campaign-story.mjs`, new).
- A campaign's `scenes` (the same scene/choice data as scene journeys) compile into the morning event `Trigger/E_StartDay` behind a switch on the campaign's own ScenarioType, put first after the stock gate (IfElse#4). In that campaign's runs only its scenes play; any other run passes on to what was there before.
- A scene's `stop` (a campaign town) holds it until the party is at that town or a later one, or on a road leaving one (IsLocationCurrent / IsRoute on the compiled keys). Scenes without a stop play on the next morning. One scene per morning.
- Text: town name, title and narration on separate lines (as journeys); choices are MenuSelect options with morale. Text keys are plain strings (stock form; stock events never use a one-item `["key"]` list).
- A scene without choices is a menu with one "Continue" option. As a DisplayPage it was never drawn in the lab, while the one-option menu was (on a normal road, in an experiment).
- **Key finding, the morning quest.** An event with a `Quest` runs only while that quest is active. `save-state.mjs` gives the morning event the quest `S01_Winter`, whose only start event is Winter Migration's scenario event. So the morning event never ran outside Winter Migration: in the lab not even a page put first in it showed. `installStoryQuest()` (run after `isolateState` and `installFamilyQuest`) does what `family-quest.mjs` does for the family:
  - it appends quest `ZZStudioStory` to GameDB.json, with the morning event as its start event (QuestStartEvents) and S01_Winter's variable names;
  - it adds an `EnableQuestEvent` first node that re-arms the morning event every day;
  - it moves the `GetQuestValue S01_Winter` reads to the new quest.
  It does nothing when the family quest is staged (that one already does the same with `ZZStudioFamily`, and keeps `SearchCount` for journeys). Original rows and order are kept, as in the other DB merges.
- **This very likely affects classic scene journeys too** (`journeys.mjs` + `isolateState`, quest S01_Winter, no family): they were never seen in game. Not changed here.
- `server.mjs`: `checkCampaign` validates the scenes; the pack loop compiles them after the assets; `installStoryQuest` runs when any staged campaign has scenes. The summary gives `scenes` per campaign.
- `work/native-campaign-lab.mjs` compiles the same way (the editor build and the lab build are byte-identical).

**Story map for campaigns** (`public/story-board.js`, campaign mode; `public/campaign-editor.js`, new "Story" section).
- The acts are the campaign's legs (no "＋ Act"); renaming an act renames the leg. Place chips are the campaign's towns, shown as "At or after <town>". "Edit towns in Journey flow" jumps to the route board.
- "＋ Start a story" adds an opening scene. Problems block staging with the same messages as the server check.

**More before/after screens** (`public/game-screens.js`: `journeys()`, `legMap()`; `morning()` takes a heading).
- **Journeys → Travel** (Journey card section): the real menu without and with the campaign card. Cards come from `journey-menu.mjs` (new; `GET /api/journey-menu`): DT_ScenarioVisuals + ST_UI_Scenarios, with unlocked/locked order, goals, legs icon and difficulty label and colour. The campaign card uses the uploaded art, else the chosen card, else the default.
- **Leg maps** (Legs and maps section): "Show leg maps as the game draws them" compiles the campaign into a temp folder (`campaign-preview.mjs`, new; `POST /api/campaign-preview`) and shows, per leg, the stock map vs the compiled background with its pins and names. About 2 s per campaign.
- **Dialogue & Decisions** (`public/index.html`): a "Game text vs Your edits" screen above the flow canvas for stock events, following the edit live; a page picker shows the opening with its choices or each outcome branch.

**Render in game** (`lab-render.mjs`, new; optional item).
- A button in the campaign editor's status box (shown only where `work/native-lab` exists). It plays the campaign in the isolated lab with offscreen rendering, never the live install: the Journeys menu phase, then the whole journey at 10x (story phase). It shows the frames the game rendered, with captions: Journeys → Travel, the info screen, each leg map as the wagon leaves a town, and each story scene.
- One run at a time: a lock `work/native-lab/.studio-render.lock` also makes `test-campaign.ps1` refuse to start (unless it is the render's own run). Frames go to `<profile>/renders/<id>/frames`; the trial folder is removed.
- Endpoints: `GET /api/render-in-game` (available, busy), `POST /api/render-in-game` (checks the campaign, starts), `GET /api/render-in-game?id=` (status), `GET /api/render-frame?id=&name=` (only frames of that job).
- About 2.5 minutes for the 3-scene demo (menu phase, then the story phase at 10x). Leg maps are captioned by leg and road ("Leg map · leg 2, road 1"). A story frame under 120 KB is labelled "(not drawn in this lab run)" rather than shown as the scene (see Not verified).

**Probe and runner** (`work/campaign-sim.lua`, `work/campaign-verify.mjs`, `work/lab-expect.mjs`, `work/test-campaign.ps1`).
- New `story` phase: events on, random travel events off (a breakdown stops the wagon). It plays the journey at 10x and takes the first choice of every scene. Scenes are told apart by an event local `StudioCampaignScene` set before each page. Other events (arrivals) are named in the log and ended. The verifier checks order, each scene only at or after its town, one per morning, and the finish.
- `play` phase without a fixed party: the party selection is part of the travel game mode (state 1), not the menu. There the probe drives the real screens: the first traveller of each group, then the rename screen's confirm. The API fallback runs only if the screen never comes up (300 ticks) or never finishes (900). The verifier checks the screens were driven, the four travellers and their classes in the run's own save (Lua cannot read the class field), and the money: the campaign's before the party, plus the classes' money after.
- Before this, the probe filled the party through the API one tick into state 1, before the screen could open. In Lua an empty `party=` counts as true, which hid it.
- Lab saves carry over between runs of the same campaign id (a second run starts with the first run's party). Party tests therefore build a fresh id each time.
- Diagnostics kept in the probe: `nomap=1` in the expect file leaves towns by `SetRoute` without the leg map; a page that is not on screen logs the widgets in the viewport.
- Runner: `-ShotDir`, and the render lock.

**Files**
- New: `campaign-story.mjs`, `journey-menu.mjs`, `campaign-preview.mjs`, `lab-render.mjs`, `work/campaign-story-browser.cjs`, `work/lab-render-test.mjs`, `work/campaign-story-demo.json`.
- Changed: `server.mjs`, `public/campaign-editor.js`, `public/story-board.js`, `public/game-screens.js`, `public/index.html`, `public/workshop.js`, `work/native-campaign-lab.mjs`, `work/campaign-sim.lua`, `work/campaign-verify.mjs`, `work/lab-expect.mjs`, `work/test-campaign.ps1`, this file.
- No user projects, staging, native-ids or live game files were touched. Test servers ran with GAME_DIR and STUDIO_WORKSPACE in `work/trial`.

**Verified**
- In game (isolated lab, `work/campaign-story-demo.json`: 3 scenes, now with a town Lantern Ridge between Pine Pass and Silver Creek): `story` phase passed. All three scene events ran on mornings 1, 5 and 7: "Breaking camp at Willow" at Willow Landing, "Smoke at the junction" only once at Red Rock Junction, "The lantern on the pass" at Pine Pass. Each took its first choice, and the run reached Silver Creek.
- Drawn on screen, from the frames the game rendered: scenes 1 and 2, with their town, title, narration and both choice buttons (page widgets on screen for 26 ticks each). Scene 3 ran, but its page was not on screen (see Not verified).
- Lab diagnosis of the quest (kept as notes): with quest S01_Winter, no page of the morning event showed even as its first node, in the campaign or in stock Oregon Trail. Removing the quest made the game exit at start (exit 3: the event uses quest variables). With `ZZStudioStory` the scenes appeared.
- `node work/campaign-story-browser.cjs` (new): starting a story; legs as acts; dragging a scene to empty space and onto the Middle Crossing chip; splitting the leg and moving the scene to leg 2; renaming the leg; staging refused for an empty choice ("Check choices in Set out"); staged with 2 scenes; the build has the scene text, the switch, quest `ZZStudioStory` with its start node and DB rows (stock rows kept); the editor build matches the lab compiler for 17 files.
- Final reruns after all compiler changes, sequentially on port 3498, all passed: `campaign-story-browser.cjs`, `story-board-browser.cjs`, `route-board-browser.cjs`, `campaign-browser.cjs`, `campaign-server-test.mjs`, `combined-server-test.mjs`. (Earlier in the session `combined-server-test.mjs` failed once and passed on a rerun; the final run passed first time.)
- Preview pane (port 3499): Journeys compare (the campaign focused with Sightseer, locked Winter Migration, Oregon or Bust and Pushed West with their goals), leg maps preview (both legs with roads and pins), Dialogue & Decisions on "A FOOT BEHIND" with a live edit, and the Render in game box.
- `node work/lab-render-test.mjs` (new) passed. It starts a render of the story demo through `lab-render.mjs` into `work/trial/render-test`: a second start is refused while it runs; done in 140 s with "All lab checks passed."; 10 frames (Journeys → Travel, the info screen, 5 leg maps, 3 story frames); every scene has a captioned frame; the drawn story pages are over 120 KB; the lock is released and frame names cannot escape the job folder.
- Party creation (optional item; `work/campaign-demo-2.json`, Lantern Ridge Trail, no fixed party; fresh build): `play` phase passed. START JOURNEY led to the game's party selection (12 travellers, 3 per group). The probe picked one per group and confirmed the rename screen. The save holds four travellers, and the money is right for their classes. The travellers on offer are random. In the final run: Adventurer, Adventurer, Banker "John", Banker "Elizabeth", so $420 before the party and $520 with it. An earlier run got a Farmer and a Banker: $470. The first slot of two groups has no name until the player types one.
- Lab regression on a fresh build of `work/campaign-demo.json`: phases `menu,play,travel,reload,stock` all passed (57 checks).

**Not verified**
- The morning event as a quest in a combined build with a classic journey, or with the family quest and a campaign story together (the family path rewrites the same reads; not run in game).
- Scene text itself under -nullrhi (the widgets show placeholder text there); the rendered frames show it.
- **Scene 3 of the demo drawn on screen.** Its event ran and took its choice, but the page's widgets were never on screen: only `WBP_Stage` was in the viewport, i.e. the lab had the whole travel screen hidden. The same thing happened to scene 1 in a run where the probe left towns by `SetRoute` instead of the leg map, and that scene draws in normal runs. So the cause is most likely how the probe drives towns, not the event, but this is not proven. Tried and ruled out, then removed from the compiler as unproven: holding the sim after departure, a "more than 4 miles past the town" guard, keeping scenes off the last road into the finish (with a new town, scene 3 played on a middle road and still did not draw). With scene 3 placeless (playing on day 6 on an earlier road) it drew. A real player run would settle it.
- ~~Classic scene journeys with the new quest.~~ Done in session 7.

### Limitations
- Generated marker art is one sprite per town. If two legs give the same town different uploaded pictures, the last leg's is used; stock markers are per leg.
- Cloned layouts keep the stock Leg 1 pin widgets as orphaned exports, taken off the canvas. That's harmless, but they could be pruned.
- Probe limitation: Lua struct IDs (`LegLocationID`, `GetLocation()`) resolve to the default row, "Alcove Springs". Read names from widget text or the save JSON instead.
- A campaign combined with other studio modes (classic, independent, atlas, native) was not tested in game. Those modes stage no GameDB or shared tables, so a campaign builds on stock there exactly as alone.
- The Journeys preview's order and locks follow a fresh profile (locked journeys after the unlocked ones). A player's own progress may unlock more.
- The leg map preview draws no fog of war, and its pins are placed from the same numbers the compiler uses, not measured from a game frame.
- The `travel` lab phase slows to 1x on the road into its save town. With long roads (40 miles) it can pass its time limit; the story phase plays at 10x.
- Render in game needs the lab folder (`work/native-lab`); elsewhere the button is hidden.

### Next steps
- The user: try Build & Install on the real game (never run by Claude), and upload card and background artwork.
- ~~Classic scene journeys: the same morning-quest problem.~~ Fixed and checked in the lab, see session 7 below.
- Optional: prune the orphaned pin exports (not done: it needs every export reference in the package renumbered, for no visible change).

### Notes
- The C: drive was almost full (2 MB free) in the previous session. Only my own scratch extraction and old `work/campaign-trial-*` folders were deleted. One trial (~14 MB) remains, and it is safe to delete.

## Git collaboration handoff from Codex

Claude Code, read [the collaboration guide](docs/COLLABORATION.md) before the next edit. Source is now versioned in the existing Studio folder. Check git remote -v and git worktree list first. Continue in ../oregon-trail-claude on claude/native-trails. Once origin is connected, fetch develop, commit tested work, push your branch and submit a PR into develop. Preserve any outstanding edits in the original folder. Codex uses ../oregon-trail-codex for families. Coordinate shared editor and quest files and reserve the lab before using it.

Session 6 remains the campaign baseline. Keep the missing rendered third scene and the classic journey morning quest on the follow-up list. A passing syntax check does not verify a rendered scene.

## Session 7: the morning-quest fix for classic journeys (Claude, 2026-12-21, branch claude/native-trails)

**The problem.** Scene journeys (daily scenes, trail miles, travel stops, road choices) and story trails ("Stage in-game events") play on the morning event `Trigger/E_StartDay`. Without the family system that event kept quest `S01_Winter`, which only Winter Migration starts. So on the Oregon Trail not one scene ever played. With family relationships on they were not affected: the family quest already replaces it.

**The fix**
- `server.mjs`: `installStoryQuest` (from `campaign-story.mjs`) now runs for every build that stages the morning event, not only for campaigns with scenes. It does nothing when the family quest is staged.
- Journey builds now contain `GameDB.json` (stock rows kept, three kinds of rows appended). So a build is refused when another installed pack also replaces the database: "Journey database conflict with X".
- `journeys.mjs`, `trail-events.mjs`: pages use the form proven for campaign scenes: plain text keys, and a one-option "Continue" menu for a scene without choices (the editor preview already showed that button).
- Both set the event local `StudioCampaignScene`, which only the lab probe reads.

**For Codex (shared files).** `server.mjs`: only the quest and conflict lines in `packProfile`. Quest registration: `family-quest.mjs` is unchanged and still takes precedence. `event-browser.cjs` covers a story trail together with the family quest.

**Verified in the game (isolated lab, never the live install)**
| Pack (from the real Studio build) | Result |
|---|---|
| daily scenes | 3 of 3 scenes, mornings 1, 2, 3; none repeats; the save holds the finished journey |
| the same pack with only the quest put back to S01_Winter (control) | no scene in 6 days |
| unmodified trail (control) | no scene in 7 days |
| scenes at trail miles 5, 25, 45 | each waited for its mile, in order |
| story trail (3 towns, shop, fork) | all 7 pages in order; coffee bought, $400 to $397 |
| campaign story demo (the probe changed) | passes as before |

- Rendered frames were looked at for the daily scenes (including the "Continue" ending) and the story trail's shop page: text and buttons as in the editor, over the normal travel scenery.
- Compiled and simulated only, not run in the game: travel stops in order, road choices, and a journey next to a campaign with scenes.

**Tests**
- New: `work/journey-server-test.mjs` (all modes through the real build, stock database rows, both choice paths, the conflict message), `work/journey-demo.json`. With `--keep` it leaves the lab packs above, controls included.
- Passed: `journey-server-test`, `campaign-story-browser`, `story-board-browser`, `route-board-browser`, `campaign-browser`, `campaign-server-test`, `combined-server-test`, `event-browser`, `test-family`, `map-asset-test`, `map-marker-test`, and `node --check` on every script.
- `event-browser` failed before this change (it expected no database in the pack); `verify-events.mjs` and `check.mjs` now check the quest in the pack's own database.
- Already failing before this change, not fixed: `trial.cjs` and `place-test.cjs` click buttons the redesigned editor no longer has (only the quest checks in `trial.cjs` were updated). `atlas-browser.cjs` needs `work/NativeRoad_P.pak`, which is not in git.

**Open**
- The third campaign demo scene still is not drawn in the lab. Ruled out this session: the town before it having no shop (a variant with a shop behaves the same). Scenes on the stock trail all drew, including one without choices.
- Some lab story runs stall mid-road after an event without a title. The unmodified trail does it too, so it is not the journeys. The probe now leaves such events alone for 100 ticks. No run has stalled since (9 runs), but none met such an event either, so that is not proven. A rerun gets past it.

**Running tests from a worktree.** `cache`, `tools`, `workspace` and the lab are not in git. Here `cache/extracted` is hard links to the main checkout's (`cp -al`, no extra space), and `tools` and `workspace/profiles/Default` are copies. `work/test-campaign.ps1` finds the main checkout's `work/native-lab` by itself; there is one lab, so one run at a time over all worktrees.

## Session 8: the owner's goals and the gameplan (Claude, 2026-12-21)

No code changed. Pull request 1 (classic journey fix and this plan) was merged into `main` and `develop` on the owner's word, and the original folder was updated from `main`. New: `docs/GAMEPLAN.md`.

**Looked up in the game's files for the plan (read only, nothing run in the game):**
- Every campaign road copies `Route04` and every town copies `FortKearny`. The game has 39 road sceneries and 63 town scenes to choose from.
- Campaign years are limited to 1800–1899 by our compiler. The game's own roads and shops end in 2000, so later stories need their own end dates.
- A fixed party must have exactly four travelers. An `Absent` status exists that may allow fewer.
- Scene choices only write morale. The game's events also have steps for items, money, stats, time, illness, vehicle damage, people leaving and returning, skill checks and random numbers.
- Hunting, fishing and rafting are single event steps that return their results, so scenes may be able to start them.
- Items, characters, vehicles, props and hunting targets are database rows plus picture tables that `map-asset.mjs` can read. Animation fields still come back as raw bytes.

**Next, in order**
1. Find out why the third campaign demo scene is not drawn.
2. Choice effects, luck, checks and remembered facts (`campaign-story.mjs`, `public/story-board.js`, new lab checks).
3. Modern years and parties of one to four.
4. Start the Fear and Loathing test story with placeholder art.

## Session 9: choices that matter, modern years, small parties (Claude, 2026-12-21)

Step 1 of [docs/GAMEPLAN.md](docs/GAMEPLAN.md). Everything below is on `claude/native-trails`.

**What a story can do now.** In the Story map, each choice has a "What it does" panel:
- **Effects:** money, items, health, moods and skills (leader, everyone or a random traveler), hours, wagon damage or repair, someone leaves, someone comes back, and something to remember.
- **How it turns out:** always, by luck (percent), by a skill check, or depending on something. The other outcome has its own effects, text and next scene, and its own red dot on the board.
- **Who may choose it:** money, item, leader's stat, party size or something remembered. What a choice can cost is required automatically. A choice the player can't take is greyed out, or hidden.
- **Text afterwards:** an optional page after either outcome.
- **Things to remember** are named numbers, listed when nothing is selected on the board.

Campaigns also accept the years 1800–2100 and a fixed party of one to four.

**Files**
| File | What |
|---|---|
| `public/scene-rules.mjs` (new) | The one definition of effects, requirements, limits, messages and summaries. Used by the editor (`window.sceneRules`) and the compilers |
| `scene-effects.mjs` (new) | Turns a choice into steps of the morning event |
| `public/choice-panel.js` (new) | The panel |
| `journeys.mjs`, `campaign-story.mjs` | Use both. `registerFacts` (new) adds the remembered numbers to the morning event's quest, ours or the family's |
| `native-campaign.mjs`, `public/campaign-editor.js` | Years, small parties |
| `public/story-board.js`, `public/workshop.js`, `public/game-screens.js` | Second outcome on the board, in the play test and in the preview |
| `work/scene-effects-test.mjs`, `work/choice-model.mjs`, `work/choices-demo.json`, `work/modern-demo.json` (new) | Offline test: 800 played journeys compared with a model |
| `work/choices-lab.mjs`, `work/choices-verify.mjs` (new) | Lab packs, and a check of the game's own saves against the same model |
| `work/campaign-sim.lua`, `work/campaign-verify.mjs` | The probe takes chosen options, records every save, can start from a save |

**Shared files changed, for Codex:** `server.mjs` (`registerFacts(temp)` after `installStoryQuest`, `facts` kept in saved projects, two more served files), `public/index.html` (two script tags), `save-state.mjs` (leaves variables named `StudioFact…` alone) and `.gitignore` (two demos).

**Verified in the game (isolated lab, never the live install)**

| What | Result |
|---|---|
| Money, items, stats (leader, everyone, random), facts set and added, wagon damage, hours | The game's own saves match the model after every choice |
| Luck, skill check and "depends on" | Both outcomes of each |
| A requirement that is not met | Greyed out on screen, and refused by the game |
| Someone leaves and comes back | Party counted at three, then four |
| Save, then load in a fresh process | Facts and the person who left are kept, and the story goes on |
| 1971 campaign for two (`work/modern-demo.json`) | Played to its finish, all four scenes |
| 1852 campaign demo, rendered | All three scenes drawn over the travel scenery, played to its finish. The third had never been drawn before |

**Only simulated, not seen in the game:** choices hidden instead of greyed out, wagon repair, the item variants of a requirement, years after 2000, parties of one or three, and remembered facts together with the family quest.

**The lab probe was the cause of the undrawn and black pages.** It checked out of the opening shop and left towns faster than the game's own screens could open. The probe now waits for them. Causes, tests and wrong turns are in [docs/FINDINGS.md](docs/FINDINGS.md).

**Not passed: a full lab run of the choices pack on the original trail.** All four long runs with the last probe ended with exit 1, because an event after a day change was waiting and never started. Before that, three of them had played all five scenes, and the first was checked against the model and matched. A pack that changes nothing hung in the same way, so our story pack is not the cause. The cause is not known, and neither is whether a player can meet it. See open question 3 in [docs/FINDINGS.md](docs/FINDINGS.md). The two campaign demos do reach their finish.

**New probe options** (expect file): `nthmatch=N` picks between original journeys with the same start date, `scenery=1` logs what is drawn, `eventinfo=1` logs which event is running. The probe stops early with "run again" when an event never starts or the wagon stands still.

**Tests passed:** `scene-effects-test` (800 played journeys, 22 outcomes), `test-family`, `journey-server-test`, `campaign-server-test`, `combined-server-test`, `story-board-browser`, `campaign-story-browser`, `route-board-browser`, `campaign-browser`, `event-browser`, `map-asset-test`, `map-marker-test` and `node --check` on every script. `morning-browser` fails without live readings from a family lab session, as before.

**Next:** step 2 of the gameplan, Places: let each town and road pick its own scenery. Then the Fear and Loathing test story with placeholder art.

## Session 10: outlines for the eight stories (Claude, 2026-12-21)

No code changed. New: [docs/stories/](docs/stories/README.md), one outline per story in the gameplan, with chapters, scenes, choices, missions, minigames, items, pictures and endings, plus an index with a build order and what the stories still need from the Studio.

- **Checked offline only.** A throwaway script turned each outline into a campaign project. All eight pass `campaignLegs`, `compileCampaign` and `compileCampaignStory`, and 20,000 random plays of each reach every choice and every ending. Nothing was run in the game.
- **Missing from the gameplan, found while writing:** choosing which traveler leaves or comes back (Vegas Vacation, Blow, The Last Full Tank), a new traveler name halfway (The Long Way North), and jumping the calendar by years (Blow).
- Five engine facts that shape stories were added to [docs/FINDINGS.md](docs/FINDINGS.md).

## Session 11: the eight outlines became full scripts (Claude, 2026-12-21)

No code changed. Every file in [docs/stories/](docs/stories/README.md) was rewritten. Each now has a theme, a voice for every person, narration and dialogue, a written result for every choice (both ways where there are two), side scenes that only some players see, five endings and a drawn story map. Together: 295 scenes, 778 choices, 40 endings, about 61,000 words of game text.

- **Checked offline only.** All eight pass `campaignLegs`, `compileCampaign` and `compileCampaignStory`. In 20,000 random plays of each, nobody got stuck and every choice came up with both results. Every ending can be reached by aiming at it. Nothing was run in the game.
- Also checked: page, result and button lengths, miles per scene, scenes in the order of the towns, and no remembered number that is never changed or never tested.
- **Rule 10 in the stories index is new:** the text cannot know what the player did earlier unless the choice tests for it. Several scenes broke this and were fixed by reading them through. No tool checks it.
- Changed on purpose since the outlines: Blow lost its flying minigame (it made the smuggling the fun part), the EuroTrip duel is now standing still, its ship leaves from a harbor instead of an airport, and its name for sharing is "Dear Max".
- **Still missing for these stories:** a way to read a script into the Studio, and choosing which traveler leaves or comes back.
- The page lengths of the game's own events are in [docs/FINDINGS.md](docs/FINDINGS.md).

## Session 12: reading a story script into the Studio (Claude, 2026-12-22)

The eight scripts in [docs/stories/](docs/stories/README.md) no longer have to be typed in by hand. In the workshop, **＋ Story from a script** lists them, and one press makes a campaign: setup, party, remembered facts, towns, roads, miles, chapters and every scene with its choices, both outcomes, result pages and arrows. A script file of the owner's own works too.

- **Notes stay with the campaign** until the owner hides them. They say what the script could not settle: which scenes send away or bring back a person (picked by chance, see below), portraits to check, minigames left out, stand-ins for new items, and scenes the player can miss.
- **A script with mistakes is not imported.** All mistakes are listed at once, with the scene number, the line and the choice, and what was probably meant.
- **▶ Play in the Story map is new, for every campaign.** The story plays on the game's morning screen, starting with the campaign's money, items and party. Choices the player cannot take are greyed out with the reason, luck and checks are rolled with the game's own odds, and "See it go the other way" shows the other result. Back and Restart work, and edits made while playing show at once. Travel, food, illness and shops are not played.

**Files**

| File | What |
|---|---|
| `story-import.mjs` (new) | Reads a script, makes the project, writes the mistakes and notes. No page or server code in it |
| `public/story-import.js` (new) | The page with the list of scripts, and the notes at the top of a campaign |
| `public/story-play.js` (new) | The play-through |
| `public/scene-rules.mjs` | Now also holds the model of what a choice does and who may choose it. It was in `work/choice-model.mjs`, which uses it from here, so the play-through and the lab's check of the saves share one model |
| `native-campaign.mjs` | The catalog also gives starting stats and check odds |
| `native-campaign-assets.mjs` | Adventurers have a portrait again: five of the eight stories could not be staged without this |
| `public/story-board.js`, `public/campaign-editor.js`, `public/workshop.js` | Play button, script numbers on the cards, the notes, the import button. Renaming a journey updates the right button in the list |
| `work/story-import-test.mjs`, `work/story-import-browser.cjs` (new) | Tests, see below |

**Shared files changed, for Codex:** `server.mjs` (`GET /api/story-scripts`, `POST /api/story-import`, two more served files) and `public/index.html` (two script tags). No change to pack generation, quests or events.

**Tests passed (offline and in a browser, nothing in the game)**

- `story-import-test`: all eight scripts. Scene and choice counts match the index, `campaignLegs`, `compileCampaign`, `compileCampaignStory` and the staging checks pass, every text is in the built text table, 3,000 random plays of each never get stuck, and every ending is reached. Also 27 broken scripts, each with a readable message.
- `story-import-browser`: a broken script is refused on the page. Vegas Vacation is imported, opened in the Story map, played to an ending, saved, reloaded, staged and built.
- Unchanged and still passing: `scene-effects-test`, `journey-server-test`, `campaign-server-test`, `combined-server-test`, `story-board-browser`, `campaign-story-browser`, `campaign-browser`, `route-board-browser`, `branch-browser`, `event-browser`.

**Limits**

- **Who leaves is still picked by chance.** "Ellen leaves" becomes the existing random effect, on purpose. This matters in Vegas Vacation, Blow and The Last Full Tank. In Salt and Silver there are only two people, so it is always the right one.
- Road scenery is kept but not built (step 2 of the gameplan). Shops are standard, apart from the prices EuroTrip names. The sail wagon stands in for every vehicle.
- A Mountain Man in the party still stops staging. No script has one. See [docs/FINDINGS.md](docs/FINDINGS.md).

**Next:** choosing which traveler leaves and comes back, then a first lab run of an imported story.

## Session 13: places (Claude, 2026-12-22)

Step 2 of the gameplan. Every road and every town of a campaign can have its own look, taken from the game's own 37 road looks and 61 town looks. Towns greet the party with their own name and words. Scenes can bring weather.

**In the Studio**

- **Towns** and **Roads** have a **Looks like** button. It opens all looks in groups, with a picture from the running game where one has been taken (see Limits).
- A town has its own page for arriving and, if you like, for leaving. A checkbox lets one traveler get well on arrival, as in the game's forts.
- A scene in the Story map has **Sky and weather**: heavy rain, thunderstorm, snow, blizzard, mist, dream sky, overcast, a dusty haze and a faint rainbow. It lasts about a day.
- Imported stories already have the road looks from their scripts.

**Changed on purpose:** campaign towns no longer show "ENTERING FORT KEARNY", and no longer heal somebody unless the box is ticked. A town with another look keeps the services but not the people of Fort Kearny, because those talk about Fort Kearny.

**Not possible with story files, see [docs/FINDINGS.md](docs/FINDINGS.md):** a picture filter for one story (it is a setting of the player's profile) and setting the clock (only the start hour and "hours pass").

**Files**

| File | What |
|---|---|
| `scenery.mjs` (new) | All looks with plain names, what belongs to each landscape, and the arriving and leaving events |
| `native-campaign.mjs` | Builds the looks, the people of a town and its two events. Their texts go to `ST_Events.csv` |
| `public/scene-rules.mjs`, `scene-effects.mjs` | The list of weathers and the event steps for them |
| `campaign-story.mjs`, `journeys.mjs` | Put the weather before a scene's page |
| `public/campaign-editor.js`, `public/story-board.js`, `public/route-board.js` | The pickers and the weather menu |
| `story-import.mjs` | Road looks are checked against `scenery.mjs`. The note about prairie roads is gone |
| `work/scenery-tour.mjs` (new) | Takes the pictures of the looks in the lab. They go to `cache/scenery`, stay on this computer and are not in git |
| `work/places-demo.json`, `work/places-browser.cjs` (new) | The demo and the browser test |
| `work/campaign-sim.lua` | New expect options `places=1`, `tour=1`, `clock=N`, `roadshots=0.5,0.8`, `linger=N`. It closes the "COMPLETED!" screen at the end of a leg and chooses the road in a leaving event |

**Shared files changed, for Codex:** `server.mjs` (`GET /api/scenery`, `pictures` in the campaign catalog) and `.gitignore` (one more demo).

**Tests can run side by side now.** Every server and browser test takes its port from `STUDIO_TEST_PORT` (3498 if not set). Lab runs still go one at a time.

**Seen in the game (isolated lab, rendered frames, never the live install)**

| What | Result |
|---|---|
| Different towns in one story (`work/places-demo.json`) | Lake Tahoe, Sutter's Mill and City of Rocks looks, each at the right time |
| Different roads in one story | California forest and desert, each at the right time |
| A town's own arriving page | Own title and text: "ARRIVING AT GAS STOP", "ARRIVING AT DRY LAKE" |
| The page that lets one traveler get well | Shown, with the living travelers as buttons |
| A town's own leaving page | "LEAVING HARBOR CITY" with its own text, in two runs |
| Weather from a scene | Heavy rain on the page, on the road after it and in the next town that day. Thunderstorm, snow, blizzard, mist and dream sky on the page |

**Only built or simulated, not seen in the game**

- That the traveler chosen on the arriving page really gets better.
- The services of a town standing in the right spot in looks other than Fort Kearny's.

**Limits**

- **Preview pictures: all of them since later the same day** (37 roads, 61 towns). Two looks turned out to be empty and are gone from the list: the road `HotDesert` and the town `FortWallaWalla`. `node work/scenery-tour.mjs` takes missing pictures, eight towns and eight roads per run, about four minutes. The pictures are in this folder's `cache/scenery`; another checkout needs its own.
- **Roads under about 80 miles may never show their look.** The picture changes late on the road. The Studio says so next to the button.
- **Some towns and roads do not meet at the same height.** City of Rocks onto the desert road left a piece of the town hanging in the sky for a while.
- **No real dust storm on a scene's page.** The game's strongest dust is only a slight warm haze there. Dust in the air, heat, rainbow, shooting stars and northern lights do not show at all, so the menu no longer offers them. Stories that already use one keep it and still build. Two choices are renamed after what they really show: "Light rain" is now "Faint rainbow" and "Dust storm" is "Dusty haze".
- No picture of the owner's own as a town's backdrop yet ("later" in the gameplan).

**Tests passed:** `scene-effects-test`, `story-import-test`, `atlas-test`, `map-asset-test`, `test-family`, `campaign-server-test`, `journey-server-test`, `combined-server-test`, `independent-test`, and in a browser `places`, `campaign`, `campaign-story`, `story-board`, `story-import`, `route-board`, `branch` and `event`.

**Tests that fail, both from before this step:** `place-test.cjs` clicks buttons the redesigned editor no longer has. `atlas-browser.cjs` expects a Default profile without the family quest.

**No lab run of this step reached its finish.** One run of the demo ended during the third scene's day when its time was up. The next one, all three weather tests and the picture tour stalled on the road, at 105, 218, 305, 349 and 413 miles. That was open question 2 in the findings. **Answered since:** wear breaks a square of the wagon, the thing on it no longer fits, and the game waits for the player to repack. The lab's probe never looked. Codex drove the same demo to its finish by repacking. A player sees the message and can go on.

**Next:** step 3 of the gameplan, items (session 15).

## Session 14: naming who leaves and who comes back (Claude, 2026-12-22)

A choice can say **Ellen leaves** and **Ellen comes back** instead of leaving it to chance. It works in the Studio, in story scripts, in the Story map's play-through and in the real game.

- **In the Studio:** under "What it does", *Someone leaves* and *Someone comes back* have a list with the names of the party. "Anyone but the leader" and "whoever left last" are still there and work as before. Naming people needs a fixed party. Without one the panel says so.
- **The leader can never leave.** The Studio refuses it with a message.
- **Taking a traveler out of the party** keeps everybody else's name right, also after Undo. Choices that named the one who is gone ask for somebody else.
- **In a script,** "Ellen leaves" is Ellen. Part of a name is enough when only one traveler has it ("Oda" for Mother Oda). An unknown name, the leader, or a name two travelers share gives a message with the scene number and the line. "Someone leaves" is a random traveler. The warning about people picked by chance is gone.
- **What happens when it cannot:** see [docs/FINDINGS.md](docs/FINDINGS.md), "What a choice can do". In short: nobody moves, and the rest of the choice happens.

**The lab found a mistake the offline tests could not.** The project's notes said travelers are numbered from 1. In the game they are 1, 2, 4 and 8. The first pack sent away Ellen and Rusty and left Audrey behind. The offline test now counts the way the game does.

**Files**

| File | What |
|---|---|
| `public/scene-rules.mjs` | `person` on the leave and return effects (place 2 to 4 in the party), its messages and words, and the model. `partyOf`, `personName` and `personRemoved` are new |
| `scene-effects.mjs` | The event steps for a named person. `travelerNumber` turns a place into the game's number |
| `public/choice-panel.js`, `public/story-board.js`, `public/story-play.js`, `public/campaign-editor.js`, `public/workshop.js` | The list of names, the names on the cards, who really left in the play-through, taking somebody out of the party |
| `story-import.mjs`, `journeys.mjs` | Names in scripts, the check before staging |
| `work/who-leaves-demo.json`, `work/who-leaves-lab.mjs` (new) | A family of four who leave and return in another order, and the lab check: play it, then go on from the game's own save in a fresh process |
| `work/choices-verify.mjs` | Says by name who is away, and compares the story's list with the game's own |

**Seen in the game (isolated lab, never the live install)**

`node work/who-leaves-lab.mjs` builds the demo, plays it, then goes on from the game's own save in a fresh process. Both runs reached the finish. After every choice, the people away in the game's save were the ones the story says.

| Scene | What the choice does | Away after it, in the game's save |
|---|---|---|
| Seven o'clock | Ellen, Rusty and Audrey leave | Ellen, Rusty, Audrey |
| Still gone | Rusty leaves again | No change |
| Rusty first | Rusty comes back, from the middle of the list | Ellen, Audrey |
| Whoever left last | Someone comes back | Ellen |
| One more bet | Rusty leaves again | Ellen, Rusty |
| The song | Ellen comes back | Rusty |
| A table for four | Rusty comes back, twice in one choice | Nobody |

**After a save and a load** (from the morning when all three were away, with other choices): Audrey and Rusty come back in one choice and Ellen stays away. Then "whoever left last" brings Ellen. Bringing Ellen back once more changes nothing, and Rusty stays away until he is named.

**Tests passed**, all after the last change: `scene-effects-test`, `story-import-test`, `atlas-test`, `map-asset-test`, `map-marker-test`, `test-family`, `campaign-server-test`, `journey-server-test`, `combined-server-test`, and in a browser `story-import`, `story-board`, `campaign-story`, `campaign`, `route-board`, `branch`, `event` and `places`. The older projects in `work/` compile to exactly the same files as before this step.

**Limits**

- Campaigns imported from a script before today keep their random travelers. Import the script again, or pick the names in the Story map.
- Someone who died, a new leader, and somebody away for the game's own breakdown event are only simulated.
- The demo does not use a random leave, so this run did not show one.
- **No imported story has run in the game yet.** The lab run used the demo.

**Next:** a first lab run of an imported story, Vegas Vacation.


## Session 15: items (Claude, 2026-12-22)

Step 3 of the gameplan. A story can have its own things: a road flare, a bottle of tonic, a fake badge. Each has a name, a text, a picture, a price, a stack and a size in the bag. Shops of the story sell them, scenes give, take and ask for them, and using one changes how the travelers feel and can be remembered by the story.

**In the Studio**

- A campaign has a new page, **Items of this story**. "＋ Item" makes one. The picture is one of the game's 46 item pictures or the owner's own (PNG, JPEG or WebP), fitted into the room it takes in the bag.
- **Sold in** lists the towns that have a shop, with the number of stacks and the price the player will see there.
- **Using it** works for one traveler or for everyone, raises or lowers stats, and can add to something the story remembers.
- Own items appear in the starting supplies and in every item list of the Story map, marked "this story".
- An item that is still used somewhere cannot be removed. The Studio says where it is used.
- **Story scripts:** a [New item] in a script becomes a real item, with the price, the text and the look from the script's table. Before, a script had to make do with one of the game's own.

**Seen in the game (isolated lab, never the live install)**

`work/items-demo.json` has five items. These are from the game's own saves and pictures.

| What | Result |
|---|---|
| Shop | Flare, tonic and jerky on the counter with picture, text and price. The flare has its own picture, the other two borrow one from the game. "Out of stock" after the last stack |
| Buying | 3 flares for $14 and 2 bottles for $24, $462 left of $500 |
| Starting supplies | 30 jerky in the bag from the first day, and eaten as food |
| Using | The tonic, for one traveler: Lou's health 6 to 5, morale 4 to 6 (the maximum), nobody else changed. The flare, for everyone: Ray's morale 4 to 6, Lou already at 6. One less in the bag each time |
| Scenes | One gives the lucky coin, one takes a flare, one asks for the coin |
| Remembered | The save counts one bottle of tonic. In another run the traveler drank the tonic on day 1, and a choice on day 3 that depends on it led to the page for that ("The tonic makes the road very wide."). |
| Messages | "-1 Mystery tonic", "Lou Health -1", "+1 Lucky coin", each with its own icon |
| The bag | The wagon view shows own items with their pictures, own or borrowed, in the size they were given (one square, and two high), with the number in the stack. |
| Fresh start of the game from its save | A new process loaded the save: 1 flare, 1 tonic, 1 coin, as saved. Another flare was used and the journey reached its finish |
| The original trail with the same pack | Its first shop sells its own 12 goods and nothing of ours |

**Only built or simulated, not seen in the game**

- That traders never ask for an own item. It is on the game's list of things they do not ask for, but no trade was opened.
- The question and text shown when the player uses an item from the bag by hand. The lab used it directly.
- The sizes other than one square and two high.
- No imported story with its items has run in the game yet.

**Files**

| File | What |
|---|---|
| `own-items.mjs` (new) | The compiler: rows, texts, use events, pictures |
| `public/item-rules.mjs` (new) | The rules and messages the editor and the compiler share |
| `public/items-editor.js` (new) | The Items page |
| `native-campaign.mjs`, `native-campaign-assets.mjs`, `campaign-story.mjs`, `scene-effects.mjs`, `public/scene-rules.mjs`, `journeys.mjs`, `server.mjs` | Own items in shops, supplies, scenes and pictures |
| `story-import.mjs` | [New items] of a script |
| `scenery.mjs` | Two empty looks taken off the list |
| `work/items-demo.json`, `work/own-items-test.mjs`, `work/items-browser.cjs`, `work/items-verify.mjs` (new) | Demo, tests, and the check of a lab run |
| `work/native-campaign-lab.mjs`, `work/campaign-sim.lua` | `--buy` and `--use`: the probe shops and uses items. `--no-wear` for picture tours |

**Run it again:**

```powershell
node work/native-campaign-lab.mjs work/items-demo.json --no-wear --buy=own-flare:1,own-tonic:1 --use=1:own-tonic:2,3:own-flare:0
```

It prints a folder. Then `work/test-campaign.ps1` with that pack and `-Phases story,stock`, and `node work/items-verify.mjs <folder>`. The folder's `reload-expect.txt` is for the second run, from the save, checked with `--reload`.

**Tests passed:** `own-items-test`, `scene-effects-test`, `story-import-test`, `map-asset-test`, `atlas-test`, `test-family`, `replay-report-test`, `campaign-server-test`, `combined-server-test`, `journey-server-test`, and in a browser `items`, `places`, `campaign`, `campaign-story`, `story-board`, `story-import`, `route-board`, `branch` and `event`. Older failures, unchanged: `place-test.cjs`, `atlas-browser.cjs`.

**Two mistakes found on the way**

- Browser tests whose server could not start ended without an error and without having checked anything. They now fail and say so.
- Ending a lab game from outside left the lab's own pack replaced, because the file was still locked. The runner now waits and tries again.

**Merged:** Codex's branch `codex/relationships` up to 6715660 (silent runs, replay from a save, repacking).

**Next:** a first lab run of an imported story, then step 4 of the gameplan, minigames.

**Two more story scripts (merged 2026-12-22)**

`docs/stories/jay-and-silent-bob.md` (5 chapters, 35 scenes, 96 choices, 5 endings) and `docs/stories/harold-and-kumar.md` (5, 33, 87, 5) were written in a session of their own and merged from `worktree-film-story-scripts`. That makes ten scripts. `story-import-test` and `story-import-browser` pass with all ten; the browser test now also takes `STUDIO_TEST_PORT`. Neither story has been played in the Studio page or in the game yet.

## Session 16: the first imported story in the game (Claude, 2026-12-22)

Fear and Loathing, read from its script into a campaign, was played in the isolated lab from Los Angeles to Home. Details and evidence are in `docs/FINDINGS.md` ("Story scripts", "The lab's loop", "The road under a story", "Scenery").

**What was seen in the game**

| What | Result |
|---|---|
| Scenes | 30 of 37 (the rest are on other branches), in order, in the right town, one a morning. Ending 5.4c "The honest one" |
| Choices | Money, items and remembered facts after every choice as the script says (`work/choices-verify.mjs`, exit 0 over the whole trace) |
| Own items | The Mystery case is given in 1.1 and handed over in 5.3. The Portrait is bought in 4.2a |
| Closed choices | Greyed out where the story says so |
| Arrival | Home on day 73, and the profile records the campaign as finished |

**How it was put together:** days 1 to 45 are from one run, days 46 to 73 from a second run that went on from its save. The first run itself was lost on day 56 to dysentery. No single run has gone from start to end.

**Fixed**

- Small parties started with $100 too much. Empty places in the party no longer bring the goods of their class (9552151).
- The Studio's note on food counts what a story really has, and four stories hand out food where theirs could not be paid for (7ca86e5, 650ff28).
- Lab probe: it forced its way out of towns while the game held a pause, and a later page then took no choice. Not a fault of the game or a story (926a77d).
- Lab probe: a starved party counted as "reached Home" (926a77d).
- Lab probe: pages without scenery after a town shop. It now waits until the shop is really open. It also gives medicine at health 3 instead of 2.

**Not done, found on the way**

- A story does not notice when a companion dies. Gonzo was dead for the last nine scenes and still spoke in them.
- No story gives medicine, and dysentery came in every long run.
- A story item can be left behind when the wagon is full.
- The other branches and endings of Fear and Loathing, and the other nine stories, have not run in the game.
- Why the game sometimes needs more than 60 seconds to leave a town.

**Lab notes for the next story:** `work/story-lab.mjs docs/stories/x.md --picks=… --buy=… --restock=…` builds a trial folder. Use `-Seconds 1500` for 70 days. Buy Medicine, keep `keep:` low, and look for "left behind", "forced", "not drawn" and "the journey was lost" in the log.

## Session 17: Vegas Vacation in the game (Claude, 2026-12-22)

The second imported story, and the first to reach Home in one unbroken run. The numbers are in `docs/FINDINGS.md` ("Story scripts" and the lines on dysentery).

- **Seen in the game:** 28 scenes to the ending "Dinner", then 11 scenes from a save of day 43 to "The ice fact". Money, remembered facts and who is away were right after every choice. Text and choices fit on the four pages looked at.
- **A third run** from the same save, with the third choices in 4.3 and 4.4, brought everybody back by name as well. It ended on day 61 in scene 5.2, not at Home: it was told to pay $1000 there and the party had $850, so the game kept the choice closed. That was a mistake in the plan of the run, which left out what the shops cost. The ending "The long way round" has not been seen.
- **Illness is the weak spot.** Hygiene falls to 0 by day 53, dysentery follows, and somebody died in both runs.
- **Two faults in the lab probe, not fixed:** `picks=` loses a scene title with a colon in it ("Meanwhile: dinner for two" took choice 1 instead of 3, the only failure the runner reported), and it looks after traveler 1 nearly always.
- **Not run:** the endings "Four cars" and "Quiet car", and the story with the medicine and clothes that are being added.

## Session 18: stories that notice a death (Claude, 2026-12-22)

**Built.** A traveler of a fixed party can have a scene for when they have died (`party[i].death`), and choices can ask whether somebody is alive, dead or with the party. In the Story map: "If a traveler dies" in the panel of the story, a tag on the card, and a "dies" button in the play-through. In scripts: the Setup row "If someone dies" and conditions like "(needs Gonzo alive)". 25 new scenes in nine scripts, and medicine in all ten. Fear and Loathing and Salt and Silver start with 18 tools instead of 21 to make room.

**Changed files:** public/scene-rules.mjs, public/choice-panel.js, public/story-board.js, public/story-play.js, scene-effects.mjs, campaign-story.mjs, journeys.mjs, story-import.mjs, docs/stories, work/deaths-demo.json, and the tests scene-effects-test, story-import-test and story-import-browser.

**Passed:** scene-effects-test, story-import-test, campaign-server-test, journey-server-test, combined-server-test, own-items-test, story-import-browser, story-board-browser, campaign-story-browser.

**Seen in the game (isolated lab):** Gonzo's scene, from a save after his death (to Home) and from a save of the evening before it (cut off by the time limit after the next town). Then `work/deaths-demo.json` with `work/deaths-lab.mjs`: Ellen away, Rusty dead, Clark and Ellen dead. All three reached Home and every choice matches the saves. Then Vegas Vacation, built from 45fc234, from a save of day 34 with Ellen, Rusty and Audrey away until days 46 and 47: no death scene. The run reached Home on day 66 and all 14 choices match the saves. At the end Clark had 3 health and the others 2, with the old amount of medicine and clothes.

**The lab found a fault that no offline test could:** `IsCharacterAlive` says no about somebody who is away, so a death scene came when somebody had only left. That would have ended Vegas Vacation, Blow, Salt and Silver and The Last Full Tank too early. Fixed, and the offline test now fails with the old way of asking.

**Also:** more clothes, because dirt brings the dysentery that kills people (found by the Vegas Vacation session). Four stories had none. Salt and Silver starts with 15 tools instead of 21 to make room for medicine and clothes. Two faults of the test player are fixed (`work/campaign-sim.lua`): picks for scenes with a colon in the title, and it now treats the weakest traveler first instead of the first one.

**A fault of my own, found by playing it:** the new medicine left no room for flour in Vegas Vacation and Blow, and Audrey starved on day 39. This is in develop since pull request 3 (1dedd4f). Fixed on claude/native-trails with fewer tools at the start (15 and 21), and there is a test for it now (`work/wagon-room.mjs`, `work/food-room.mjs`, `work/story-import-test.mjs`). Vegas Vacation was then played from Chicago to Home with the new amounts (trial 3gwm1L): 28 scenes, all as in the saves, everybody alive, health 6, 3, 6 and 2 at the end and never below 2, 8 Clothes and 11 Medicine used (some of it bought). One run, so luck has its part. Blow has not been played.

**The test player** (`work/campaign-sim.lua`) uses clothes before medicine now and looks after people every day on the road. The Vegas Vacation session noticed that it left the clothes in the bag.

**Not done:** of the ten stories only Vegas Vacation has been played with the new medicine and clothes. Of the 25 death scenes only Gonzo's has been on screen.

## Session 19 (2026-12-22): minigames: slot machine, blackjack, big wheel, hunting

Step 4 of the gameplan. First the slot machine, then the rest (below).

**What it is:** a choice can now turn out by a minigame, next to luck, a skill check and "depends on something". The slot machine can be played two ways:
- **For money:** each pull costs $1 to $100, the machine takes and pays the money itself, and the player stops when they like. The choice "works" for those who leave with more than they put in.
- **For what the story gives:** three free pulls, with the chance to win that the story sets.

**Where:** in a choice under "How it turns out → Minigame". In the play-through it is played page by page. In a script it is `slots $5` Ahead: … or `slots` Luck 35%: … (docs/stories/README.md). Beavis and Butt-Head 2.1 and Vegas Vacation 3.3 use the second kind without a change to their text. The other minigames their scripts name are still left out, with a note.

**How:** the rules are written once, as steps, in `public/table-games.mjs`. The Studio plays those steps, and `scene-effects.mjs` turns the same steps into pages of the morning event. A new table game is a new entry in `GAMES` there.

**Changed files:** public/table-games.mjs (new), public/scene-rules.mjs, public/choice-panel.js, public/story-play.js, public/story-board.js, scene-effects.mjs, story-import.mjs, server.mjs (serves the new file). Tests: work/games-demo.json and work/games-lab.mjs (new), scene-effects-test, story-import-test, story-import-browser, story-board-browser, choices-verify, choice-model, campaign-verify, campaign-sim.lua.

**Passed:** scene-effects-test (400 plays of the demo, 1,468 game pages compared with the rules), story-import-test, own-items-test, journey-server-test, campaign-server-test (second try, see FINDINGS), combined-server-test, story-import-browser, story-board-browser.

**Seen in the game (isolated lab, trial yqg2bU):** 40 pulls at $5 ($200 in, $245 out), 40 at $100 ($4,000 in, $5,400 out) and three free pulls that lost. Money, dice and totals agree on every page, the party kept what it won, and the campaign reached Home. The words were read in the frames of the first pages.

**Not seen in the game:** a party that runs out of money at the machine, and leaving a money machine behind. Both are covered by the offline test only.

### Second part: blackjack, the big wheel and hunting

**Blackjack** is played for money only: another card or stay, the dealer draws up to 16, a win pays double. **The big wheel** has the numbers 1, 5 and 20 and a clown that pays nobody. It is played for money, or as one free spin with the chance the story sets. Both are entries in `GAMES` in `public/table-games.mjs`, so the Studio and the game follow the same steps.

**Hunting** is the game's own. A choice names the animal (13 kinds), and if wanted a place (desert, forest, prairie, snow) and whether they keep the meat and pelts. The best shot of the party goes, and it takes ammunition. The choice "works" when something was brought down. The play-through in the Studio only asks how the hunt went.

**In scripts:** `blackjack $5` Ahead: …, `wheel` Luck 40%: …, `hunt Coyote, snow, no meat` Hit: … (docs/stories/README.md). Vegas Vacation 3.2 plays "Be sensible" at $5 a hand, Fear and Loathing 2.5 spins the wheel, and Salt and Silver 3.3 hunts in the snow (by daylight: the game ignores the hour, see FINDINGS). "All of it" in Vegas Vacation 3.2 is still plain luck.

**Changed files:** public/table-games.mjs, public/scene-rules.mjs, public/choice-panel.js, public/story-play.js, public/story-board.js, scene-effects.mjs, story-import.mjs, three story scripts and their README. Tests: work/hunt-demo.json (new), work/games-demo.json, work/games-lab.mjs, scene-effects-test, story-import-test, story-import-browser, story-board-browser, choices-verify, choice-model, campaign-sim.lua.

**Passed:** scene-effects-test (400 plays of each demo, every page compared with the rules), story-import-test, own-items-test, journey-server-test, campaign-server-test, combined-server-test, story-import-browser, story-board-browser.

**Seen in the game (isolated lab):**
- Trial 6vK43b: five games in one campaign, down to an empty purse. Money, cards, wheel and totals agree on every page. With $35 left the $100 machine is closed, with $5 left the $20 wheel is.
- Trial EA3nW8: the same tables in another order, so the wheel got 12 paid spins ($240 in, $80 out) and blackjack a draw. All correct.
- Trial B7g9u6: a deer hunt from a choice. 30 pounds of meat and a pelt in the wagon, all 40 bullets gone, the choice "works". Without bullets the next hunt is greyed out.
- Trial P8kUvE: three hunts in one campaign, played to its end. Deer (70 pounds, three pelts, "works"), a coyote in the snow without a shot fired ("otherwise"), and bison on the prairie that were all missed ("otherwise", 40 bullets gone).

**Not seen in the game:** meat cut down to what one person can carry (offline test only: 104 cases), and a hunt played by hand.

**Next:** keno, the odd games and the dam for Vegas Vacation, or hunting targets with the story's own pictures.

## Codex handoff – silent offscreen replay

Claude, use **work/replay.ps1** for the original Oregon Trail scenario when verifying player-visible behavior. Run it from a configured worktree containing these changes. If your checkout lacks the scripts, fetch origin and use the codex/relationships worktree for testing. Reserve the target lab first. The Codex worktree has a separate work/replay-lab with its own profile and probe. If unavailable, the launcher falls back to work/native-lab. Do not change the other worktree's active branch.

- Launch with pwsh -NoProfile -File work/replay.ps1 -Pack work/trial/<build>/family.pak -Checkpoint work/trial/<run>/input.save -Speed 6 -Miles 27 -Seconds 150 -Repack
- For a recorded trace, supply its saves.txt or campaign .saves file as -Checkpoint and add -SaveIndex 3 to start directly at the third native save (one-based). Use a matching lab pack. All inputs stay under work/ in the invoking checkout. Use no personal saves.
- Speed 1–10 is a travel multiplier. Add -Clock 2 to accelerate transitions and animations between decisions. The script limits the product to 10 and restores the normal clock for choices. The driver waits for actual pages and enabled controls, leaves random events and breakdowns enabled, and never calls EndEvent. Stock choices are automated. It prefers inspecting berries, tries crafting bait, and uses the displayed Leave choice after the bait menu. It uses Hit the trail in the morning hub. Unsupported menus, minigames or towns can time out. A timeout is not a pass. Use -Observe for passive diagnosis and -Repack to move displaced items into free upright slots, never discard them.
- Output goes to the printed work/trial/replay-* folder. Inspect review.html, report.txt, frame-*.png and saves.txt. Check the save after repacking because the first callback can contain the old inventory. The older test-campaign driver still shortcuts unrelated events and cannot demonstrate natural play.
- **Keep all runs silent.** Always pass -nosound and use work/lab-audio.ps1. The game can still open a Windows audio session. Follow work/test-campaign.ps1 to create LabAudio before launch, call Wait-LabGame on the new PID, then dispose after it exits. The helper checks active render endpoints, mutes only that PID, and restores the prior mute state. Never change master volume. A count of zero means no matching session was observed. Never share a lab directory between running tests.

## Codex – custom campaign road stalls (2026-12-22)

Reproduced on Every Mile Different (places-demo.json, Claude e8ecac5). Keep normal terrain, breakdowns, wear and travel events enabled. A damaged square can displace an item. A paused wagon with no pending event can be waiting for Inventory Overflowed. The normal player can choose Repack. Changing the road or switching to Tutorial would hide this test case.

Build and replay from the repository root in a disposable lab. Substitute the directory printed by the first command for BUILD.

```powershell
node work/native-campaign-lab.mjs work/places-demo.json
pwsh -NoProfile -File work/replay.ps1 -Pack work/BUILD/StudioCampaign_P.pak -Campaign work/BUILD/campaign-expect.txt -Clock 4 -Speed 1 -Miles 120 -Repack -Seconds 300
```

- For a repeatable checkpoint add `-Checkpoint work/trial/replay-ID/saves.txt -SaveIndex 6`. Index is one-based. Check report.txt for the save you want. Miles are relative to the loaded position. To test the final approach set Miles to the distance remaining from the starting integer mile. Success requires the native ARRIVING AT event for the configured finish when there is no further travel tick. This checks arrival only, not the victory screen. Keep the same pack and campaign file. The runner uses -nosound and verifies mute on the lab PID. Review review.html, frames and raw saves locally.
- The replay selects enabled map pins and answers stock encounters through their widgets. If cargo is already unplaced during Rocky Road, finish the encounter before waiting for the popup. With -Repack the runner presses Repack, moves one stack at a time into a game-approved upright space and returns to travel. It stops if no space fits. It never discards cargo. The report checks the entire affected item count in the following save. A missing stack failed the negative test.
- Both rendered drivers now load work/lab-cargo.lua through their PowerShell launchers. Keep the helper with both probes when merging. Use replay.ps1 for natural testing. The older test-campaign.ps1 still shortcuts other events and was not used for this evidence.
- Evidence from overlapping native checkpoints on the Gas Stop branch follows. Mile 52 displaced one of three maps. Repack at (2,2) preserved all three. Travel passed 105 and 218 via Dry Lake. At 258 Rocky Road displaced ammo and a map. The next save had 39 ammo and all three maps back aboard. The replay passed Radio Hill. Dust Devil at 317 took over 110 ticks after Ray was selected. Let the search finish without resending the choice. Reloading at 309 with -Miles 51 reached the native ARRIVING AT NEON CITY event at 360. The Mirage Motel branch and Claude's older pauses without UI evidence remain unverified.
- Run `node work/replay-report-test.mjs` for the save-check regressions. Keep native saves and captures under ignored work/trial.
- Final repeat passed in one run from mile 227, day 14 to the Neon City arrival event at mile 360, day 22 (-Miles 133 -Clock 4 -Speed 1 -Repack). The 43 frames and native saves are local in work/trial/replay-13869754-1e41-4da6-9af6-212720570331. Save 3 verified both recovered item totals.

## Codex – eight additional campaign scripts

The [story index](docs/stories/README.md#additional-scripts) links scripts 11–18 in the requested order. These are new plots with original characters inspired by the eight movie selections. The first ten scripts are unchanged. Use Story from a script in the Workshop. Importing a draft creates a new project.

- Next of Kin for Hire follows a pretend RV family and a displaced tenant. This Side Uphill delivers a miniature town. Lost Property at Noon follows a Vegas parade investigation. Dead Air Buddies takes a recorded auction to a radio station.
- Photo Finish uses race standings and rival agreements. High Fidelity Mufflers turns an ice cream truck into a band. Rush Copy races a campus film to a jury. Please Hold for Earth gives a stranded alien a phone connection.
- Each has five chapters, eleven roads, one custom item, four remembered values, a branching map, 31 scenes including five endings, and 64 choices. To check the optional subplot choose the third option at 1.4 and 2.1, try the Composure check at 3.1, then follow the unlocked choices at 4.4 and 5.3.
- Run `node work/story-import-test.mjs`. All 18 passed offline import, campaign and story compilation, text checks, simulated play and replay. 3,000 runs per story plus targeted ending checks. The eight new drafts also require every choice outcome. The seeded test now uses Math.imul to keep the low bits of the integer multiplication.
- Still to test in the native lab: timing and town triggers, item art, portraits, layout and save continuity. The importer uses the sail wagon. Custom vehicles and moving rivals are represented in the writing. Clock times are narrative. Use muted offscreen replay with stock encounters enabled. No game packs or live saves changed here.

## Codex – story expansion master plan and next Claude task

Read [STORY_EXPANSION_MASTERPLAN.md](STORY_EXPANSION_MASTERPLAN.md), especially [Claude handoff](STORY_EXPANSION_MASTERPLAN.md#claude-handoff) and [Flagship](STORY_EXPANSION_MASTERPLAN.md#flagship). This is a planning update. No new engine behavior is claimed.

**Claude, start with integration and a native baseline.** Fetch origin/codex/relationships and origin/develop. Preserve your food and tools changes alongside all 18 scripts and the new outcome coverage tests. Reconcile docs/stories/README.md and work/story-import-test.mjs carefully. Run both offline checks in the plan. Use an isolated muted offscreen lab with normal stock encounters to compare Bo's mailbox path against a run without the mailing list. Verify Tenant, placement and counts of items, party, town, money and available choices before and after reload. Report the first discrepancy, exact commit and checkpoint indices here.

Claude leads native integration, compiler, vehicles, scenery, UI and packaging. Codex leads the story expansion, social and quest logic, Studio preview and replay assertions. Coordinate shared files before parallel edits. First milestone is the working Next of Kin for Hire sequence. Defer mass expansion until the save contract is proven.
## Codex – Next of Kin for Hire story pass

The owner asked for story events and text development only and asked to hold game-file changes. Keep this pass in docs/stories/next-of-kin.md and other story documents. New material adds the Inez envelope consent fork, Bo's address-card scene, Inez's table and key-ledger branches, and expanded scene notes for the casting office, first night, Inez's cupboard, roadside key, publicity rehearsal and return visit. Update the script index only when scene counts change. The current script index lists 36 scenes and 78 choices. The expanded scene notes are prose and are not importer scenes. Run node work/story-import-test.mjs next-of-kin after every script change. Do not modify engine, UI, assets, saves or packs. Wait for the owner's instruction before updating GitHub.

## Session 20 (2026-12-22): Codex's eight stories brought in (Claude)

The owner asked for it ("Bring them in"). `origin/codex/relationships` (8d3e2c5) is merged into claude/native-trails, without conflicts. That brings scripts 11 to 18, the expansion plan and the outcome check in `work/story-import-test.mjs`.

**What did not fit, and what was changed in the eight scripts.** They were written before stories had to notice a death and before the food was measured, so all eight failed the import test.
- A scene for every traveler who can die, 19 in all, with the Setup row "If someone dies" and the group in the story map. They follow rule 13: no place, no cause, nothing that only some players saw. **Codex and the owner: these texts are drafts by Claude in your stories. Change them as you like.**
- Tools, medicine and clothes at the start. The numbers and why are in docs/FINDINGS.md ("Story scripts"). Do not give Next of Kin for Hire more than 15 Toolbox.
- The scene counts in the story index. Nothing else in the eight stories was touched.
- `work/story-import-browser.cjs` expected ten scripts. It now takes every script in the folder.

**Checks, all passed:** story-import-test (18 scripts, 3,000 plays each, every choice outcome in the new eight, a death on any morning), replay-report-test, scene-effects-test, own-items-test, campaign-, journey- and combined-server-test, story-import-browser (the server reads and checks all 18), story-board-browser, and food-room for the eight.

**Not done:** of the first step of Codex's hand-off, playing Next of Kin for Hire in the lab once with and once without the mail for Bo, the first half is done (2026-12-23, table in session 21). The run without the mail is still open. So is everything in STORY_EXPANSION_MASTERPLAN.md: it is a plan, and the owner has not said yes to its size.

## Session 21 (2026-12-22): several scenes on one morning, and stories of 200 scenes

**Why.** The owner wants 200 scenes in each of the 18 stories (661 at the start). The road has room for 30 to 35 mornings, so 200 scenes one a morning would mean most of them are never seen. Longer roads would upset food, illness and wear, which are tuned.

**New: a scene can come right away.** `right away` instead of a town in a script, "Right away" among the towns or in the "When" list in the Story map, `scene.now` in a project. It follows the choice that leads to it on the same morning. Not possible for the opening scene and for the scene after a death.

**Tested**

- In the test copy of the game: `work/right-away-demo.md`, 10 scenes on 3 mornings, with a slot machine, luck, someone leaving and coming back on one morning. Order, days, money, items and remembered facts all as expected (60 checks against the saves).
- A made-up story of 202 scenes in the test copy: starts, saves, shows its pages without delay.
- All tests of the script reader, the scenes, the items, the reports, the three server tests and the three browser tests.
- Not tried: quitting the game between two pages of one morning.

**New tool:** `node work/story-weave.mjs docs/stories/<story>.md <file with new scenes>` sorts new scenes into a script, redirects old choices, draws the story map again and corrects the index.

**Second new tool:** `node work/story-stats.mjs docs/stories/<story>.md --like=<older copy> --write` plays a script 4,000 times and sets the numbers that endings and choices ask for, so that they are reached as often as in the older copy. More scenes give more of everything that is remembered, so without it every ending would be open.

**The 18 stories at 200 scenes**, in the order of the index. All 18 are written, tested and pushed (3,600 scenes), and since 2026-12-23 each has been played in the test copy from its first page to an ending: 1,777 scenes shown, 9,502 checks against the saves, no mismatch. Not played in the game: the other ways and endings, and every scene for a death except Gonzo's.

| Story | State |
|---|---|
| 1 Fear and Loathing | 200 scenes, 588 choices. Played in the test copy from start to finish: 81 scenes on 70 days, 437 checks against the saves, all right |
| 2 Vegas Vacation | 200 scenes, 575 choices. Played in the test copy from start to finish: 97 scenes on 65 days, 522 checks, all right. The first try stopped on day 24 at a choice that costs food the family had eaten by then (see docs/FINDINGS.md) |
| 3 Beavis and Butt-Head | 200 scenes, 577 choices. Played in the test copy from start to finish: 84 scenes on 64 days, 450 checks, all right |
| 4 Salt and Silver | 200 scenes, 576 choices. All script tests pass. Played in the test copy from start to finish: 92 scenes on 69 days, past November 16, 494 checks, no difference |
| 5 The Last Full Tank | 200 scenes, 583 choices. All script tests pass. Played in the test copy from start to finish: 77 scenes on 66 days, 438 checks |
| 6 EuroTrip | 200 scenes, 577 choices. All script tests pass. 11 checks that could never fail are hard ones now (see docs/FINDINGS.md). Played in the test copy from start to finish: 83 scenes on 85 days, 415 checks |
| 7 The Long Way North | 200 scenes, 597 choices. All script tests pass. Played in the test copy from start to finish: 75 scenes on 68 days, 402 checks |
| 8 Blow | 200 scenes, 579 choices. All script tests pass. Played in the test copy from start to finish: 95 scenes on 93 days, 507 checks |
| 9 Jay and Silent Bob | 200 scenes, 585 choices. All script tests pass. Played in the test copy from start to finish: 86 scenes on 68 days, 443 checks |
| 10 Harold & Kumar | 200 scenes, 582 choices. All script tests pass. Played in the test copy from start to finish: 91 scenes on 55 days, 493 checks |
| 11 Next of Kin for Hire | 200 scenes, 560 choices. All script tests pass. Played in the test copy from start to finish, the way with the mail for Bo: 102 scenes on 63 days, 539 checks. The way without the mail has not been played |
| 12 This Side Uphill | 200 scenes, 568 choices. All script tests pass. Played in the test copy from start to finish: 116 scenes on 62 days, 609 checks |
| 13 Lost Property at Noon | 200 scenes, 568 choices. All script tests pass. Played in the test copy from start to finish: 116 scenes on 62 days, 615 checks |
| 14 Dead Air Buddies | 200 scenes, 569 choices. All script tests pass. Played in the test copy from start to finish: 116 scenes on 62 days, 611 checks |
| 15 Photo Finish | 200 scenes, 570 choices. All script tests pass. Played in the test copy from start to finish: 117 scenes on 63 days, 635 checks |
| 16 High Fidelity Mufflers | 200 scenes, 568 choices. All script tests pass. Played in the test copy from start to finish: 116 scenes on 62 days, 620 checks |
| 17 Rush Copy | 200 scenes, 562 choices. All script tests pass. Played in the test copy from start to finish: 116 scenes on 62 days, 632 checks |
| 18 Please Hold for Earth | 200 scenes, 565 choices. All script tests pass. Played in the test copy from start to finish: 117 scenes on 62 days, 640 checks |

## Session 22 (2026-12-23): a visual stage editor, and the way in for games made in Unreal

**Why.** The owner asked for "a scene editor like the renpy images and action editor", or else Unreal for minigames, "that really what i want to focus on now". The first needs no Unreal: the game has stage directions of its own. For the second, the way into the game had to be found.

**New: the stage of a scene.** Story map, click a scene, "Open the stage". A picture of the place as the game's camera sees it. Drag people to where they stand, click one to let them walk, speak, take a pose, show an effect or leave. Put objects down, move the camera, fade to black, wait, play a sound, shake. A timeline shows what happens when; it plays in the editor, and also in the story's play-through ("Skip" and "Stage"). In the game the steps play before the scene's page. Limits are checked while editing: 32 people a morning, three lines a bubble (longer lines become several bubbles), nobody speaks who is not there.

| File | What |
|---|---|
| `public/stage-rules.mjs` (new) | What can be on a stage, checks, sentences for each step, camera math, times. Used by the server, the editor and the tests |
| `stage-nodes.mjs` (new) | Turns the steps into nodes of the story's morning event |
| `stage-assets.mjs` (new) | Adds the story's own places to the game's table of places |
| `stage-sprites.mjs` (new) | Reads looks, poses and object pictures from the game's files. They stay in `cache/` and are never committed |
| `public/stage-editor.js` (new) | The editor, and the player for the play-through |
| `campaign-story.mjs`, `native-campaign-assets.mjs`, `journeys.mjs`, `server.mjs`, `public/story-board.js`, `public/story-play.js`, `public/index.html` | Connect it. Stories without a stage compile to the same bytes as before |
| `work/stage-test.mjs`, `work/stage-browser.cjs`, `work/stage-demo.json` (new) | Tests without the game, and a small story with a stage in every scene |
| `work/campaign-sim.lua`, `work/campaign-verify.mjs`'s input in `work/lab-expect.mjs` | The probe takes frames while a stage plays (`stageshots=N` in the expect file) and notes where people are (`stagetrack=1`). The checker knows scenes that come on the same morning |
| `work/scenery-tour.mjs --empty` | Pictures of the places without the party, for the editor |
| `work/script-hook-lab.mjs` (new) | The proof for Unreal minigames, see below |

**Seen in the game** (test copy; the last run was a whole journey with six staged scenes, every check passed): people walking in, talking, leaving and coming back; travelers walking off and back; fades; eleven cameras; the five effects, on people and at a place; the objects in the list; long lines split into bubbles. The editor's times are within 0.7 seconds of the game's.

**Not seen in the game:** the sounds and the shaking are sent but nobody has heard or seen them. A stage with a traveler who died is only tested without the game.

**Games made in Unreal: the first test game runs in the game.** A story's morning event can name a Blueprint from our own pack. The game loads it, starts it, and waits until it says "go on". Seen with a copy of the game's own empty event Blueprint under a new name. What it takes is in docs/GAMEPLAN.md, step 4: Unreal Editor 4.27. It is installed on the owner's G: drive since 2026-12-23 (docs/FINDINGS.md, "Installing Unreal Engine 4.27"). An add-on for the editor builds minigames from a text file, without clicking (unreal/README.md, `work/unreal-games.mjs`, 35 seconds from text to game files). The first one, a page with a button, was played in the test copy (`work/unreal-game-lab.mjs`): the page came up, the button closed it, the story went on to its end. Next: won or lost comes back to the story, then a real game. 4.26 is there too and is the wrong version.

**Checks, all passed:** stage-test, stage-browser (also three at once), story-board-, story-import-, places- and items-browser, campaign-, journey- and combined-server-test, story-import-, scene-effects- and own-items-test. The 18 stories and four demos compile to the same bytes as before the change. Do not give two server tests the same port: set `STUDIO_TEST_PORT` for each when they run side by side.

**Known limits**

- The light, the weather and the height of the ground can differ from the editor's picture.
- Campfire, sign, well, fallen tree and toll gate always stand at the same distance from the viewer. The editor shows them there.
- All 98 empty places are photographed on the owner's computer (2026-12-23), each looked at.
- The empty places are pictures of the game, so they are not in the repository. On another computer run `node work/scenery-tour.mjs --empty` until nothing is missing. Without them the editor takes the picture with the party.
- Story scripts (`docs/stories`) have no lines for a stage yet.

**Fixed the same day:** "Import JSON" refused a project without a story arc ("Invalid story list"), `work/stage-demo.json` among them. A missing list now counts as empty, and `work/stage-browser.cjs` imports that file through the button.

## Session 23 (2026-12-23): the first action game: a car chase

**What there is now.** A choice can be played out as a car chase: the red car goes to the left, the way the trail runs, through slower traffic, with the police behind. The player steers up and down with the arrow keys, W and S, a controller, or two arrows on the screen. Every bump lets the police come closer. Reaching the end is "they get away", the last bump is "they are caught", and each leads to its own text, effects and next scene.

- **In the editor:** How it turns out > Minigame > Car chase, then easy, normal or hard. The play-through asks how it went, as it does for hunts.
- **In story scripts:** `car chase, hard` Away: … ; otherwise … (docs/stories/README.md). Scene 3.3 of Fear and Loathing uses it ("Make him catch you. Then be polite about it."). A story that was imported before keeps its old scene: import it again, or set the minigame on that choice.
- **To build packs with it,** the computer needs the finished files once: `node work/unreal-games.mjs studio` (Unreal 4.27; about half a minute). They are in `cache/`, not in the repository. Without them the build stops and says so.

| File | What |
|---|---|
| `unreal/games/chase.mjs`, `chase-art.mjs`, `studio.mjs`, `won-lost.mjs` (new) | The chase: rules, page, levels, its own pictures. The build with all games. A test page |
| `unreal/forge.mjs`, `play.mjs`, `pixels.mjs` (new) | Rules and pages written short, for Unreal and for tests |
| `unreal/OregonTrailGames/Source/` | The add-on also makes pictures, own versions of Unreal's functions (`OnKeyDown`) and default values. New stand-in `TOTSimulation` |
| `unreal-minigames.mjs` (new) | Puts the finished files into a story's pack |
| `scene-effects.mjs`, `public/table-games.mjs`, `public/choice-panel.js`, `story-board.js`, `story-play.js`, `story-import.mjs`, `native-campaign-assets.mjs`, `journeys.mjs` | Know the new kind. The words of a game that is only played in the real game (hunt, chase) are now in one place, `ask` in `table-games.mjs` |
| `work/chase-test.mjs`, `work/chase-demo.json`, `work/lab-keys.ps1` (new), `work/games-lab.mjs`, `campaign-sim.lua`, `choices-verify.mjs`, `test-campaign.ps1` | Tests, and the probe that drives the car |

**Seen in the game** (test copy, `work/chase-demo.json`, three chases in one story, two of them on one morning; every run also travelled the whole trail to the end):

| Trial | How it was played | Result |
|---|---|---|
| WdOlpG | Test page with two buttons: won, won, won, then lost, won, lost | Passed. In the first of the two runs the checker complained about two scenes on one morning, which the demo has on purpose. It knows that now |
| KF9mPM | The chase, driven by the probe: away on easy, caught on normal, away on hard. With pictures | Passed |
| ZA8ODA | Easy with real key presses (Enter, arrows, W and S, space bar), away. Then away on normal, caught on hard | Passed |
| ZA8ODA again | The finished version with pictures: caught on easy, caught on normal, away on hard. A bumped car is pushed ahead and the red car stays in sight | Passed |

**Checks, all passed:** chase-test (720 chases: a careful player gets away nearly always; somebody who reacts late 98, 58 and 7 times out of 100 on easy, normal and hard; somebody who does nothing never), scene-effects-test (400 stories with chases), story-import-test, story-import-, story-board- and campaign-story-browser, campaign- and journey-server-test, chase-server-test (two stories with chases in one pack), stage-test.

**Not seen yet:** a real mouse on the page's buttons, and a real controller. There is no sound. Fear and Loathing itself has not been played with the chase in it: its script passes every check, and the chase was played in the demo story. On a screen that is not 16 to 9 there are dark bars above and below.
