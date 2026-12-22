# Oregon Trail — Mod Studio & Families/Relationships 2.0 (Project Handoff Guide)

## 1. Key Paths
- **Mod Studio Project Root:** `c:\Users\royce\Documents\Codex\oregon-trail-modder`
- **Game Install Root:** `E:\Game Installs\The Oregon Trail`
- **Base Game Pak (UE 4.27, Pak v11, unencrypted, Oodle-compressed):**
  `E:\Game Installs\The Oregon Trail\TheOregonTrail\Content\Paks\pakchunk0-WindowsNoEditor.pak`
- **Installed Mod Output Pak:**
  `E:\Game Installs\The Oregon Trail\TheOregonTrail\Content\Paks\~mods\OregonTrailCustomCharacters_P.pak`
- **UE4SS Live On-Screen & Party Bridge (Lua Mod):**
  `E:\Game Installs\The Oregon Trail\TheOregonTrail\Binaries\Win64\ue4ss\Mods\OnScreenScanner\Scripts\main.lua`
  (writes live rendered `T_*` texture names, `SM_*` meshes, and active `partyActors` every 2s to `cache\live_screen.json`)

## 2. Project Files in `c:\Users\royce\Documents\Codex\oregon-trail-modder`
- `Oregon Trail Mod Studio.vbs` & `launch.bat` — Silent desktop app launcher (`node server.mjs --app` + Edge/Chrome `--app=http://localhost:3477`; auto-exits 3s after window closes via `/api/lifecycle` SSE).
- `server.mjs` — Zero-dependency Node.js backend:
  - Reads UE4 Pak v11 directory index directly in JS.
  - Uses `tools/repak.exe` to unpack/pack UE4 v11 `.pak` files (handles Oodle natively).
  - Pure-JS decoders & encoders for `PF_B8G8R8A8`, `PF_DXT5` (BC3), `PF_DXT1` (BC1), and `PF_G8` (including multi-mip & external `.ubulk` streaming textures).
  - Mod Profiles (`workspace/profiles/<ProfileName>/staging`, `overrides_png`, `locres_edits.json`, `relationships.json`).
- `locres.mjs` — Pure-JS UE4 Locres v3 (`Optimized_CityHash64_UTF16`) reader & patcher for `Events.locres` and `Game.locres`.
- `relationships.mjs` — **Families & Relationships 2.0** gameplay script compiler & Visual Story Node Graph builder:
  - Compiles multi-turn conversations, 4-stage Secret Affair / Cheating on Spouse system, Spend the Night Together (manual/auto), 4 multi-stage quests, Co-Op Grizzly Ambush, Funny Modern Events, In-Game Family Tree & Per-Character 5-Stat Dossier menu, walking banter, and 7 journey side-activity hooks.
  - Outputs patched JSON scripts into `staging/TheOregonTrail/Content/Events/...` and appends string keys to `staging/TheOregonTrail/Content/StringTables/Events/ST_Events.csv`.
- `public/index.html` — Single-page Studio UI (`Live On-Screen`, `Characters` Hub with New Stats, `Family Tree` Page, `Relationships & Story` Builder + interactive SVG `Visual Story & Node Graph`, `UI & Screens`, `Map & Waypoints`, `Trail Scenery & Props`, `Animals`, `All Textures`, `Dialogue & Decisions` Visual Event Tree, Pending Changes Drawer, and 1-Click `Build & Launch`).

## 3. Critical Engine Rules Discovered (Avoid Regressions!)
1. **NEVER modify or pack `TheOregonTrail/Content/DB/GameDB*.json`:** The C++ binary enforces a strict compiled validation check on `GameDB.json`; adding new event IDs or rows causes `LowLevelFatalError: Failure to load game database` at startup. Instead, inject custom gameplay into already-registered scripts (`Trigger/E_StartDay.json`, `Item/E_Item_Guidebook_Wayfinding.json`, `TravelDialog/E_ExampleDialog.json`, `E_Breakdown_00_NewDaily.json`, `Trigger/E_Character_Death.json`, and `Waypoint/E_Way_*.json`).
2. **Always include `UNIVERSAL_EVENT_TAGS` (all 20 region/journey tags) on `E_StartDay.json` and `E_ExampleDialog.json`:** Vanilla `E_StartDay.json` only had `["Tutorial_Tag"]`, which causes route `EventTagFilterGroups` (`Prairies_Tag`, `BlueRiver_Tag`, `Mountain_Tag`, etc.) to block it on normal trail routes! Also avoid forbidden tags (`Demo_Tag`, `NoSpawnInBitterW_Tag`, `NoSpawnInKaboom_Tag`).
3. **Exact JSON Script Syntax:**
   - `GetCharacterStat` takes **stat name first, character second**: `["GetCharacterStat", "Health", "$Char"]`.
   - Valid `SkillCheck` difficulties: `"Easy"`, `"Default"`, `"Hard"` (NOT `"Medium"`).
   - Persistent save-file variables without editing `GameDB.json`: set `"Quest": "TheBand"` on `E_StartDay.json`, write via `SetQuestVariable` (`SetDataFunc: ["Add", "@VarName", N]` or literal integer), and read inside `IfElse.Condition` via `["GetQuestValue", "TheBand", "VarName"]`.
   - New localization strings: append rows to `TheOregonTrail/Content/StringTables/Events/ST_Events.csv` (registered at runtime via `LOCTABLE_FROMFILE_GAME`).


## Journey Workshop
Launch the copy under Documents/Codex. Edit in public/workshop.js. server.mjs stores profile drafts and an active-journey.json snapshot. trail.mjs maps stops to the standard Oregon Trail using the shortest distance to each route start plus GetLocationPreviousDistance. journeys.mjs injects into the normal branch of IfElse#4 on a temporary copy. Map pins are printed on a background texture. Native icons, forks and road geometry remain separate.

A live test confirmed that unregistered quest variable names crash the game at startup. Check QuestVariables in the cached DB before using SetQuestVariable. At pack time save-state.mjs maps the relationship compiler’s legacy TheBand names onto separate S01_Winter keys. SearchCount is reserved for journeys. IfElse#19999 excludes Winter Migration. Do not pack raw staging directly. Existing saves are not migrated.

Roads imports WaypointConnections from the cached DB and saves directed edges in routes. The layout is editable in Studio. Road choices compile to daily menus on the standard Oregon Trail. Native waypoint selection, route distances and wagon movement remain engine controlled.

## Multi-road trails
Build a trail creates an atlas project. The overview uses project-local IDs, starting at the native Independence slot. atlas.mjs binds roads to connected Oregon Trail entries and rejects unrepresentable graphs. Edit each playable layout beneath the overview. Shared templates use the same geometry. Endpoint names replace English localization. Original IDs, miles, services and other exits stay in the simulation. The last town does not end the original campaign. The Lantern Road is an editable example. After a successful native or atlas pack the known standalone Ash Ford test pak is renamed with a disabled extension. No other third-party archive is retired.
