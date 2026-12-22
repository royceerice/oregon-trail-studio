# Native branch startup lab

Run from the project root with the isolated game copy in work/native-lab.

    node work/native-branch.mjs
    node work/verify-branch.mjs

The first command builds Ash Ford by default. Pass a saved independent project JSON path to try another branch. The second command checks ordering and removal protection and restores the demo in the lab. Both commands unpack the generated pack and compare it with the expected database. The startup probe runs separately. Read work/native-lab/report.txt for the most recent startup and report-*.txt for previous runs.

The full database file shadows the stock file only in the isolated copy. All original rows are retained. The game did not expose a separate table merge function. Keep the normal packer's database guard. Never install the lab pack over a real campaign. The --lookup-test variant deliberately moves custom keys before stock keys for zero-index native lookups. It is unsafe for existing saves. Rebuild without that flag before any further testing.

The branch joins Independence to the first town and reconnects every exit to Fort Kearny via ten-mile connectors. New towns use Fort Kearny visuals, events, NPCs and shop inventories. Roads shorter than 40 miles use the direct Map_0_00_Default connection. The cutoff is a prototype choice. Only 7 and 10 miles were exercised in the simulation. Longer roads retain Route04 settings. The independent event editor's single-item prices do not control these shops. The branch manifest is work/native-lab/branch.json. Keep ids-*.json to preserve assigned numbers. Use a different project ID for destructive graph edits.


## Headless simulation regression

After building the default append-only demo, run from the project root in a fresh PowerShell process.

    pwsh -NoProfile -File work/test-ash.ps1

The runner is specific to this local lab and its pinned Ash Ford IDs. It copies work/ash-sim.lua into the lab Probe mod and launches three separate hidden game processes with NullRHI and lab user directories. The runner stops each test process after its probe completes or after 18 seconds. Reports are work/native-lab/travel.log, buy.log and reload.log.

The probe opens L_World through GameplayStatics, creates a test party, buys the starter kit, selects the native 10-mile approach and 7-mile fork, and records the simulator's mileage. It accelerates time, disables incidental events, resumes paused states and shortens the visual departure walk. It does not assign mileage or teleport the wagon. It captures GameSave strings to report.txt.fixture and report.txt.purchase, then supplies them via SetLoadGameString during initialization in successive processes.

Verified the saved route list and location, 17 miles, shop state with 12 offers, flour increasing from 175 to 350 and cash decreasing from 218 to 187. A final fresh process reloaded 350 flour and 187 dollars. The shop widget reported visible inside a canvas but not directly in the viewport. No pixel rendering, mouse input, live slot writes or normal slot-menu reload were tested. The test does not establish compatibility with existing saves or normal unassisted event and animation pacing.

## Editor integration

In the workshop select **＋ Native branch** or use **Copy as native branch** on an independent trail. Copying keeps roads and towns. Configure shops separately because event item prices do not translate into native stack prices. The first town receives the Independence approach. Every terminal town connects to Fort Kearny. Use **＋ Connection** for forks. Stock counts are stacks, and prices are a percentage of the game base price.

Use **Save draft** for unfinished work. Use **Stage native branch**, then **Build & Install Mod** to install into the active profile's normal output pack. This is an experimental full database override with every stock row retained. Arbitrary DB files are still blocked. Only one branch can be staged. Use a new run and retain the matching pack and profile native-ids folder for its saves. Do not load custom saves without their branch. Use a copy for topology changes after building.

Editor branches use direct waypoint maps for all roads. Dragging towns in Native branch sets real leg-one map pin positions. Select Map marker for each town to reuse a shipped visual. The optional background replaces the leg image, including any roads painted into the original art. Use a 1024 × 668 image. The compiler draws straight or quadratic wagon paths, rebuilds the original and custom pin order, and verifies every generated file after packing. Normal gameplay pacing, non-headless graphics, and legacy slot compatibility remain unverified.

Run node work/branch-browser.cjs --default followed by pwsh -NoProfile -File work/test-editor.ps1 for the isolated browser-to-game regression. The latter temporarily swaps only the lab pack and restores it on exit. The test checks a new editor project rather than reusing the demonstration IDs.

## Integrated graphical regression

Run node work/branch-browser.cjs --default first. It drags Ash Ford, chooses the Kansas River marker, uploads a background and verifies the pack. From the project root in PowerShell run the following commands one at a time.

    $case = Get-Content work/branch-result.json -Raw | ConvertFrom-Json
    pwsh -NoProfile -File work/test-map.ps1 -Pack $case.pack -Expect work/editor-map-expect.json -Seconds 120
    pwsh -NoProfile -File work/test-editor.ps1

The map probe uses widget labels and button states. Its loc= field does not identify the destination reliably because native ID structs do not round trip through Lua tables. Verify label=, visual= and the selected road instead. By default this regression checks the game widget tree and wagon movement without rendering frames. test-editor.ps1 checks the native save data. It uses the editor pack, unlike the standalone database-only test-ash fixture.

## Curved paths, custom art and rendered checks

Upload a transparent PNG or WebP under Custom marker image. The editor fits it within 256 pixels. Drag a bend circle on the map to change the curve. Double-click the circle to restore a straight road. Roads into the same custom town share a bend vector. The return animation and roads into original towns remain straight. The default layout spreads the first three pins along the top. Existing saved coordinates are retained. Label warnings estimate collision using the title offsets and name lengths.

After the browser test, run these in order from the project root. Do not run other tests in the lab at the same time.

    $case = Get-Content work/branch-result.json -Raw | ConvertFrom-Json
    pwsh -NoProfile -File work/test-map.ps1 -Pack $case.pack -Expect work/editor-map-expect.json -Stock
    pwsh -NoProfile -File work/test-map.ps1 -Pack $case.pack -Expect work/editor-map-expect.json -Offscreen

-Stock tests the original Independence to Kansas River Crossing departure on the curved pack. It stops after the animation. -Offscreen requests game-rendered frames with the UI enabled in work/native-lab/profile/Saved/Screenshots/WindowsNoEditor. The probe temporarily attaches the native layout directly to the viewport for each departure. It does not test manual input, ordinary menu timing or other legs. Inspect the latest screenshots separately from the numeric verification.

The offscreen probe creates extra native map layouts to sample departures. It logs secondary wagon widgets and hides them during capture so only the sampled widget is drawn. This is test-only behavior. Use an unmodified in-game map session to evaluate ordinary menu layering. The stock control stops after the original 78-mile route's departure animation, not after travelling the full route.
