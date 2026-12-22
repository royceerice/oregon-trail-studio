# Findings: what is known, what is ruled out, what is still open

Read this before you investigate anything about the game, the lab or the Studio. It is shared by Claude, Codex and any other AI on the project, so nobody has to repeat work that is already done.

## Rules

1. **Look here first.** If the answer is here, use it. If a theory is listed as ruled out, do not test it again unless you have new evidence.
2. **Update it every time you settle something**, right or wrong, and push it then, not at the end of the session. A dead end is worth writing down.
3. **Say how you know.** Every line has one of these marks:
   - **GAME**: seen in the real game in the isolated lab.
   - **FILES**: read from the game's own files. Not run.
   - **SIM**: only compiled, simulated or tested offline.
   - **OUT**: tested and wrong. Say what the test was.
   - **OPEN**: not settled. Say what is known and what to try next.
4. If a finding turns out to be wrong, correct the line and say so. Do not quietly delete it.

Longer explanations are in [CLAUDE_PROGRESS.md](../CLAUDE_PROGRESS.md) and FAMILY_PROGRESS.md. The plan is in [GAMEPLAN.md](GAMEPLAN.md).

## Open questions

1. **OPEN** In the lab the party stands still during the walk out of a town (`walk=1`, 200 ticks, distance unchanged), so the probe skips it. What the walk is waiting for is not known.
2. **GAME** The displaced cargo case below is fixed in the probe. Other causes remain open. Lab story runs sometimes stand still for good after `E_WagonWearFallout`. The simulation says it is running, there is no breakdown and the event is over, but no miles pass. The unmodified trail does it too, so it is not our packs.
   - Correction: this was marked solved on 2026-12-21 (by leaving the event page alone). Two runs stalled again afterwards, both at 114 miles, so that was not the whole cause.
   - **OUT** A broken wagon: the event that breaks it (`E_WagonWearBreakdown`) has a title, and the save shows only the fallout's normal damage.
   - **OUT** The 20-second grace period alone did not solve the cargo problem.
3. **OPEN** On the original trail (`S_OregonTrail`) a lab run can hang right after a day change: the game goes to its event screen with an event waiting that never starts. Whether a player can meet this is not known. Nobody has tried it by hand.
   - **GAME** While it hangs, `HasPendingEvents` is true, the event is not paused, and every local of the event is 0. Other mornings show the same state for a tick or two and then go on, so the state is normal and only staying in it is the fault.
   - **GAME** The title reads "Reunited" then. That is only leftover text: no such event is running. Correction: this was first recorded as a random event of the Inventor quest that would not close. The Inventor's events have other titles, and the one event really called "Reunited" (`E_Breakdown_00_ReturnHelpChar`) belongs to a breakdown.
   - **OUT** Our story pack as the cause: a pack that changes nothing hung in the same way on day 8. It is frequent: all four long runs of the choices pack on 2026-12-21 (days 5 to 7) and one of three runs of the empty pack. That is too few to say whether our pack makes it more likely.
   - Not seen in the 1971 and 1852 campaigns. In the 1971 run, mornings without a scene passed in one tick.
   - Which event is waiting is not proven. It comes straight after `DayChangeEnd`, so the morning event `E_StartDay` is the first suspect.
   - **GAME** See the day 4 queue recovery below. Keep eventinfo=1 for evidence on other trails.

## Family and story regression (Codex)

- **GAME** The original trail played The suitcase, The clerk and Dice behind the barn on days 1, 2 and 4 with six active relationships. Each scene returned to the family hub. The clerk charged $20 because the suitcase was kept. All six encoded pairs and both StudioFact values shared ZZStudioFamily. No repeat through day 6 (124 miles). The probe advanced unrelated stock events, including EndEvent timeouts.
- **GAME** Loading the day 3 Kansas River save in a fresh process retained both facts, story position and six pairs. The day 4 hub opened and mileage passed 104. A separate run hung there before reload.
- **GAME** GetEventMenuOptions can report zero during a visible choice. The English button widgets distinguish the morning hub from the previous story result, whose scene number can still be set.
- **OUT** Leaving the pending queue alone and calling NotifySpeechBubblesFinished did not release the day 4 queue at mile 104. Sim was disabled, events allowed, game unpaused. The same notification after wagon wear at mile 99 did not restart travel either (travel scale 4, route progress fixed at 21.13).
- **GAME** Cargo recovery confirmed on two unmodified lab saves. Both had a Fiddle outside the wagon grid after damage. Reloading the mile 99 save without moving it stayed at 21.13 route progress. GetHasInventoryUnplaced reported true. DoesInventoryFit and MoveInventoryItem put the fiddle at (7,0), still count 1, and the game ran 53 more miles. The mile 98 save also recovered at (7,0), continued 94 miles and completed the three remaining scenes. Never discard displaced cargo. Only the disposable story driver does this.
- **GAME** On the day 4 Kansas River replay, the queue had no active morning, no party local and no menu. After ten ticks, sim=false, paused=false, allowed=true. The driver called SetSimEnabled(true), the family hub opened and the game advanced to day 5. Passive reload also worked once, so the resume call alone is not proven necessary. A five-scene run advanced 143 miles through day 7.
- **OPEN** This is lab evidence only. If a new stall occurs, inspect unplaced inventory, simulation state, queue and pause flags before ending events. Other causes and behavior in interactive play remain unverified.

## Story pages and the morning event

- **GAME** An event with a `Quest` runs only while that quest is active. The morning event `Trigger/E_StartDay` was given `S01_Winter`, which only Winter Migration starts, so scenes never played on other journeys. The fix is our own quest `ZZStudioStory` (`installStoryQuest`), or `ZZStudioFamily` when families are on. Control: the same pack with the quest put back shows no scene in 6 days.
- **GAME** One story page per morning. The morning event sometimes skips a day around arriving in a town, so never count on a page on an exact date.
- **GAME** A scene without choices must be a menu with one "Continue" option. As a `DisplayPage` it was never drawn. Caution: that was seen in session 6 with the old probe, which hid pages by itself (see Scenery), so a `DisplayPage` may work after all. Not tested again.
- **GAME** The untitled event on the road is `E_WagonWearFallout` (worn wagon): a speech bubble, then a wait of 20 real seconds. See open question 2.

## What a choice can do

- **GAME** Money, items, stats, remembered facts, wagon damage, hours, luck, skill checks, "depends on" and result pages all work, both ways where there are two ways.
- **GAME** A choice whose requirement is not met is greyed out, and the game refuses it even when it is pressed through the API.
- **GAME** Remembered facts are quest variables (`StudioFact…`). They and the person who left survive a save and a load in a fresh process.
- **GAME** Someone who leaves is `AbandonState: "Away"` in the save and is **not** in `GroupAbandoned`. Store who left in a quest variable, as the game's own breakdown event does, or they cannot be brought back.
- **GAME** Travellers are numbered from 1. 0 means nobody.
- **GAME** Moods and health hold fractions. Compare them with "at least" or "less than", never "exactly".
- **SIM** Choices hidden instead of greyed out, wagon repair, the item variants of a requirement, and remembered facts in one build with the family quest.

## Years and party size

- **GAME** A campaign can start in 1971 with two travellers and be played to its finish.
- **FILES** The game's roads, shops and town events end in the year 2000 or earlier. Campaigns starting in 1890 or later get their copied rows extended to 9999.
- **GAME** Empty places in the party are `NotPresent`. `GetCharacterCount` still answers 4, as it does for the game's own small parties.
- **SIM** Years after 2000, and parties of one or three.

## Scenery

- **FILES** Every campaign road copies `Route04` and every town copies `FortKearny`, which is why they look alike. Scenery is chosen by `VisualLink`, a row name in `DT_RouteTableData` or `DT_LocationTableData`. The game has 39 road sceneries and 63 town scenes.
- **FILES** The fog tables (`DT_RouteFog`, `DT_LocationFog`) are keyed by those same scenery names, not by road or town ids. New roads and towns need no fog rows of their own.
- **GAME** World drawing can be switched off as a whole: `BPFL_UI_Menu_Functions.SetGameRendering`, which calls the engine's `SetEnableWorldRendering`. Read it with `GameplayStatics:GetEnableWorldRendering`. The shop, map, party, contracts, hunting and pause screens use it.
- **GAME** **Solved: story pages over black instead of scenery, in campaigns only.** It was the lab probe, not the campaign.
  - Cause: the opening shop switches world drawing off at the end of its opening animation, about 12 ticks after it appears, and on again when it closes. The probe checked out at once, so "off" came after "on" and stayed for the whole run. The road screen never opened either.
  - Fix: the probe waits until drawing is off (the shop is really open) before `ShopCheckout()`. The same pack then shows scenery behind every page. The probe now logs "world not drawn behind …" if it happens again.
  - A player has to click the checkout button on the open shop, so this should not happen in a normal game. That part is reasoned, not tested by hand.
  - **OUT** The picture of the scene (neither page had one), the fog tables, the Fort Kearny scenery (the original journey from Fort Kearny draws it), the trail tiles, sky and camera (the same in both runs), 10x travel speed (still black at normal speed).
  - Correction: the shop was first marked ruled out, because waiting 12 ticks changed nothing. 12 ticks is exactly how long the animation takes. When a test is about timing, wait for the state, not for a number of ticks.
- **GAME** **Solved: a story page after a town was never on screen, or sat on blank paper** (scene 3 of the 1852 demo, open since session 6). It was the lab probe, not the story.
  - Cause: arriving in a town can play a paper transition (`BP_TransitionLoader`). It starts about 16 ticks after arriving and takes up to 95. The probe left after 1 tick, and the transition then stayed over the road with the travel screen hidden.
  - `BP_TransitionLoader.State`: 10 = none, 1 to 4 = arriving, 9 = resting in the town, 5, 7 or 8 = leaving.
  - Fix: the probe leaves a town only when the state has rested at 9 or 10 for 8 ticks, and never before 30 ticks. All three scenes are then drawn over scenery, and the run reaches its finish.
  - **OUT** No shop in the town before it, holding the simulation after departure, a minimum distance past the town, the last road into the finish, a slow start out of town, waiting 19 seconds on the page, cutting short the walk out of town (still cut short in the run that works).
- **FILES** `WBP_Pause_Menu` is not only a pause screen. It is also the "Choose your route" screen. It holds the Map, Party, Inventory and Journal tabs.

## Maps and artwork

- **GAME** Loose packages under `/Game/Studio/Map/` load from the mod pak through a soft path. No asset registry entry is needed.
- **GAME** Offsets of inline texture data in a cooked `Texture2D` are absolute file positions. Move them when the header changes length, or the game crashes.
- **GAME** `FWidgetTransform` is in `/Script/UMG`, not SlateCore. Importing it from SlateCore crashes the game.
- **GAME** A journey card with a picture needs `AnimationClass` set to None, or the animated scene is drawn over it.

## The lab and its probe

- **GAME** Lua struct ids (`GetLocation()`, `LegLocationID`) resolve to the wrong row. Read names from widget text or from the save.
- **GAME** With `-nullrhi` the event text is placeholder text and `GetEventMenuOptions` answers 0. Use `-Offscreen` to judge how a page looks.
- **GAME** Offscreen frames carry transparency: the world part has alpha 0. In an ordinary viewer that looks white or see-through. Drop the alpha channel before judging a frame.
- **GAME** A `RegisterHook` callback can fire in the middle of another call and break the probe's `log()` ("bad self", "attempt to index a function value"). Poll from the tick for anything that is called often.
- **GAME** A lab run that ends with exit 1 has not passed, even when `choices-verify` agrees with the saves so far. Look for the reason in the log: too little time, an event that never starts (open question 3), or a Lua error of the probe ("error …main.lua:…"). A Lua error looks like a stall from outside.
- **GAME** Several original journeys share a start date, so the probe can launch the wrong one. Use `nthmatch=N` in the expect file and check the roads it offers.
- **GAME** Lab saves carry over between runs of the same campaign id. Build a fresh id for party tests.
- **SIM** `work/morning-browser.cjs` fails without readings from a running family lab session. `work/check.mjs` needs a folder argument. Neither is a fault in the code.
