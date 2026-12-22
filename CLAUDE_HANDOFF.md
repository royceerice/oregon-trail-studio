# Oregon Trail Mod Studio — start here

The current project root is C:\Users\royce\Documents\Codex\oregon-trail-modder. Run commands here. The Downloads copy and dated Codex conversation folder are not the working project.

## Read only what the assignment needs

- Native trails: read work/NATIVE_BRANCH.md, then native-branch.mjs (production compiler), public/workshop.js (branchTools, storeEditor, atlasEditor), and server.mjs (normalizeStudioProject, /api/studio-projects, packProfile). Mode branch is the real native database integration. work/native-branch.mjs is a separate lab CLI.
- Graphics: native.mjs and atlas.mjs inspect or repurpose existing waypoint layouts. work/game-map.lua is an older optional overlay. Neither is the native branch compiler. Look for game assets under cache/extracted/TheOregonTrail/Content/UI/Map and UI/Waypoints. work/api.txt is a large reflection dump, search selectively.
- Other modes: game-trail.mjs handles independent map data, trail-events.mjs handles event-based arrivals, journeys.mjs and trail.mjs handle stories. public/index.html is the main app.
- Families: README_HANDOFF.md, DESIGN_OUTLINE.md, relationships.mjs, save-state.mjs. The older README's blanket GameDB warning predates the tested branch compiler. Keep arbitrary overrides blocked. Only the validated compiler should generate the full merged DB. Preserve the original rows, numeric formatting, string tables, existing progress and conflict checks.
- Example input: workspace/profiles/Default/studio-projects/ash-ford-independent.json. Copy as native branch in the editor to convert. User projects, staging and native-ids are persistent data. Do not edit them for tests.

## Verified scope

New native locations, routes and shops are appended to the stock data in a single override pack. Independence and Fort Kearny are the fixed leg-one anchors. All editor roads use direct waypoint connections. New towns reuse Fort Kearny visuals and services. Dragging towns in Native branch now writes real leg-one map positions. Read native-map.mjs, map-asset.mjs and the integrated graphical regression in work/NATIVE_BRANCH.md. The integration supersedes the pending integration note in CLAUDE_PROGRESS.md. One branch per build. Custom marker textures and curved wagon paths have passed widget checks and isolated offscreen rendering. Independent campaigns, normal UI interaction and legacy save compatibility remain unverified. See work/NATIVE_BRANCH.md for the stock and offscreen tests.

Previous isolated headless run used a newly built editor project. The game traveled 10 miles to Cedar Camp and 7 to Ash Ford. A shop with two offers sold flour for $31. A fresh process restored $187 and 350 flour at mile 17. The probe uses accelerated travel, suppressed events, a shortened visual walk and native save strings. It does not exercise the save-slot menu or rendered pixels.

## Testing and collaboration

Run from the project root in PowerShell. Run these sequentially, with exclusive use of the lab and port 3498.

    node --check server.mjs
    node --check public/workshop.js
    node work/branch-browser.cjs --default
    pwsh -NoProfile -File work/test-editor.ps1

Only run the last command after the browser test passes. An expected conflict rejection is part of the browser test. The PowerShell harness temporarily swaps the pack in work/native-lab and restores it. Inspect work/ash-sim.lua and work/native-lab/editor-travel.log, editor-buy.log and editor-reload.log. The test is specific to the generated fixture. Do not run two lab tests at once. Other regressions include work/atlas-browser.cjs, work/independent-test.cjs and work/event-browser.cjs.

Never play through the game for testing. Do not use Build & Install or Build & Launch against the live installation, touch real saves or change live UE4SS mods for this assignment. Use the isolated lab. Avoid recursive scans or uploads of work/native-lab, cache, workspace or generated test directories. Do not share game binaries or saves.

Agree on file ownership before parallel edits. Prefer a new standalone module and dedicated test if another agent is active. Leave a short CLAUDE_PROGRESS.md in the root listing changed files, tests run and results, limitations and next steps. Keep the shared handoff intact.
