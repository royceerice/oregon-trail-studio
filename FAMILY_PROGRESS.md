# Families and Relationships progress

The active project is Documents/Codex/oregon-trail-modder. Studio loads family-dashboard.mjs and family-state.mjs. Save Relationships again to regenerate previous profiles. Starting meters apply to uninitialized pairs only. Keep party slot assignments and kinship stable during a run. The bridge is optional. To use this machine's bridge, the project copy of family-bridge.lua goes in a separate enabled UE4SS mod as Scripts/main.lua. It samples six numeric locals during events, and Studio discards readings after eight seconds. It does not change the scanner.

## Pack pipeline

relationships.mjs uses family-life.mjs. save-state.mjs maps legacy keys in the temporary build. family-quest.mjs subsequently changes family builds to ZZStudioFamily, preserving the scenario exclusion and reserving SearchCount and PlayIntro. The game skipped a test service assigned to an unrelated quest. A dedicated start event and EnableQuestEvent were necessary for persistence. The final pack includes an append-only GameDB.json merge like the native branch compiler. Original rows and key order are preserved. Never distribute raw staging or stack another database pack. Previous Winter-based counters are not migrated.

## Tests

- node work/test-family.mjs exercises generated nodes and validates original database rows.
- node work/family-browser.cjs uses a disposable profile on 3596 and synthetic live readings.
- node work/family-pack.mjs --direct --portrait builds only for work/family-lab. It temporarily redirects the quest to the repeatable rest service, skips stopping the wagon and wires through the pair 1 + 2 portrait choice. Never ship that lab archive.
- pwsh -NoProfile -File work/test-family.ps1 runs two rest calls. Repeat with reload to feed the fixture into a new process. The native save held Char1 5916676 then 5916680 (Bond 96 then 100). The other five pairs remained unchanged. The disposable game and profile are separate from native-lab.
- node work/family-pack.mjs without flags restores the standard family pack in the disposable lab.


## Normal dawn verification

The separate StudioFamilyLedger UE4SS bridge is installed and enabled. It samples the active event and reads only the six needed integers from the GameSave callback for updates after actions. No player save is exported by the bridge. The dashboard deliberately expires readings after eight seconds.

Run node work/family-pack.mjs --profile, then node work/morning-browser.cjs --profile alongside pwsh -NoProfile -File work/morning.ps1. The default profile's original relationships.json is read, never edited. The lab runs the ordinary day-one trigger with no event remapping, simulated menu inputs, no manual play and no rest-service replacement. Both the design defaults and user's profile passed. GetEventMenuOptions returned a zero count in nullrhi, but SetMenuOption selected the duo, the journal portrait was applied, the saved quest was rearmed and the browser verified all 18 live values plus 80 to 88 Bond. This does not verify visible rendering. The browser uses a test profile so it checks values, not user-specific names.


## Expanded family interactions and native tests

Run node work/test-family.mjs for 120 compiled event runs. Run node work/verify-family-native.mjs to check captured game saves in work/family-lab and regenerate work/family-native-results.json. The game tests use a separate nullrhi process and disposable random party. Never install matrix archives. The scripts all share the family lab, so run sequentially.

- node work/family-matrix.mjs quests and pwsh -NoProfile -File work/matrix.ps1. The lab rest service auto-selects real choice branches, skips display nodes and raises relevant skills. Saved wedding stage 5, Torch stage 4, failed trust stage 1 and allies stage 8. Modes fail and affair test five missed checks at lowered skills and the four-step affair. The resulting save is report.txt.matrix. Copy to quests.json, fail.json or affair.json respectively for verification.
- Use mode ill followed by one status name and the same PowerShell runner. Check report.txt.matrix and copy it to the status name with .json extension. Individual Cholera, Dysentery, Fever, Measles, Typhoid and Infection trials produced a real active status and 92 Bond after nursing. A preliminary composite status fixture failed at startup and was replaced with isolated trials.
- Mode death followed by 0 through 3 uses work/death.ps1. Save as death0.json through death3.json. Check survivor morale and stamina against the seeded spouse, parent, sibling, rival and found-family relationships. Characters may have lower stat caps.
- Mode terrain followed by Prairies, HillyPrairies, Mountains, Forest, Desert or Water uses work/terrain.ps1. A lab-only route region selects an encounter through the engine. The first aid choice produced Bond 67 and an independent selection marker. Save report.txt.terrain to the region name with .json extension. Secondary choices tested by the compiled graph suite.
- Restore with node work/family-pack.mjs --profile. Rechecked the normal morning menu with live readings in Chrome on the release build. All original database rows, routes and packaged files verified. No lab redirects or boosted skills in work/family-release/FamilyLedger_P.pak.

Do not stack the standalone pack with other database or daily event overrides. Build one combined profile in Studio. Claude can continue on campaign work independently. Native headless tests do not verify rendered screens, every combination of roles and conditions, or the legacy visual editor graph. The in-game relationship journal provides the current tier and next action.

## Normal stats and offscreen menu verification

Use node work/family-matrix.mjs quests --normal (or affair --normal, or ill Fever --normal) and pwsh -NoProfile -File work/matrix.ps1 with the isolated lab. The normal flag removes the test skill boosts. These quests use scripted decisions via rest with genuine skill checks. See node work/check-normal.mjs for saved results. Never ship a matrix pack.

Use node work/family-pack.mjs --profile before layout tests. Run pwsh -NoProfile -File work/layout.ps1 with optional hd argument. RenderOffscreen and Shot SHOWUI include actual Slate menus. Plain Shot misses the interface. Watch for transition frames. Selected frames from multiple runs and both resolutions are in work/family-release/menus.html. The game showed only six choices per menu, so family-pages.mjs adds navigation at pack time. Scripted matrix tests bypass pagination. The post-pagination Chrome test confirmed the portrait action still updates Bond.

node work/test-family.mjs --pairs covers 120 directed cases, a menu exploration across 64 scenarios and all two-slot combinations of 12 starting types with 169 configurations. This is pairwise coverage and does not enumerate all six simultaneous relationships or every RNG sequence. Only selected screens were captured. Never combine the standalone family archive with another DB replacement.

## Six concurrent pairs and offscreen review
- Fixed conversation persistence, kin dialogue reward, overlapping morning dialogue, dossier formatting and long buttons in relationships.mjs and family-life.mjs.
- work/screen-pack.mjs and work/screens.ps1 exercise forced pages in the disposable lab. work/family-release/review.html contains 105 native 720p frames including 19 quest screens. The gallery assembler uses this run's capture indices. Forced options include mutually exclusive choices. Pixel checks are smoke tests only.
- node work/family-matrix.mjs six --normal then pwsh -File work/six.ps1 and node work/verify-six.mjs checked all pairs after 12 saves. pwsh -File work/six-reload.ps1 reload loaded pair12 in a new process. Deep equality passed for TrailRun.S_OregonTrail.Quests.ZZStudioFamily.Variables in report.txt.pair12 and report.txt.check-six. The simulation drives quest actions directly.
- Restored node work/family-pack.mjs --profile after fixtures. Unpacked release matched production inputs, 214 menus within six choices. Normal morning and dashboard passed with Bond 80 to 88. Use a combined Studio build for overlapping mods.

## Codex – native family + story regression

Use pwsh -NoProfile -File work/test-family-story.ps1 from the configured worktree. Requires the extracted cache, repak, port 3498 and exclusive access to the disposable native lab. The two processes use the same combined Studio pack. The second loads the first native save following the final choice. Run logs are kept in the generated choices folder. No live installation required beyond local lab setup.

The suitcase, clerk and dice scenes passed on days 1, 2 and 4 with all six pairs, then two days without repeats. The clerk honored the suitcase, money went 400 → 450 → 430 → 450, and the two remembered facts ended at 1 and 2. Reloading the day 4 save in a new process restored the hub on day 5 and continued 47 miles to day 6. Both runs passed campaign-verify. Removing one pair or a fact from separate copies of the trace caused rejection. Offline scene-effects-test passed 400 journey and 400 campaign runs.

This is an English null-renderer regression with automated choices. The driver can end unrelated stock events after a timeout. It does not establish every natural branch or rendered layout. See docs/FINDINGS.md for the two distinct lab stalls.

## Claude – somebody who is away (2026-12-22)

No family code changed. The question was whether the family features take a traveler who is only away for dead, because IsCharacterAlive says no about them. They do not. Every place that asks only wants to know who can take part, and there no is right. The list with reasons is in docs/FINDINGS.md, "Families and somebody who is away".

- Keep GroupAbandoned in FamOGParty and FamRoster. The game counts somebody who is away there. Without it everybody behind them moves up a place and gets the wrong family.
- Do not swap IsCharacterAlive for the story code's GroupDead question. Somebody who is away would then be offered for talks and mourn at the grave.
- work/test-family.mjs now reads the places from the event's own Locals, in the game's numbers (1, 2, 4, 8), instead of setting them by hand. New at the end: 41 parties with people here, away or dead, and a third person who makes peace or courts.
- node work/family-away-lab.mjs plays it in the native lab: a family pack with a story in which the second traveler leaves and comes back. Seen in the game: while they are away only the other three pairs get their numbers, each its own.
