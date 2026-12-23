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

1. **Solved on 2026-12-22 for the leaving page.** Leaving a town, the game waits and then asks for a road. The probe did neither, so the page never came.
   - **FILES** The game's leaving events hide the HUD for `PostLocationHideHUDTime` = 65 real seconds, then ask for the road (`SelectRoute`), then show their page.
   - **GAME** `SetEventContinue` during the wait and then `SetRoute` bring the page ("LEAVING HARBOR CITY", own text) after 63 ticks, about 9 seconds. Seen in both runs that tried it.
   - **OPEN** Why the party's distance does not change during the walk (`walk=1`, 200 ticks). Waiting the full 65 seconds has not been tried.
2. **Solved on 2026-12-22: cargo that no longer fits.** Lab story runs sometimes stand still for good after `E_WagonWearFallout`. The simulation says it is running, there is no breakdown and the event is over, but no miles pass. The unmodified trail does it too, so it is not our packs.
   - **GAME** (Codex) Wear breaks a square of the wagon bed. If something lay on it, the game shows "Inventory Overflowed" and waits until the player repacks. A probe that never looks at the screen waits forever. After repacking, the same save drove on. See "Family and story regression" below. This is a normal pause of the game, not a fault, and a player sees it.
   - **GAME** (Claude) The other half: with wear switched off, six picture tours in a row never stood still (the fourth drove 720 miles). The five before, with wear, all did. Switched off means the campaign's roads get `Region` `Tutorial`, which has no wear (`node work/native-campaign-lab.mjs --no-wear`). For picture tours only: weather, animals and hygiene change with the region too.
   - **GAME** (Codex) The places demo, one of the campaigns that had stalled, was driven from Harbor City to its finish at mile 360 by repacking at 52 and 258 miles.
   - Not recorded: where the cargo was in the five earlier stalls themselves.
   - `work/test-campaign.ps1` now repacks by itself (`work/lab-cargo.lua`).
   - Correction: this was marked solved on 2026-12-21 (by leaving the event page alone). Two runs stalled again afterwards, both at 114 miles, so that was not the whole cause.
   - **OUT** A broken wagon: the event that breaks it (`E_WagonWearBreakdown`) has a title, and the save shows only the fallout's normal damage.
   - **GAME** Cargo displaced by damage blocked two original trail runs. Check GetHasInventoryUnplaced on campaigns too before concluding that wear alone blocks travel.
   - **GAME** Again on 2026-12-22, at 105 miles in the places demo, with the probe that touches nothing. So that alone does not cure it. At the stall `IsEventPaused` is true, `GetEventVisualState` is 1 and `HasPendingEvents` is false.
   - **OUT** The paused event as the cause: `ResumeEvent` after 90 ticks changed nothing, and it still read as paused (one run, 218 miles).
   - Five runs in a row stalled on 2026-12-22 (105, 218, 305, 349 and 413 miles). Two other runs the same morning, with shorter roads, did not.
   - **OUT** The untitled event as the direct cause: the run that stalled at 413 miles was a picture tour with all events off (`GetEventsAllowed` false), and no event ran before it.
   - Lead, not proven: the wear itself. The untitled event only comes when the wagon has taken wear, and longer journeys take more. Try next: the same long road with a wagon of quality 6 (`WagonQualities`: `WagonWearScale` 0, for example `Horse`). If that never stalls, wear is the cause, and picture tours can use such a wagon.
   - **OUT** The probe options `places=1` and `clock=6` as the cause: the run that stalled at 349 miles had neither.
   - **OUT** The paused event as a sign of the stall: `IsEventPaused` was false at 349 miles.
3. **OPEN** On the original trail (`S_OregonTrail`) a lab run can hang right after a day change: the game goes to its event screen with an event waiting that never starts. Whether a player can meet this is not known. Nobody has tried it by hand.
   - **GAME** While it hangs, `HasPendingEvents` is true, the event is not paused, and every local of the event is 0. Other mornings show the same state for a tick or two and then go on, so the state is normal and only staying in it is the fault.
   - **GAME** The title reads "Reunited" then. That is only leftover text: no such event is running. Correction: this was first recorded as a random event of the Inventor quest that would not close. The Inventor's events have other titles, and the one event really called "Reunited" (`E_Breakdown_00_ReturnHelpChar`) belongs to a breakdown.
   - **OUT** Our story pack as the cause: a pack that changes nothing hung in the same way on day 8. It is frequent: all four long runs of the choices pack on 2026-12-21 (days 5 to 7) and one of three runs of the empty pack. That is too few to say whether our pack makes it more likely.
   - Not seen in the 1971 and 1852 campaigns. In the 1971 run, mornings without a scene passed in one tick.
   - Which event is waiting is not proven. It comes straight after `DayChangeEnd`, so the morning event `E_StartDay` is the first suspect.
   - **GAME** Seen in a campaign too, on 2026-12-22: at the end of a leg, with the "leg COMPLETED" map still open, the leaving event was waiting and never started. So the open map is a new suspect.
   - **GAME** Solved for campaigns on 2026-12-22: **the lab probe caused it**, not the game and not the story. Six long runs of Fear and Loathing stopped at a scene whose page was up and took no choice (days 23, 35, 36, 36, 36 and 47). In all six the probe had forced its way out of the last town. Never after a town the game had left by itself.
     - How it happens: the game counts open pauses (`BP_SimulationPausingController`, `GetActiveTokensCount`). Leaving some towns, it keeps one open for about 40 seconds and then goes on by itself. The probe waited 9 seconds and called `SetSimEnabled(true)`. That looks as if it worked, but the pause stays open. The next time any pause opens or closes, the game counts again and stops the simulation. A page behind which the simulation stands takes no choice.
     - Fixed: the probe waits up to 60 seconds. Twice from the same save before Baker, the game left the town by itself after 275 and 270 ticks, and the scenes that follow took their choices.
     - **OUT** What it is not: the scene, its choice, a fixed time, a lost click (20 more presses changed nothing), the open map (its own pause was closed), the wagon's load, the profile save two minutes later (`RequestLoadGameString`, only a consequence).
     - **GAME** Later the same day: nine times the game left a town without help, after 149 to 260 ticks. Three times it had not after 400 ticks, and the probe forced it. The scenes after those three took their choices all the same. So a forced departure is a risk, not a certain hang. The same town (Last Motel) was left after 154 and 248 ticks in later runs.
     - **OPEN** Why the game sometimes takes longer than 60 seconds. A dead traveler is not the reason: Last Motel was left both ways with one.
     - **OPEN** Whether a player waits these 40 seconds too. In the cases seen there was no `BP_PostLocationWalking_C`, the party that walks out of town. With one, the probe cuts the walk short.
     - **OPEN** Whether the hang on the original trail is the same thing. The signs match (simulation off, nothing paused), and the probe of that time left towns the same way. Not run again yet.
   - **GAME** See the day 4 queue recovery below. Keep eventinfo=1 for evidence on other trails.

## Family and story regression (Codex)

- **GAME** The original trail played The suitcase, The clerk and Dice behind the barn on days 1, 2 and 4 with six active relationships. Each scene returned to the family hub. The clerk charged $20 because the suitcase was kept. All six encoded pairs and both StudioFact values shared ZZStudioFamily. No repeat through day 6 (124 miles). The probe advanced unrelated stock events, including EndEvent timeouts.
- **GAME** Loading the day 3 Kansas River save in a fresh process retained both facts, story position and six pairs. The day 4 hub opened and mileage passed 104. A separate run hung there before reload.
- **GAME** GetEventMenuOptions can report zero during a visible choice. The English button widgets distinguish the morning hub from the previous story result, whose scene number can still be set.
- **OUT** Leaving the pending queue alone and calling NotifySpeechBubblesFinished did not release the day 4 queue at mile 104. Sim was disabled, events allowed, game unpaused. The same notification after wagon wear at mile 99 did not restart travel either (travel scale 4, route progress fixed at 21.13).
- **GAME** Cargo recovery confirmed on two unmodified lab saves. Both had a Fiddle outside the wagon grid after damage. Reloading the mile 99 save without moving it stayed at 21.13 route progress. GetHasInventoryUnplaced reported true. DoesInventoryFit and MoveInventoryItem put the fiddle at (7,0), still count 1, and the game ran 53 more miles. The mile 98 save also recovered at (7,0), continued 94 miles and completed the three remaining scenes. Never discard displaced cargo. Only the disposable story driver does this.
- **GAME** On the day 4 Kansas River replay, the queue had no active morning, no party local and no menu. After ten ticks, sim=false, paused=false, allowed=true. The driver called SetSimEnabled(true), the family hub opened and the game advanced to day 5. Passive reload also worked once, so the resume call alone is not proven necessary. A five-scene run advanced 143 miles through day 7.
- **OPEN** This is lab evidence only. If a new stall occurs, inspect unplaced inventory, simulation state, queue and pause flags before ending events. Other causes and behavior in interactive play remain unverified.

## Families and somebody who is away (2026-12-22)

- **The family code does not treat somebody who is away as dead.** Nothing had to be changed. It never asks "is this one dead?". It only asks "can this one take part?", and for that the no of `IsCharacterAlive` is right for the dead and for the away.
- **GAME** Seen with `work/family-away-lab.mjs`, the second of four away from the first morning on. In the saves only the pairs 1-3, 1-4 and 3-4 have their numbers, each its own. The pairs 1-2, 2-3 and 2-4 get theirs on the morning the second one is back. The family menu offers exactly the same pairs: three while the second one is away, all six from the morning they are back. The other places below are checked offline only.
- **SIM** `work/test-family.mjs` asks all 41 parties of two to four with at least two here and the others away or dead: which pairs can be chosen, the family tree, the affair, the talk on the way, an activity, the guidebook and who mourns whom. Also whether a third person who is away makes peace or counts as the other suitor.
- The eight places that ask with `IsCharacterAlive`, and why no is right for somebody who is away:

  | Place | What it decides |
  | --- | --- |
  | `family-life.mjs`, `alive(p)` | Whether a pair can be chosen, gets its daily good and bad effects and its first numbers, can spend a night by itself, or counts as the other suitor. Both have to be there. |
  | `family-life.mjs`, `calm` | Whether a calm third person can make peace. Not from far away. |
  | `relationships.mjs`, family tree | Whether somebody's page can be opened. It leads on to choosing a pair, so it stays closed until they are back. |
  | `relationships.mjs`, secret affair | All three have to be there. |
  | `relationships.mjs`, talk on the way | Both have to be there. |
  | `relationships.mjs`, guidebook | Who reads it. Somebody who is away cannot. |
  | `relationships.mjs`, activities | Which two hunt, fish or camp together. Both have to be there. |
  | `relationships.mjs`, a death | Who stands at the grave. Somebody who is away does not, and does not mourn later either. |

- **Do not put the story code's question (`GroupDead`) here.** Then somebody who is away would be offered for a talk and would mourn at a grave they never saw. The test fails with it.
- **The places in the party depend on `GroupAbandoned`.** The family code counts them off from `GroupAlive`, `GroupDead` and `GroupAbandoned` together. Without the third, everybody behind the one who is away would move up a place and get the wrong family. The test fails without it.
- **GAME** For probes: `work/campaign-sim.lua` knows the family menu by the numbers of pair 1-2 (`LifePair0`). If one of these two is away from the first morning on, there are none, and it ends the morning event as a stranger. `work/family-away-lab.mjs` looks for another pair in its copy.
- **OUT** Giving every place its fixed number (1, 2, 4, 8) and a new question for "is here". It was built and taken out again: it rested on the wrong line about `GroupAbandoned`, and the lab showed that the old counting is right.

## Story pages and the morning event

- **GAME** An event with a `Quest` runs only while that quest is active. The morning event `Trigger/E_StartDay` was given `S01_Winter`, which only Winter Migration starts, so scenes never played on other journeys. The fix is our own quest `ZZStudioStory` (`installStoryQuest`), or `ZZStudioFamily` when families are on. Control: the same pack with the quest put back shows no scene in 6 days.
- **GAME** One story page per morning. The morning event sometimes skips a day around arriving in a town, so never count on a page on an exact date.
- **GAME** A scene without choices must be a menu with one "Continue" option. As a `DisplayPage` it was never drawn. Caution: that was seen in session 6 with the old probe, which hid pages by itself (see Scenery), so a `DisplayPage` may work after all. Not tested again.
- **GAME** The untitled event on the road is `E_WagonWearFallout` (worn wagon): a speech bubble, then a wait of 20 real seconds. See open question 2.

- **FILES** A scene without choices always ends the story (`campaign-story.mjs`, `journeys.mjs`: its "Continue" saves "finished"). A card in the middle of a story needs at least one choice.
- **FILES** A campaign is over the moment the party reaches its final town (the scenario event `native-campaign.mjs` writes tests only that). Scenes that have not played by then are lost, so endings belong on the last road.
- **SIM** A scene at a town on one side of a fork still plays after the roads join again, for a party that took the other side (`downstream()` was run on such a fork). Do not put scenes in towns a player can pass by.
- **FILES** Most miles a day, from the `Paces` table (hours x 2.3 mph): Steady 18, Strenuous 28, Gruelling 37. **GAME** 26 miles in one day at the stock trail's Strenuous pace. With one scene per morning, allow about 40 miles for each scene still to come.
- **FILES** How long the game's own event pages are, counted over its menu events: half are under 161 letters, nine in ten under 295, and the longest is 479. The longest option button is 64 letters. The Studio lets a result page run to 600. The story scripts keep to 480, 480 and 64. How a full 480-letter page looks on screen has not been checked.

## What a choice can do

- **GAME** Money, items, stats, remembered facts, wagon damage, hours, luck, skill checks, "depends on" and result pages all work, both ways where there are two ways.
- **GAME** A choice whose requirement is not met is greyed out, and the game refuses it even when it is pressed through the API.
- **GAME** Remembered facts are quest variables (`StudioFact…`). They and the person who left survive a save and a load in a fresh process.
- **GAME** Someone who leaves is `AbandonState: "Away"` in the save. In the events after that they are in `GroupAbandoned`, and not in `GroupAlive` or `GroupDead`. Seen on 2026-12-22 with the second of four away: 2, 13 and 0 (`work/family-away-lab.mjs`).
  - Correction: this line said they are **not** in `GroupAbandoned`. **OPEN** Why an earlier test could not bring somebody back with that group. Until that is known, store who left in a quest variable, as the game's own breakdown event does.
- **GAME** **`IsCharacterAlive` says no about somebody who is only "Away".** The first version asked with it, and Ellen's death scene came the morning after she walked ahead. Ask for `CountGroup(GroupIntersect(GroupDead, who)) > 0` instead, as the game's river crossings do. The offline test had the same wrong idea, now it knows better. The family code asks with `IsCharacterAlive` too, and there it is right: see "Families and somebody who is away".
- **GAME** A dead traveler in a save: `Stats.Health[0]` is 0 and `DeathStatChange` names the cause. Writing these two into a save is enough to make somebody dead in a test.
- **GAME** A save made in the first town, loaded in a fresh process: the wagon was already 78 miles on when the travel screen came, and days 1 to 4 had no morning event, so the story began on day 5 or 6. Seen in all four such runs. Nothing was lost, only late. A new game and saves made on the road do not do this. **OPEN** Whether the probe causes it or a player who loads such a save sees it too.
- **GAME** A choice can name who leaves and who comes back, in a campaign with a fixed party. Seen on 2026-12-22 (`work/who-leaves-lab.mjs`): three people away at once, back in another order than they left, one from the middle first, also after a save and a load in a fresh process.
  - Without a name, the one who left last comes back (**GAME**, same run), and a random traveler other than the leader leaves (**FILES**, `scene-effects.mjs`).
  - **GAME** Sending away somebody who is away already, or bringing back somebody who is not away, does nothing. The rest of the choice still happens.
  - **SIM** Somebody who died is not sent away and does not come back. If the leader died, the next one alive leads, and that person does not leave even when a choice names them, so somebody is always left to drive. Somebody who is away for the game's own breakdown event is left to that event.
- **FILES** Chance of passing a skill check by stat, 0 to 6: 10, 33, 50, 67, 83, 95 and 100% (`SkillCheckChances`). An easy check counts as 2 points more and a hard one as 2 less (`SkillCheckDifficultyShifts`). A traveler starts with the `StatSettings` default plus what the class and the two traits add (`ClassStatModifiers`, `TraitStatModifiers`). The Studio's play-through uses these tables.
- **GAME** In events the travelers in places 1, 2, 3 and 4 of the party are the numbers **1, 2, 4 and 8**, 0 is nobody, and a group is their sum. So 3 is not the third traveler but the first two together.
  - Correction: this line said "numbered from 1", which is only right for the first two. It was found because a pack that sent away 2, 3 and 4 made the second and the *third* one leave, and the fourth stayed.
  - In `scene-effects.mjs` the place becomes the number in `travelerNumber`. The offline test counts the same way now, and fails with the wrong numbers.
- **GAME** Moods and health hold fractions. Compare them with "at least" or "less than", never "exactly".
- **SIM** Choices hidden instead of greyed out, wagon repair, the item variants of a requirement, and remembered facts in one build with the family quest.

## Minigames

- **GAME** A slot machine made of the morning event's own pages works: 80 paid pulls in one lab run (40 at $5, 40 at $100, 2026-12-22). After every pull the money on screen, the dice and the totals agreed. The game shows its own "+$25" and "−$5" beside the page. Rules: `public/table-games.mjs`. Compiler: `minigame` in `scene-effects.mjs`. Lab: `work/games-lab.mjs`.
- **GAME** Pages of an event may lead back to earlier pages, here 40 times in a row. The original game does it too (gold digging, fishing), so there is no need to write every round out.
- **GAME** Numbers can stand in a page's text: `"Text": ["Key", ["Num0", value]]` with `{Num0}` in the string table. The value may be a local or a sum.
- **GAME** Money in `SetInventory` is counted in cents. `["Money", ["Sub", 0, 500]]` takes $5.
- **GAME** Blackjack and the big wheel work on the same engine (trials 6vK43b and EA3nW8, 2026-12-22). Eleven hands of blackjack at $10: won, lost, too many and a draw, each with the right money. Thirteen spins of the wheel at $20 and two free ones.
- **SIM** Paid back out of a dollar: slot machine 92 cents, blackjack 93 (for somebody who draws up to 15), wheel 89 (92 on the numbers 1 and 5, 81 on the 20). Without a price a game wins as often as the script's luck says. Blackjack is only played for money.
- **GAME** A button that needs money the player no longer has is greyed out, and "Walk away" stays open. Seen at the $100 machine with $35 left and at the $20 wheel with $5 left.
- **GAME** The probe cannot read the sentence of an event page. Its text widgets give only buttons, money and "Lorem ipsum". Judge the words in frames (`-Offscreen`).
- **OUT** A dark round shape over the scenery is not in the game. The frames of the lab are PNG files with an alpha channel, and a viewer that respects it shows event pages through a half-closed wipe. Drop the alpha channel before putting frames on a sheet.
- **FILES** A hunt is the node `HuntingMinigame` with `PrimaryAnimalType` (Deer, Bison, Coyote, Rabbit, GrizzlyBear, Moose, BlackBear, Elk, Pronghorn, Raccoon, Fox, Squirrel, Beaver), two spawn rates (Few, Average) and the locals that receive meat and pelts. The one in E_Way_Camp_Rest also sets `Weather`, `HuntTime`, `Location` and `TimeOfDay`. The game shows an empty page (`DisplayBlankPage`) before it.
- **GAME** A hunt can start from a story choice and come back with its result (trial B7g9u6, 2026-12-22): scene, controls page, 30 seconds of hunting, "Hunt complete!", then the story's own page. One animal gave 30 pounds of meat and a pelt, three gave 70 pounds and three pelts (trial P8kUvE), all of it was in the wagon, and the choice counted as "works". A hunt without a shot and one that only missed came back as "otherwise". The four hunting grounds can be chosen: snow and prairie were seen. Compiler: `hunt` in `scene-effects.mjs`. Demo: `work/hunt-demo.json`.
- **GAME** The hunt itself uses up the ammunition (40 bullets in one hunt of non-stop firing). With none left the choice of the next hunt is greyed out. In the wagon the item `ItemAmmo` is called "Bullets".
- **FILES** Meat one person can carry: Stamina × `Hunt_FoodPerStamina` (25), at least `Hunt_FoodMin` (50). The game's own events do this sum themselves, the minigame does not. Hunting grounds: `DesertHuntingArena`, `ForestHuntingArena`, `PrairiesHuntingArena`, `SnowHuntingArena`. Without a `Location` the hunt is where the road is.
- **OUT** `TimeOfDay` of a hunt does nothing one can see. Snow hunts at 22, 0 and 12 hours all had `AppliedTimeOfDay` 9 in `BP_TimeOfDay_C` and looked the same (trial VR1GS8). So the Studio does not offer hunts by night.
- **OPEN** Each hunting ground takes its light from its own row in `DataTables/DT_TimeOfDay_Configs` (`Hunting_Snow`, `Hunting_Forest`, `Hunting_Prairies`, `Hunting_Desert`). A story could bring its own row with another hour. That would be for all its hunts on that ground. Not tried.
- **GAME** Playing a hunt from the probe: press `ContinueButton` of `WBP_Hunting_Controls_Popup_C` (handler `ConfirmButton`, event 1), wait for `SecondsRemaining` of `BP_HuntingMinigame_C` to fall, call `FireGun`, and press `ContinueButton` of `WBP_Hunting_Menu_C` (event 0) when the time is up. `FireGun` before the controls page is answered does nothing.
- **OUT** The probe cannot turn or move the hunter, neither with `SetMoveDirection` nor by writing `InputMoveDir` (probably the keys overwrite both every frame). The hunter stands still, fires to the left, and still hits what runs past.
- **OPEN** `OTGameMode:GetDisplayPageData` returns a struct (and `bOutAnimateTalk`). It may hold the words of the page on screen. Not called yet. The probe calls it with `pagedata=1` in the expect file.

## The stage of a scene: people, bubbles, cameras, objects (2026-12-23)

What the Studio's stage editor uses. Code: `public/stage-rules.mjs` (rules, camera math, times), `stage-nodes.mjs` (the game's nodes), `stage-assets.mjs` (table of places), `stage-sprites.mjs` (pictures from the game's files). Checks: `work/stage-test.mjs`, `work/stage-browser.cjs`.

- **GAME** A morning event can stage a scene before its page: people walk in from outside the picture, talk in bubbles, take poses and leave; travelers walk off and back; the camera moves; the picture fades to black and back. `DisplayBlankPage` first takes the old page's text away.
- **GAME** Own rows in `DT_SpawnPositions` work, so people can stand anywhere. The position is the party's place plus the row's x and y (x grows to the left of the picture, y away from the viewer). The game has 590 rows of its own; ours are called `StudioAtX700YM120P` (M is minus).
- **GAME** A morning holds 32 people, travelers included. The 29th stranger simply did not come. So somebody who was there before is moved and shown again (`SetCharacterMove` with Duration 0, `SetCharacterVisible`), not made anew.
- **GAME** Times are in tenths of a second. One point of `WalkTo` speed is 3.28 units a second (measured at 80, 150 and 300). The editor's times were within 0.7 seconds of the game's in ten scenes.
- **GAME** A speech bubble holds three lines, whatever its style. More text runs out of it at the top and the bottom. `NormalBig` is only wider: about 28 letters a line, `Normal` and `Angry` 24, thoughts 20. The Studio cuts longer lines into several bubbles.
- **GAME, FILES** Cameras: `SetCamera` has 27 views, child actors of `BP_CameraManager`. Eleven were seen and measured (`VIEWS` in `stage-rules.mjs`). With them a place on the ground is within 2 pixels (of 800) of where the game draws it.
- **FILES** Looks and poses: `DT_CharacterVisuals`, 154 looks, each a map from pose to flipbook. **GAME** People are drawn at exactly twice their picture's size. Pictures look to the right; "Left" mirrors them.
- **Objects**
  - **OUT** `AddProp` for a stage: the wagon drives on until it reaches the object (3,090 units), away from the people. The game uses it for exactly that, with `Wait MoveToModelPercent`.
  - **GAME** `AddPropInstant {Visual, Position}` puts an object down at once and nobody moves. `RemoveProp {Position}` takes it away. **FILES** The game's own events use the first 18 times (gunslinger targets, gold nuggets) and the second 54 times. Its `Effect` is `Pop`, once `FadeIn`, once `Animation`; the last two were not tried.
  - **GAME** Seen: campfire, wagon, broken wagon, road sign, toll gate, horse, ox, gravestone, berry bush (tiny), mushrooms, dead deer, bottle, fallen tree, well.
  - **FILES, GAME** Campfire, sign, well, fallen tree and toll gate are small levels (`DT_PropVisuals` type NewEnumerator1, `Maps/Waypoints/L_*`). Their contents stand far from the level's middle, a well for example 860 units, and the game uses only the x of the asked place: they always stand at the same distance from the viewer. Found by comparing 13 places in frames. `PROPS` in `stage-rules.mjs` has the numbers. The other objects stand exactly where asked.
  - **OUT** `WaypointSupplies` shows nothing: everything in its level is hidden until `SetPropGroupVisible` switches a group on (`State01` to `State03`). Not tried.
  - **OPEN** An object with a picture of its own, a car for example. Type NewEnumerator0 is a plain flipbook, so an own flipbook in an own row should do. Not tried.
- **Effects**
  - **GAME** `PlayCharacterVFX` on a person shows: `HuntingCostumeChange` (a puff of dust), `FightCloud`, `Nitro_Explode_Mining`, `Nitro_Explode_Gold_Nuggets`, `Tornado` (with flying wagon parts; still turning after 15 seconds, behind the next scene too).
  - **OUT** `Inventor_Debris` and `Lightning_01` on a person: nothing to see in 2.4 seconds.
  - **OUT** `PlayVFX` at one of our places: nothing to see (puff, fight cloud, explosion).
  - **GAME** An effect at a place: put an invisible person there (look `Can_Damaged`, the game's own "nothing"; hidden before it is seen) and play the effect on them. Puff, explosion and tornado were seen that way. The fight cloud was not (one try, with a stand-in that was taken away at once), so the editor offers that one only on people.
- **GAME** Photographing a place without the party: hide the travelers, oxen and wagon, take the frame two scans later (at once they shine through) and show them again. Left hidden, the camera stops following the ground, and hilly places are seen from below it (`placeShot` in `work/campaign-sim.lua`).
- **GAME** Bubbles, effects and objects stay correct when a traveler has walked off, and the wagon goes on normally after the scene.

## Events that start a Blueprint: the way in for minigames made in Unreal (2026-12-23)

- **FILES** An event's header has `VisualScriptName`. The program loads `/Game/Blueprints/Events/<name>.<name>_C`. Three events use it: the two river crossings (`BP_RiverCross_Controller`) and the gravestone (`BP_Gravestone_Controller`). `CallScript {FunctionName}`, used 32 times, calls a function of that Blueprint.
- **FILES** The parent is `BP_EventBase`, with `EventStart`, `EventEnd` and `EventContinue`. `EventContinue` calls `SetEventContinue` of the game mode. The river's functions call it only when their animation is over. `BP_EventLoadLevel` is a child that loads a level when the event starts and drops it at the end.
- **GAME** A Blueprint that only our pack brings is loaded and runs: `BP_EventBase` copied as `BP_StudioProof`, named in the story's morning event, was in the world during every scene (`work/script-hook-lab.mjs`). No UE4SS is needed for it.
- **GAME** The event waits for the Blueprint. A scene that calls `EventContinue` went on at once. The same scene with a call to a function that does nothing stood still for 32 seconds, until the test ended. So a minigame can take as long as it likes and hand the story back with `EventContinue`.
- **GAME** A trap in the parent: its `EventStart` and `EventEnd` do nothing but call `EventContinue`, so calling them does not hold the story.
- **FILES** The program lists the event types it knows, about 120. The game's 826 events use nearly all of them. Three it knows but never uses: `AddXP`, `AudioActionSFX`, `DevDisplayDebugText`. Worth a look for later: `RevealStat`, `StatusHeal`, `SetOxen`, `SetWeatherConfig`, `SetSkyConfig`, `AudioActionMusic` (also `UI`, `Foley`, `Ambient`), `FishingMinigame`, `RaftBegin`, `RevealWaypoints`, `AddSurvivors`, `UnlockItem`, `UnlockWagon`, `QueueEvent`, `SetTimeTillRescue`, `SetChallengeSuccessDisplay`, `SetPartyHUDVisibility`, `UpdateRouteChallengeText`.
- **FILES** The program's error messages name the fields each event type reads ("AddPropInstant: Effect is not valid"). Search the program file for the event's name to find them.
- **FILES** To count or search nodes, unpack `TheOregonTrail/Content/Events` from the game's pack: `cache/extracted` holds only a few of the 826 events. Nodes are written `"AddProp#1"`, so a search for `"AddProp"` finds nothing.
- **GAME** **A minigame made in Unreal 4.27 runs in the game** (2026-12-23, `unreal/games/proof.json`, trial W2LRpP). The morning event calls our Blueprint, our page comes up over the darkened trail, its button closes it and calls `EventContinue`, and the scene plays as usual. The whole journey went on to its end, six scenes, no UE4SS needed for the game itself.
  - The page's button was pressed by the probe (`OnClicked:Broadcast()`), with `gamepage`, `gamebutton` and `gamepress` in the expect file. Real keys: see below. **OPEN** A real mouse click, and a controller.
  - The pack holds only our two files. They name the game's `BP_EventBase`, and the game uses its own. The empty stand-in with the same function names was enough for the editor.
  - **FILES** Cooked with `-Unversioned`, our files carry the same version marks as the game's.
  - The Blueprint made for the morning stays in the world for the whole morning, over several scenes. A new morning makes a new one.
  - Unreal's own font (Roboto) and grey button work without being in our pack. The game's font and buttons would need stand-ins too.
- **GAME** **Won or lost comes back into the story** (2026-12-23, `unreal/games/won-lost.mjs`, trial WdOlpG: won, won, won, then lost, won, lost). `CallScript` has no field for a result, and the game mode can only read an event's variables. The way that works: the call is followed by a menu with two answers (`MenuSelect`). Our page calls `EventContinue`, waits half a second, calls `OTGameMode:SetMenuOption(0)` for won or `(1)` for lost, as the game's own buttons do, waits a moment more and closes. It covers the menu all that time, so nobody sees it. Money, morale and remembered facts followed the right answer every time, also twice on one morning.
  - **GAME** What the game mode's functions take, read in the running game: `SetMenuOption(MenuIndex: int)`, `SetEventContinue()`, `GetEventVariable(Name: name) -> int`. So a page could also read the event's own numbers.
  - **FILES** To compile against a class the program itself brings, make a C++ module and class of the same name in our project (`/Script/TOTSimulation.OTGameMode`). The cooked file only names it, and the game uses its own.
- **GAME** **A moving game made in Unreal works: the car chase** (2026-12-23, `unreal/games/chase.mjs`, trial KF9mPM). 30 seconds on Easy, 40 on Hard, moved by the page's own `Tick`, with 17 pictures of our own. Reached the end twice and was caught once, on purpose, and the story went on accordingly. Seen in pictures from the game.
  - **GAME** Real keys reach the page: Enter, the arrow keys, W, S and the space bar, as Windows key messages to the game's window (`work/lab-keys.ps1`). The page takes the keyboard with `SetKeyboardFocus` in every `Tick` and answers `OnKeyDown` with `Handled`, so the game's own screens get none of them.
  - **GAME** With `-nullrhi` or `-RenderOffscreen` the game has no window at all, so nothing can be sent to it. `work/test-campaign.ps1 -Window` gives it a real one that stays hidden.
  - **SIM** The same rules run without Unreal (`unreal/play.mjs`). This found that the first version was unfair on Normal and Hard and could be won on Easy by doing nothing. Test the rules there before building.
  - A pure node in a Blueprint is worked out again by everyone who reads it. A random number has to go into a variable first.
- **OPEN** The game mode also has `SetActiveVisualFilter`. A Blueprint started by a story's events may be the way to a picture filter for one story only.

## Installing Unreal Engine 4.27 (2026-12-23)

Read from Epic's own files and seen in its launcher on the owner's computer. This is about the tool, not the game, so the lines have no GAME mark.

- **FILES** What Unreal 4.26.2 is made of, from the install list in its `.egstore` folder: the engine itself 14.5 GB, Linux 8.1, Android 6.1, iOS 5.4, templates 2.4, starter content 0.8, engine source 0.2. Not installed there: editor symbols 29.4, HoloLens 5.5, tvOS 3.4, Lumin 2.0. For our packs only the engine itself is needed.
- **OUT** "Count on 45 GB or more" for 4.27. That took the whole 4.26 folder (37.5 GB) as the measure, and most of it is other devices.
- Epic Games Launcher 0.139.0 has no version list on the Unreal Engine page: its Install button and the gear beside it are for the newest version (5.9.0). **OUT** Searching for "4.27" on Develop > Tools: "No tools match your filters".
- **The way that works:** a `.uproject` file with `"EngineAssociation": "4.27"` in `Documents/Unreal Projects`. Develop > Projects then shows it with "UE 4.27, not installed", and the missing version can be installed from there (Epic's release notes, launcher 0.124.0).
- **FILES** What arrives is 4.27.2, changelist 18319896 (`Engine/Build/Build.version`).
- 4.26 stays installed: the owner's project `OregonTrailMod` uses it.
- Installed on 2026-12-23, about 19 GB with templates. `UE4Editor-Cmd.exe <project> -run=CompileAllBlueprints -unattended -nullrhi -nosplash` starts and ends in 40 seconds. Its one error is in a tutorial file of Epic's (`IWBE_Blutility`), not ours.
- **C++ add-ons for the editor** need the .NET Framework SDK (4.6 or later). Without it Epic's build tool stops with "Could not find NetFxSDK install dir". In Visual Studio Build Tools 2022 it is the part `Microsoft.Net.Component.4.8.SDK` (6 MB to download), installed on 2026-12-23. An administrator's yes is needed.
- The compiler that is there (MSVC 14.44, much newer than 4.27) builds our add-on with 4.27 without changes: 66 seconds the first time, 13 after a change. The older VS 2019 compiler is not needed.
- Making the Blueprints takes 11 to 34 seconds, cooking 11, all without a window (`work/unreal-games.mjs`).
- **FILES** `BP_EventBase` is a child of `Actor` with `EventStart`, `EventEnd`, `EventContinue` and `CreateSimSequence`. That is all a stand-in needs.

## Years and party size

- **GAME** A campaign can start in 1971 with two travellers and be played to its finish.
- **FILES** The game's roads, shops and town events end in the year 2000 or earlier. Campaigns starting in 1890 or later get their copied rows extended to 9999.
- **GAME** Empty places in the party are `NotPresent`. `GetCharacterCount` still answers 4, as it does for the game's own small parties.
- **GAME** The game hands out class items to empty places too: a party of Duke and one Banker started with $150 of banker money instead of $50. Fixed: an empty place has a character type of its own with `AddCharacterItems` 0, as in all of the game's own small parties. Seen again after the fix: $50.
- **SIM** Years after 2000, and parties of one or three.

## Several scenes on one morning, and long stories

- **GAME** A scene can come right away, on the same morning as the choice before it (`right away` in a script, "Right after the choice" in the Story map, `scene.now` in a project). The choice saves the next scene as always, and then goes straight on to that scene's page. Played with `work/right-away-demo.md` on 2026-12-22: five scenes with a slot machine between them on day 1, a traveler who leaves and comes back on day 2, an ending right after a town scene on day 9. 60 checks against the saves.
- **GAME** The game saves only once such a morning is over. The checker (`work/choices-verify.mjs`) compares the whole morning with that save and takes the money from the pages in between.
- **SIM** Quitting between two such pages: the scene that was next plays on the next morning. This follows from how it is saved. Nobody has tried it.
- **GAME** A story of 200 scenes is no problem for the game. A made-up one with 202 scenes (event file 1.6 MB, 5,125 steps) was played from a scene near the end of the list, where the game first has to pass some 160 others every morning: pages came as fast as in a short story.
- **GAME** A real script of 200 scenes plays to its end: Fear and Loathing on 2026-12-22, 81 scenes with up to five pages a morning, 1,300 miles, 70 days, ending "The honest one". Order, days, money, items and remembered numbers all matched the saves (437 checks). A choice without a result page that leads to a scene right away works too.
- **GAME** Vegas Vacation with 200 scenes, too: 97 scenes, 65 days, ending "The long way round", 522 checks (2026-12-22). Beavis and Butt-Head as well: 84 scenes, 64 days, ending "The couch", 450 checks.
- **GAME** A remembered number can go below 0, and the save keeps it. Seen in Next of Kin for Hire (*Exposure* from 0 down to -6, one step at a time) and in six other stories. So a choice with −1 is never wasted at 0: it is a head start, and a condition like "below 1" stays open. Think of that when setting the number an ending asks for (`work/story-stats.mjs` counts the same way).
- **GAME** A thread over four scenes holds for a whole trip with four people: in Next of Kin for Hire the mail for Bo was started on day 10, went on on days 15 and 47, and its last choice (needs *Tenant* at least 3) was open on day 55. 102 scenes, 63 days, ending "Four shares", nobody died, 539 checks (2026-12-23).
- **GAME** All 18 scripts play to an ending with 200 scenes (2026-12-22 and 23): 75 to 117 scenes a way, 55 to 93 days, 9,502 checks against the saves in all, no mismatch. One way each, with a probe that repacks, repairs, buys food and gives medicine by itself. Table in CLAUDE_PROGRESS.md, session 21.
- **GAME** The game saves when an achievement is reached (seen: Guidebooks), on whatever page that is. It writes the last save again with only the achievement added, so it is not a save in the middle of a morning. One thing can change besides: things without a place on the wagon (a place below 0, such as -1 or -3) are all given the place -999 (seen in Salt and Silver, day 31). Their number stays the same. `work/choices-verify.mjs` knows this now. It also counts the pounds the party ate since the page when it compares food.
- **GAME** Food from a scene that finds no room lies outside the wagon in the save (position -999, -999) until the player repacks. In the Beavis run 52 of 150 pounds had to be left behind on day 55. The wagon was full by then, with places broken.
- **GAME** A choice that costs goods without "or what you have" (for example −1 Foodstuffs) stays closed when those goods are gone, and food is eaten on the road. Seen with Vegas Vacation 2.3, choice 3, on day 24. The game does what the script says. For a lab run take a route without such choices: `work/story-lab.mjs` now warns about them ("Take care").
- **SIM** One trip through a 200-scene story shows about 80 pages on 29 mornings (4,000 random plays, `work/story-stats.mjs`).
- **FILES** A check uses the best traveler. With the skill at 0 to 6 it works in 10, 33, 50, 67, 83, 95 and 100 of 100 cases; "(hard)" counts the skill 2 lower, "(easy)" 2 higher. So a plain check cannot fail once anybody has 6. EuroTrip's party starts with Wit 6 and Attitude 6: 11 of its 13 checks could never fail, and nobody would have seen those "Fails" pages. They are "(hard)" now (83 in 100). No other script tests a skill that starts at 6. Long stories raise skills fast, so new scenes give the tested ones only now and then.
- **OUT** A limit below 300 scenes. 200 scenes are read in and compiled in under half a second, and the Story map draws them in under one. 300 is the Studio's own limit (`journeys.mjs`).

## Story scripts

- **SIM** All 18 scripts in `docs/stories` can be read into campaign projects (`story-import.mjs`) and pass everything the Studio checks before staging.
- **GAME** The first one has run in the game, on 2026-12-22: Fear and Loathing, from Los Angeles to Home, in two parts. Days 1 to 45 come from one run, days 46 to 73 from a second run that went on from the first one's save. In between, 30 of its 37 scenes came up in the right order and in the right town, one a morning. Every choice did what the script says to money, items and remembered facts, and the ending was "The honest one". Vegas Vacation came second, see the next line. The other eight have not run in the game.
- **GAME** Vegas Vacation ran on 2026-12-22 from Chicago to Home in one unbroken run: 28 of its 33 scenes in 71 days, ending "Dinner", every choice as the script says (92 checks against the saves). A second run went on from its save of day 43 with other choices: 11 scenes, ending "The ice fact", 33 checks. Ellen, Rusty and Audrey left and came back by name both times. A third run from that save did the same with the third choices, and stopped on day 61: its plan took a choice for $1000 with $850 left, which the game keeps closed. When picking choices for a lab run, count what the shops cost. The pack was built from c193a4c, before medicine and more clothes were added.
- **GAME** In both runs the whole family had dysentery from about day 50 on, and one died: Rusty on day 69, after the last scene, and Ellen on day 66. The probe is partly to blame: it nearly always treats traveler 1 only.
- **GAME** 15 of the 18 tools were used in 71 days, so that number is right. Six stacks of them nearly fill the wagon at the start: only one sack of flour fitted, and food ran out for a day on days 17, 28 and 53.
- **GAME** Nobody has yet finished it in one go. Two unbroken runs were lost: one party starved on day 71, one died of dysentery on day 56. In both the probe shopped badly: it held $65 back instead of buying food, and it never bought medicine.
- **GAME** **A story does not notice that somebody died.** Gonzo died of dysentery on day 52. The nine scenes after that went on as written: he talks at the airstrip, drives the last two hundred miles and buys a dog in August. The Studio has no way to ask for it: a scene or a choice can ask for the size of the party, not whether a certain person is alive. This concerns every story with companions.
- **GAME** Since 2026-12-22 a story can notice a death. A traveler of a fixed party can have a scene for it, and a choice can ask whether somebody is alive, dead or with the party.
  - The scene comes on the same morning the game reports the death, in place of the one that was due, once. Seen with Gonzo: "Gonzo has died of Dysentery" and his scene stood on one page (save of day 50, with the dice of that night set and his medicine taken out). Also from a save in which he had been dead for two weeks: the scene came the next morning, no scene followed it, and Duke reached Home.
  - Two dead at once, one of them the leader: each scene comes, one a morning, in the order of the party. The journey goes on without the leader.
  - Somebody who is away counts as alive. Seen with `work/deaths-lab.mjs`, which repeats the last two points in about six minutes, and in Vegas Vacation from a save of day 34: Ellen, Rusty and Audrey all away, Rusty and Audrey back on day 46, Ellen on day 47, and no death scene. The run reached Home on day 66 and all 14 choices match the saves. At the end Clark had 3 health and the others 2, with the old amount of medicine and clothes.
- **FILES** All 18 scripts now start with Medicine (3 pieces, 6 in Vegas Vacation), and 17 have a scene for each traveler who can die. The Long Way North has one traveler, so nobody could go on.
- **GAME** **Starting supplies can starve a party.** With 10 Clothes, 18 Toolbox and 6 Medicine (8165b72 to cd05535) Vegas Vacation had no room for a single sack of flour, in the first shop or in any town until day 38. The food was gone by day 7, and Audrey starved on day 39. Blow had the same fault (**SIM**). Fixed with 15 and 21 tools. Vegas Vacation was then played from Chicago to Home with the new amounts (trial 3gwm1L): 28 scenes, all as in the saves, everybody alive, health 6, 3, 6 and 2 at the end and never below 2, 8 Clothes and 11 Medicine used (some of it bought). One run, so luck has its part. Blow has not been played.
- **SIM** Scripts 11 to 18 (Codex) have 15 Toolbox, 3 Medicine, and 6 Clothes for two people, 8 for three, 10 for four. With that a player who repacks never goes hungry in 100 plays, and one who never repacks does in 2 to 11 of 100. Next of Kin for Hire has four people: with 18 Toolbox there was no room for flour in the first shop, and every play without repacking went hungry (25 days a play). With 15 it is 9 of 100, with 12 it is 16, with 10 it is 26. So more tools are not always better, and neither are fewer.
- **GAME** How the first shop packs, matched place for place with the bags of two runs: the story's own things by the id of the item, then the money, then what the classes bring, then what is bought. Each stack goes to the first free place, row by row from the top left. It is turned only if it fits nowhere as it is. Things stay where they are later on, so places can be free and still not take a sack (2 x 3 with one corner missing). `work/wagon-room.mjs` rebuilds this, and `work/story-import-test.mjs` now refuses a script that starts with food for less than two weeks and no room for flour.
- **SIM** `work/food-room.mjs` plays whole journeys with these shapes. A player who repacks and buys meat too goes hungry in 0 to 5 plays of 100 in eight stories, and in about a third in Beavis and Butt-Head and in EuroTrip (0.5 to 1.5 days a play). The Last Full Tank is tight: Boone's trap has no room at the start (it had none before the medicine either), and a player who never repacks goes hungry in most plays. **OPEN** None of these has been played in the game.
- **GAME** For probes: a day with a scene has only some six ticks on the road, so a check on every 20th tick hardly ever runs. That, and medicine always coming first, is why the test player never used the Clothes in some runs. Illness in the runs before 2026-12-22, 14:00 looks worse than a player's would.
- **SIM** Medicine needs room that food needs too: a stack of 3 takes 2 of the wagon's 36 places. In a rough count (places only, 500 to 1,000 plays) 3 pieces on top of 21 tools raised hungry plays from 29 to 54 in 100 in Salt and Silver and from 0 to 7 in Fear and Loathing. With 18 tools they are back at 29 and 0. Six pieces are too many for EuroTrip (15 in 100). More pieces of clothing cost no room, because 10 share a stack.
- **FILES** How long an illness lasts (`StatusEffectDurations`): dysentery 7 to 10 days, cholera 7 to 9, typhoid 21 to 28, measles 7 to 18, fever 5 to 10. Medicine takes 20 percent off (cholera, infection and snakebite 50), herbal medicine 6 (15), a doctor 10 (25), a day of rest 3. `IllnessHygieneLevels` has rows for hygiene 0, 1 and 2 only, with higher chances the lower it is (`LowestPercentChance` 50, 20 and 0). That points to dirt as the cause of illness, so clean clothes should prevent it. How the game uses the row is not proven.
- **GAME** A story item can be lost. When a scene gives something and the wagon is full, the game opens "Inventory Overflowed", and what finds no room can be left behind. The probe left the Portrait behind that way on day 48. So a story should remember an important thing as a fact too, and not only ask for the item.
- **FILES** A script does not say who is a man and who is a woman, and nothing in the game's tables can fill that in. The import gives everybody a man's portrait and says so.
- **SIM** Road scenery from a script is kept with the road (`route.scenery`), but nothing builds from it yet. See Scenery.

### The lab's loop

- **FILES** `LoopAsync` of the mod loader (UE4SS 4.0.0) runs its function on a second thread. Nearly all probes in `work` start their scan that way, with `ExecuteInGameThread` inside.
- **GAME** After a pause of the game (another program had the processor) all the scans that had piled up run in one frame, 22 and 39 of them in one run.
- **GAME** One crash (access violation inside UE4SS, on the game thread), 2 seconds after a second `LoopAsync` that wrote to the log. **OPEN** That the two threads got in each other's way is likely, not proven.
- **GAME** `LoopInGameThreadWithDelay(150, scan)` does the same work on the game's own thread. `work/campaign-sim.lua` uses it now. The other probes are unchanged.

### The game's winter: every journey ended on November 16 (2026-12-22, solved)

- **GAME** The game has a last day. In the night from November 15 to 16 the health of every traveler goes to 0, however well they are (seen: 5 and 6 to 0 between two ticks of the change of day), and the journey is lost. Salt and Silver starts on October 1 and was lost that way on day 46, after 56 of its scenes. Of the 18 stories only that one reaches the date. Please Hold for Earth (September 1, about 74 days) ends just before it. The others have 60 days or more to spare.
- **FILES** `Globals`: `WinterMonth` November, `WinterDay` 16, `WinterPreDays` 30 (from then on the winter's strength grows from 0 to 1). The program has its own ending for it, `ECompleteState::FailureWinter`.
- **GAME** Proof that it is the date: the save of day 45 with only its calendar moved back 100 days plays on past day 52. Unchanged it is lost that same night, every time (a save holds the dice of the night, so loading it again never helps).
- **GAME** The game's own count: `gm:GetDaysUntilWinter(d, e, on)` with three empty tables, then `d.Days`, `e.EffectIntensity`, `on.bWinterEnabled`. It is a function of the game mode, not of `WinterUtils`. A new Salt and Silver said 46 days, enabled. `vitals=1` in the probe's expect file logs it at every change of day, with everybody's health, morale, hygiene and stamina.
- **GAME** **The switch.** A journey whose `Scenarios.Modifiers` names a `ContractModifierSets` row with the modifier `OverrideWinterStartDate`, all arguments 0 or empty as in the game's own Zen mode, has no winter: "360 days, enabled false". A journey that started on November 1 was played past November 16, 17 and 18, the last days from a loaded save. `native-campaign.mjs` now gives every campaign a set of its own with this one modifier. The game's own journeys keep their winter (`work/scene-effects-test.mjs` checks both).
- **GAME** A whole story has crossed that day: Salt and Silver, begun on October 1, ran 69 days (to December 8) and ended on its own last page.

## Reading a game run (work/choices-verify.mjs)

- **GAME** "If Boone here" asks the right thing on a page that comes right away too, also when the person came back or left earlier on that same morning. The Last Full Tank asked three times and got the right page each time.
- **OUT** The first check of that run said the game had it wrong. It did not. The checking script did: when neither way of a choice has a text of its own, nothing in the log says which way it went, and the script took "works". It now looks at the page that came next. It also asked the save from before the morning, which cannot know who came back since.
- **GAME** Damage to the wagon can be mended again by the party on the same day (`WagonDamage` 18, 19 in the first save, 18 with another part by evening). So compare it with the first save after the page, not the last one.
- **GAME** The game reads the switch when a journey begins and keeps the answer in the save. So a journey begun with an older pack still ends on November 16, also after the pack was replaced. Start it anew.
- **OUT** Hunger, the "worn wagon" event and what was in the bag. The same night was lost with 350 pounds of food and with the state "Starvation" taken out of the save. Values in the switch's arguments (a month and a day) are not needed.
- **FILES** Starvation, looked up on the way: each day a chance of 10 percent (10 points more every day) to lose 1 health, 1 morale a day, 10 percent of the stamina.
- **FILES** A script's "When" gives the import a year and a month, and the journey starts on the 1st. A day in it is not read.

### The road under a story (from the lab run of Fear and Loathing, 2026-12-22)

- **GAME** The wagon makes 18.4 miles a day at the Steady pace (2.3 mph from 9:00 to 17:00). 1300 miles are about 71 days, with some 30 scenes on them.
- **GAME** Everybody eats 4 pounds a day at the ration "Filling". Travelers who are `NotPresent` do not eat.
- **SIM** Four scripts could not pay for the food their journey takes: Beavis and Butt-Head, Jay and Silent Bob, The Last Full Tank and The Long Way North. Fixed on 2026-12-22: their scenes hand out enough on every way through. EuroTrip could pay at the start, but loses up to $300 in Amsterdam with 60 days to go. Its scenes hand out food from there on. In Fear and Loathing the bills of chapter 3 do the same, and its scenes hand out food from there. The import says for every script how long the journey takes, how much is eaten and what is missing ("Food for the road"). It counts food from scenes from the day it is given, on the worst way through, and takes it that nobody eats while away. Money earned or spent in scenes is not counted, and neither are the prices of a town. It does not look at room in the wagon either.
- **SIM** Food is eaten, so a choice that costs some later on is often closed: "Share the nachos" (−1 Corn) could not be picked, because the corn was gone weeks before. Write "−10 Corn or what you have".
- **GAME** Wear breaks about two places of the wagon every five to six days (`WagonWear` grows 3.6 a day, the limit is 20). What lay there is pushed out and has to be packed again.
- **FILES** Where that comes from: 8 hours a day x `WagonWearScale` of the wagon (0.9) and of the difficulty (0.5) x the country (`Regions`: 0.9 on the prairie, 1.35 in the mountains). At normal difficulty one or two places break each time (`WagonWearDamageMin` and `Max`).
- **SIM** So 15 to 25 of the 36 places are broken after 70 to 85 days if nobody mends them, and a load that fits at the start does not fit at the end. This is true for every story. A party with money can buy a Toolbox, but nothing tells the player to. So all ten stories start with 12 to 24 pieces, and EuroTrip gets 9 more on the way. Not known: what `SlotDamageLimit` (20 for the sail wagon) does when it is reached.
- **FILES** The sail wagon has 7 x 6 places, and its mast blocks 6 of them in the middle (value 3 in `WagonDamage`). 1 and 2 are broken places. Two sacks of flour, water, a 2 x 2 item and the small things nearly fill it.
- **GAME** An item given by a scene that does not fit opens the same "Inventory Overflowed" page. It can be packed by hand.
- **GAME** The first shop's cart takes only what fits: of three sacks of flour (175 pounds each) two went in, beside a 2 x 2 item, water, coffee and clothes. So a party cannot pack food for 71 days on the first day. It has to buy some on the way.
- **GAME** Without food (from day 45 on) the two travelers made about 8 miles a day instead of 18. Morale was 0 after 4 days, health went down by 1 every few days, and on day 71 the journey was over, about 35 miles short of the next town.
- **GAME** A lost journey looks like an arrival to a probe: game state 11 and a save without a journey, both times. Only the profile tells: `ScenarioTypesComplete` names the campaign after an arrival. The probe and `work/campaign-verify.mjs` look at that now. Before, a starved party counted as "reached Home".
- **GAME** For probes: `UseWagonRepairItem(place in the bag, x, y)` repairs one place with one piece of a Toolbox. `GetWagonDamage({})` answers with one number per place, row by row. `SetLocationShopEnter()` opens the shop of a town the party is in, then `ShopAddItem` and `ShopCheckout` work as in the first shop.
- **GAME** Dysentery came in both long runs of Fear and Loathing (days 35 and 49 in one, day 48 in the other) and again in the continuation. Health falls by 1 every few days, once by 2 in a night, and the other traveler catches it. **FILES** `StatusEffectDurations`: 7 to 10 days, then 4 days immune, 15 percent contagious. The daily chance to lose 1 health starts at 0 and grows by 10 points (`StatusEffects`).
- **GAME** One Medicine took a weak traveler from health 2 to 6 in three cases. In the two of them that the saves cover, no illness was running any more. Given while dysentery was running, it left health at 3, and the illness was 2 days shorter (one case in the saves). So it pays to buy more than one. 
- **FILES** Low hygiene brings the illness (this was open before): `IllnessHygieneLevels` starts at 50 percent at hygiene 0, 20 at 1, and 0 at 2, where it grows by 2.5. Higher levels are not in the table. **GAME** It fits Vegas Vacation: hygiene was 6 at the start, 4 on day 10, 2 on day 27 and 0 on day 53, and the first dysentery came at 0 to 2. Clothes give 3 points. **SIM** So four people need some 10 to 13 Clothes for 69 days.
- **OUT** `InventoryAutoPack` and its neighbours: names in the program file, but not functions a probe can call.

## Scenery

- **FILES** A road's look is `Routes.DepartureVisualLink` and `ArrivalVisualLink`, a row of `DT_RouteTableData` (trail tiles, background, horizon, hunting ground). A town's look is `LocationVisuals.VisualLink`, a row of `DT_LocationTableData` (one level). The game has 39 road looks and 63 town looks, one of each a test row. All are listed with plain names in `scenery.mjs`.
- **GAME, FILES** Two looks are empty, and the wagon hangs in the sky: the road `HotDesert` (its row has no ground, background or horizon) and the town `FortWallaWalla` (its level file is 2 KB, Fort Boise's is 95 KB). Nothing in the game uses them. The Studio no longer offers them. A story that names one gets `Desert` or the usual town.
- **GAME** All other 37 road looks and 61 town looks were photographed on 2026-12-22, and each shows a complete landscape. That includes six the game never uses itself: the roads `TruckeeRiver`, `NorthTrail` and `TruckeeMeadows`, and the towns `S_Treaty_LakotaVillage` and `ThreeIslandCrossingDry` / `Wet` (those two look the same).
- **GAME** A campaign's own towns and roads can wear these looks. Seen on 2026-12-22 in one story (`work/places-demo.json`), at the right time and place: towns `CT_LakeTahoe`, `CT_SuttersMill` and `CT_CityOfRocks`, roads `CaliforniaForest` and `Desert`. In a second journey also `ConiferousForestSnow`.
- **GAME** Not every town and road meet at the same height. Out of City of Rocks onto `Desert`, a piece of the town hung in the sky behind the wagon for a while. The game never joins those two itself; it uses 61 pairs of town and road looks (`Routes.Start` with `DepartureVisualLink`). Which other pairs do this is not known. Three more seen on 2026-12-23: Chimney Rock, Courthouse Rock and Register Rock next to snowy or wooded roads get floating forest and gaps at the edge. For pictures, take the roads the game joins to a place.
- **FILES** The rest of a landscape does not come with the look. It is set by other fields of the road's row: `Region` (weather, animals, wear, hygiene), `EventTagGroup` (which chance events can come), `FishingEnvironment`, `FishingFishGroup`, `IllnessGroup`. `scenery.mjs` sets them together, with the values of the game's own roads in such country.
- **GAME** Campaigns used to copy Fort Kearny's arrival and leaving pages, so every town greeted the party with "ENTERING FORT KEARNY". Each town now has its own events (`E_<town>_Arrive`, `_Leave`). The arrival page was seen with the town's own name and text.
- **FILES** Fort Kearny's arrival also let the player heal one traveler. Only 4 of the game's 55 arrivals do. It is now a choice per town (`heal`). **GAME** The page asking who should get well was seen, with the living travelers as buttons. That the chosen one gets better was not checked; the steps are the ones of the game's own page.
- **GAME** A `DisplayPage` with a Continue button is drawn (the arrival pages are one). So the older note that a scene without choices was never drawn as a `DisplayPage` was probably the old probe.
- **GAME** The picture runs behind the journey at the probe's 10x speed (`SetSimTravelScale`): the game says the wagon is in the next town while the screen still shows the last one. **Never judge a look from a frame taken at 10x.** `places=1` and `tour=1` in the expect file travel at the game's own speed.
  - The next town only comes into the picture through its arrival event, which waits (`MoveToModelPercent`) while the wagon walks up to it for more than 20 seconds. `SetEventModelTravelProgress(1.0)` skips that walk, and then the wagon stands on the old road with the new town floating ahead of it. An ox hanging in the air in a frame is this, not a bad look.
  - To save time, speed up the whole game (`GameplayStatics:SetGlobalTimeDilation`, `clock=N` in the expect file), not the travel.
- **GAME** A road's own look starts late. On an 80-mile desert road out of City of Rocks the picture still showed the town's surroundings after 64 miles, and desert at the end. The game's own roads are 21 to 999 miles, half of them under 80. So a road shorter than about 80 miles may never show its look.
- **GAME** Weather can be set by a scene: `SetSkyConfig` and `SetWeatherConfig` before its page. Heavy rain was on the scene's page, on the road after it and in the next town the same day. The pairs in `WEATHER` (`public/scene-rules.mjs`) are the game's own.
  - **GAME** Clear to see on the page after 11 seconds, on a prairie road: thunderstorm, blizzard, snow (at strength 3; at strength 2 only a few faint flakes), mist, and the dream sky (a dark sun in a yellow haze). Overcast is slight.
  - **GAME** Not visible on the page, neither after 11 nor after 30 seconds: dust in the air, heat, rainbow. Also nothing after 11 seconds: shooting stars, northern lights.
  - **GAME** The dust storm is only a slight warm haze, after 11 and after 30 seconds. It does not look like a storm.
  - **GAME** `Rain_Stage2` ("Light rain") shows no rain but a faint rainbow, in both tests. The profile called `Rainbow` shows none.
  - **OUT** The lab's graphics settings as the reason: all quality levels are at 3 or 4.
  - **FILES** Each weather is an effect object (`VFX/WeatherFX/BP_…`, listed in `DT_WeatherConfig`) with its own sequence. Dust and heavy rain are built the same way, so it is not known why dust is so weak. The game's own dust event lets 30 seconds pass on the road before its page.
  - **FILES** Shooting stars and northern lights are only used by the game at night: in camp, and in the Meteorite quest, for one hour. Story scenes play in the morning, so they are the wrong place for these two.
  - **OPEN** Whether dust and heat show better on the road than behind a page. Try next: a road frame on the day of such a scene.
- **FILES** The picture filters (`DT_VisualFilters`: black and white, old paper, painted, green screen, poster) are a setting of the player's profile. No event can set one, so story files alone cannot limit a filter to one story.
- **FILES** No event sets the clock. Time of day comes from the start hour and from "hours pass" (`AddTime`).
- **FILES** The fog tables (`DT_RouteFog`, `DT_LocationFog`) are keyed by those same scenery names, not by road or town ids. New roads and towns need no fog rows of their own.
- **GAME** World drawing can be switched off as a whole: `BPFL_UI_Menu_Functions.SetGameRendering`, which calls the engine's `SetEnableWorldRendering`. Read it with `GameplayStatics:GetEnableWorldRendering`. The shop, map, party, contracts, hunting and pause screens use it.
- **GAME** **Solved: story pages over black instead of scenery, in campaigns only.** It was the lab probe, not the campaign.
  - Cause: the opening shop switches world drawing off at the end of its opening animation, about 12 ticks after it appears, and on again when it closes. The probe checked out at once, so "off" came after "on" and stayed for the whole run. The road screen never opened either.
  - Fix: the probe waits until drawing is off (the shop is really open) before `ShopCheckout()`. The same pack then shows scenery behind every page. The probe now logs "world not drawn behind …" if it happens again.
  - **GAME** It came back in later towns on 2026-12-22, at three of six town shops in one run (8 of 48 pages black). There the paper that plays on arriving was still over the screen when the probe's shop visit began, and the shop opened behind it, after the probe had already left. The pictures taken at that moment show it: the open shop in the three good towns, paper in the three bad ones. At two other towns with paper it went well by a few ticks.
  - Fixed: the probe also waits in town shops, until the paper is gone and the scenery is off. In a replay the wait was needed once (21 ticks more), and the pages after it had their scenery.
  - **OUT** The game standing still for some seconds as the cause: it did so near one of the three towns only.
  - A player has to click the checkout button on the open shop, so this should not happen in a normal game. That part is reasoned, not tested by hand.
  - **OUT** The picture of the scene (neither page had one), the fog tables, the Fort Kearny scenery (the original journey from Fort Kearny draws it), the trail tiles, sky and camera (the same in both runs), 10x travel speed (still black at normal speed).
  - Correction: the shop was first marked ruled out, because waiting 12 ticks changed nothing. 12 ticks is exactly how long the animation takes. When a test is about timing, wait for the state, not for a number of ticks.
- **GAME** **Solved: a story page after a town was never on screen, or sat on blank paper** (scene 3 of the 1852 demo, open since session 6). It was the lab probe, not the story.
  - Cause: arriving in a town can play a paper transition (`BP_TransitionLoader`). It starts about 16 ticks after arriving and takes up to 95. The probe left after 1 tick, and the transition then stayed over the road with the travel screen hidden.
  - `BP_TransitionLoader.State`: 10 = none, 1 to 4 = arriving, 9 = resting in the town, 5, 7 or 8 = leaving.
  - Fix: the probe leaves a town only when the state has rested at 9 or 10 for 8 ticks, and never before 30 ticks. All three scenes are then drawn over scenery, and the run reaches its finish.
  - **OUT** No shop in the town before it, holding the simulation after departure, a minimum distance past the town, the last road into the finish, a slow start out of town, waiting 19 seconds on the page, cutting short the walk out of town (still cut short in the run that works).
- **FILES** The end of a leg opens `WBP_Leg_Complete_Menu` ("<leg> COMPLETED!" over the leg's map). It stays until its Continue button is pressed. The probe presses it since 2026-12-22.
- **FILES** `WBP_Pause_Menu` is not only a pause screen. It is also the "Choose your route" screen. It holds the Map, Party, Inventory and Journal tabs.

## Items

Compiler: `own-items.mjs`. Rules shared with the editor: `public/item-rules.mjs`. Lab story: `work/items-demo.json`, checked with `work/items-verify.mjs`.

- **GAME** A new item needs no program code, only rows and pictures. A made-up item was sold in the story's first shop with its own picture, text and price, bought, carried, used, given and taken by scenes, asked for by a choice, and written into the game's save. Seen on 2026-12-22.
- **FILES** The rows: `Items` (price in cents, stack, shape, a number of its own called GUID), `ItemUses` (what using it changes and which event runs), `ShopItems` (one per shop, key `Shop#Item`), `ScenarioInventoryItems` (starting supplies). Texts are in `ST_Database.csv`: name, `_Plural`, `Desc_`, `UseTitle_`, `UseDesc_`. Pictures are a row of `DT_ItemVisuals` (bag picture, outline, glow, message icon, sounds).
- **GAME** Numbers (GUIDs) far above the game's own are accepted. The game's own end at 60, ours start at 1000, made from the campaign's id so they stay the same in every build.
- **FILES** Shapes are named rows by columns: `Box2x1` is two high and one wide. One square of the bag is 84 pixels. The icon in the messages is 76 x 76.
- **GAME** Using an item: the game takes one from the bag by itself, and the item's event only does the effect. An event can raise and lower several stats and also write a fact that the story remembers (`SetQuestValue` on the story quest). In another run the traveler drank the tonic on day 1, and a choice on day 3 that depends on it led to the page for that ("The tonic makes the road very wide.").
- **GAME** The game's own messages name the item and show its icon: "-1 Mystery tonic", "Lou Health -1", "+1 Lucky coin".
- **GAME** A shop sells whole stacks for whole dollars, rounded to the nearest: price x stack x the shop's percentage. Checked on 15 goods at 110 percent, for example 14.85 became 15 and 26.40 became 26.
- **GAME** An own item of type `Food` is eaten like any other food. 30 pieces of jerky from the starting supplies were gone by the third morning, before the flour was touched. One piece counts as one pound.
- **GAME** Own items survive a fresh start of the game from its own save, and can be used after it.
- **GAME** With such a pack installed, the first shop of the original trail sells its own 12 goods and nothing of ours.
- **GAME** The wagon view shows own items with their pictures, own or borrowed, in the size they were given (one square, and two high), with the number in the stack.
- **SIM** Traders: every own item is listed in `TradeExcludedItemElements` for all trade groups, unless its maker allows trading. No trade was opened in the lab.
- **SIM** An item that was built once and then removed from the story keeps a plain row called "Old item", because a save can still hold it.
- For probes: `GetShopItems()` and `GetItem(id).Name` answer with the name on the screen, not with the row's key. `UseItemID(item, traveler)`, `GetCanCharacterUseItem(item, traveler, {})`, `GetCharacterStat(traveler, stat number, false)`, `GetShopItemStackCost(item)`.
- **OUT** Opening the bag from the road for a picture by calling `WBP_PartyStats`, `InventoryButton`: the call goes through and nothing opens (two runs). The shop's "View wagon" shows the same bag: `WBP_Shop_Menu`, `CheckoutButton`, event 3, function name `CheckoutButtonNew` (`press=` in `work/campaign-sim.lua`).
- **OUT** Our items as the cause of a crash in the shop on 2026-12-22 (exit code 3, no report). The probe had called a button's function without the button: `WBP_Shop_Menu` has `QueueButton`, but its function is still named after `QueueButtonNew`. With the right button there is no crash, with own items or with the game's.

## Maps and artwork

- **GAME** Loose packages under `/Game/Studio/Map/` load from the mod pak through a soft path. No asset registry entry is needed.
- **GAME** Offsets of inline texture data in a cooked `Texture2D` are absolute file positions. Move them when the header changes length, or the game crashes.
- **GAME** `FWidgetTransform` is in `/Script/UMG`, not SlateCore. Importing it from SlateCore crashes the game.
- **GAME** A journey card with a picture needs `AnimationClass` set to None, or the animated scene is drawn over it.

- **FILES** The game has no `_01` portrait for Adventurers, only `_02`, and its own cards use that one. The Studio asked for `_01` and refused to stage any campaign with an Adventurer. Fixed on 2026-12-22 (`partyIcons`). Every other class except the one below has `_01`.
- **OPEN** A campaign with a Mountain Man cannot be staged: "No stock portrait for a male MountainMan". The class is `MountainMan` in the game's tables, but its portraits are called `Mountaineer`. **FILES**, not fixed. Try next: map the name in `partyIcons` (`native-campaign-assets.mjs`) and check the card in the lab.

## The lab and its probe

- **GAME** Lua struct ids (`GetLocation()`, `LegLocationID`) resolve to the wrong row. Read names from widget text or from the save.
- **GAME** With `-nullrhi` the event text is placeholder text and `GetEventMenuOptions` answers 0. Use `-Offscreen` to judge how a page looks.
- **GAME** Offscreen frames carry transparency: the world part has alpha 0. In an ordinary viewer that looks white or see-through. Drop the alpha channel before judging a frame.
- **GAME** A `RegisterHook` callback can fire in the middle of another call and break the probe's `log()` ("bad self", "attempt to index a function value"). Poll from the tick for anything that is called often.
- **GAME** A lab run that ends with exit 1 has not passed, even when `choices-verify` agrees with the saves so far. Look for the reason in the log: too little time, an event that never starts (open question 3), or a Lua error of the probe ("error …main.lua:…"). A Lua error looks like a stall from outside.
- **OPEN** `campaign-server-test` and `combined-server-test` sometimes stop with ECONNRESET when several tests run at once, and pass alone. Seen three times. Probably Node closes idle connections after 5 seconds while a long build holds the server up. Not proven. Run at most two server tests at once.
- **GAME** Several original journeys share a start date, so the probe can launch the wrong one. Use `nthmatch=N` in the expect file and check the roads it offers.
- **GAME** Lab saves carry over between runs of the same campaign id. Build a fresh id for party tests.
- **SIM** `work/morning-browser.cjs` fails without readings from a running family lab session. `work/check.mjs` needs a folder argument. Neither is a fault in the code.


## Offscreen checkpoint replays (Codex, 2026-12-22)

- **GAME** The mile 99 checkpoint displays Inventory Overflowed with a Repack decision. It is a normal pause, invisible to a simulation-only runner. The offscreen replay selected Repack, moved the fiddle to (7,0), closed the inventory and reached 108 miles. A subsequent native save confirmed the fiddle and six relationships. Do not bypass this player decision in a shipped mod.
- **GAME** The Fishing Hole buttons are compacted. A visual slot can differ from its simulation index. SelectOption on the live widget handled Craft some bait, Reconsider and Leave. At Lost Wagon the timed Miss text is not a reliable choice. Stabilize the wagon was selectable.
- **GAME** The original trail replay handled Berry Full, An Unfortunate Soul, the morning hub and Graze with normal events enabled. The former queue stall did not recur in that replay. Campaign stalls on different routes still need independent evidence. Log GetHasInventoryUnplaced and the inventory positions before attributing them to wear.
- **GAME** Windows reported a game audio session despite -nosound. The helper verified mute for the launched process and releases it after exit. See CLAUDE_PROGRESS.md for the runner and options.

## Custom campaign pauses (2026-12-22)

- **GAME** Every Mile Different, Harbor City to Gas Stop. At 52.90 miles a newly damaged cell displaced a trail map to (-7,-2). With no pending event and simulation disabled, the renderer showed Inventory Overflowed. From the same pre-damage save, Repack put the map at (2,2). All three maps were aboard at 55.20. The wagon passed Gas Stop and reached mile 120. A separate replay starting on the damaged save also resumed.
- **GAME** Damage at mile 105 left the cargo aboard. A replay from that save passed Dry Lake and mile 218, reaching 230 with stock encounters. On the next replay Rocky Road at 258 set the unplaced flag while its own Continue was on screen. Waiting exclusively for the inventory popup deadlocks the runner. Continuing the dialog and selecting Ray allowed the event to finish, then Repack restored two stacks. The next native save retained 39 ammo and three maps. Travel continued through Radio Hill.
- **OPEN** Historical pauses without UI or cargo traces cannot all be assigned this cause. Check the actual widget, item positions, pause state and current event before changing terrain or road lengths. Test automation only. Preserve player control in shipped content.
- **GAME** Dust Devil at 317 still showed Ray during the search. The day changed and the result dialog appeared after the old 110-tick cutoff. A single selection and a longer wait allowed travel through A Hare Out of Place and triggered ARRIVING AT NEON CITY at 360. This is the simulation event title, not proof of the victory screen.
