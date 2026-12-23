# Gameplan: make your own story

Written 2026-12-21 from the owner's request. Codex worked on it until 2026-12-22. The owner has stopped using it since, so everything here is Claude's now. Progress and test results stay in [CLAUDE_PROGRESS.md](../CLAUDE_PROGRESS.md) and [FAMILY_PROGRESS.md](../FAMILY_PROGRESS.md).

## The goal

In the owner's words: "I want to make sure that I can make my own stories or recreate stories in the same Oregon Trail kind of style but with its own changes for each story like theme, items, addons, minigames, etc."

Stories to recreate:

1. Blow
2. Fear and Loathing in Las Vegas
3. National Lampoon's Vegas Vacation
4. Beavis and Butt-Head travel America
5. EuroTrip
6. A story in the style of Mad Max
7. A story in the style of Supernatural, the TV show
8. A story in the style of Road 96, the game
9. Jay and Silent Bob (added 2026-12-22; taken to mean *Jay and Silent Bob Strike Back*, 2001)
10. Harold & Kumar (added 2026-12-22; taken to mean *Harold & Kumar Go to White Castle*, 2004)

The next eight movie references have [original script drafts](stories/README.md#additional-scripts) with new characters and plots. They are in develop since 2026-12-22, load into the Studio and pass all its checks. Each has been played once in the test copy, from its first page to an ending (2026-12-23).

11. We're the Millers (2013)
12. Dumb and Dumber (1994)
13. The Hangover (2009)
14. Pineapple Express (2008)
15. Rat Race (2001)
16. Cheech & Chong's Up in Smoke (1978)
17. Road Trip (2000)
18. Paul (2011)

So the Studio has to make whole new journeys, not only change the Oregon Trail. Each story has its own places, people, vehicle, items, look, music, minigames and rules.

**The goal is met when** someone can start a new story in the Studio, fill in all of those parts without editing files, build it, and pick it from the game's journey menu next to the original Oregon Trail, which still plays exactly as before.

## Rules for every feature

- **A story keeps its changes to itself.** New items, vehicles, animals and places are added as new entries. Existing ones are not replaced, so two stories and the original game can be installed together.
- **Nothing counts as working until it has run in the real game** in the isolated lab. Compiled or simulated is reported as exactly that.
- **Placeholder art first.** Systems come first and the owner supplies pictures later. The Studio lists each picture a story still needs, with its size.

## Where things stand

"Working" was seen in the real game in the lab. "Room for it" means the game's files have a place for it, but nobody has built or tested it yet.

| Part of a story | Now | What is missing |
|---|---|---|
| Own journey, card, map, towns, roads, legs, shops | Working | |
| Own start date, money, supplies, party | Working. Years 1800–2100, one to four travelers | The game's own random road events end in 2000, so later stories need their own |
| The stage of a scene | Working: people walk in and out, speak in bubbles, take poses, objects, effects, eleven cameras, fades and sounds, made in a picture | Own people and objects. Stage lines in story scripts |
| Story scenes with choices | Working: money, items, stats, hours, wagon damage, people leaving and coming back, luck, skill checks, requirements and remembered facts | Scenes in a random order. Illness as an effect |
| Scenery | Working: each town and road takes one of the game's own looks (61 for towns, 37 for roads). Towns have their own pages for arriving and leaving. Scenes can bring weather | The owner's own backdrop for a town. A picture filter cannot be limited to one story by story files |
| Vehicle | The game's own wagons | Room for a car or bus: the game's horse, sail wagon and railroad wagons are ordinary vehicle entries, and the sail wagon needs no oxen |
| Items | The game's 51 items, and a story's own: name, text, picture, price, stack, room in the bag, which shops sell it, what using it does | An item the player opens and reads, such as a notebook |
| People | The game's characters | Room for it: a character is one entry with portraits and walking pictures. The walking pictures are the most work |
| Minigames | Slot machine, blackjack and big wheel, for money or for what the story gives. The game's hunting, started from a choice. A car chase of our own, made in Unreal | Room for more: scenes in the original game also start fishing and rafting, and more games can be made in Unreal 4.27 |
| Music | The game's own | A scene can switch between the game's tracks. Adding a new song is not proven |
| Overall look | The game's own | Room for it: the game has six picture filters, such as black and white, retro green and old paper |
| Add-ons | Family relationships, for the whole game | Switching them on per story |

## What to build, in order

Fear and Loathing is the suggested test story. It is short, it is mostly one car and one desert road the game already has scenery for, what is in the trunk matters, and two of the other stories can reuse its Las Vegas. It grows with each step below, so every step is proven in a real story.

### Step 1. Choices that matter (built 2026-12-21; results in CLAUDE_PROGRESS.md, session 9)
- Find out why the third campaign scene is not drawn. Every story depends on scenes. (Solved: the lab probe left towns too fast. All three scenes draw.)
- Let a choice change money, items, health and any other stat, pass time, damage the vehicle, or make someone leave or come back.
- Add luck ("30% chance"), skill checks ("needs Wit"), requirements ("only with $50"), and remembered facts ("you kept the suitcase") that later scenes can test.
- Allow modern years. The game's own roads and shops end in the year 2000, so EuroTrip needs a later end date on its entries.
- Allow parties of one to four. (Two is proven in the game. One and three are only simulated.)

**Done when** a lab run takes both sides of a choice and money, an item, a stat and a remembered fact all change and survive a save.

**Status:** met. Left over: on the original trail a lab run can hang after a day change, with our story or without it ([FINDINGS.md](FINDINGS.md), open question 3).

### Step 2. Places
- Choose the scenery for each town and road from the game's own, with a preview.
- Choose weather, time of day and a picture filter per scene or per story, if the filter can be limited to one story.
- Later: replace the backdrop of a town with the owner's picture.

**Done when** one story shows two different towns and two different roads in rendered frames.

**Status:** met on 2026-12-22 (CLAUDE_PROGRESS.md, session 13). A story cannot have its own picture filter or set the clock: story files alone cannot do either ([FINDINGS.md](FINDINGS.md), Scenery). Every look has a preview picture since the same day. Left over: a real dust storm or heat on a scene's page, and the owner's own backdrop for a town (marked "later" above).

### Step 3. Items
- An item editor: name, description, picture, price, size in the bag, stack size, and what it does when used.
- Sell items in the story's shops, give or take them in scenes, and keep them out of other journeys' shops and trades.

**Done when** a made-up item is bought, used and saved in the lab, and the original trail's shops are unchanged.

**Status:** met on 2026-12-22 (CLAUDE_PROGRESS.md, session 15). The editor is the page "Items of this story" of a campaign, and [new items] in a story script become real ones. Not seen in the game yet: a trade, and the question shown when a player uses an item by hand.

**Since then:** Fear and Loathing, the test story, has been played in the lab from its first scene to an ending (2026-12-22, CLAUDE_PROGRESS.md, session 16). Found on the way: a story did not notice when a companion died, and no story gave medicine. Both are built, and the first is checked in the lab (session 18).

### Step 4. Minigames
Three kinds, easiest first:
1. **Table games made from scenes:** slot machine, blackjack, roulette, dice, trivia, haggling, talking your way past a guard. These use the game's own pages, buttons and random numbers. Three of the ten stories need a casino.
2. **The game's hunting, fishing and rafting with a new coat:** started from a scene, with the story's own targets and rewards.
3. **Brand-new action games,** such as a car chase. These are made in Unreal Editor **4.27** (not 4.26, 5 or Unreal Editor for Fortnite). The way into the game is found and proven since 2026-12-23: a story's event starts a Blueprint from our own pack and waits until the Blueprint hands the story back ([FINDINGS.md](FINDINGS.md), "Events that start a Blueprint").

**Done when** a slot machine takes and pays money correctly over many spins, and a hunting game starts from a story scene and returns to the story with its result.

**Status (2026-12-22): done.** A minigame is a new way for a choice to turn out, next to luck and skill checks, in the editor, the play-through, the scripts and the game (CLAUDE_PROGRESS.md, session 19). Built and played in the lab: the slot machine (over 90 paid pulls), blackjack, the big wheel, and the game's own hunting started from a scene, with a chosen animal and place.

**How the first action game was made:** (1) install Unreal Engine 4.27.2 (done 2026-12-23, `G:/offload games/UE_4.27`; correction: the "45 GB or more" that stood here was wrong, most of 4.26's size is phone, Linux and other parts we do not need, see [FINDINGS.md](FINDINGS.md), "Installing Unreal Engine 4.27"); (2) a small project with empty stand-ins for the game's own classes (done: [unreal/README.md](../unreal/README.md). It makes Blueprints from a text file, so a game can be written like a story script); (3) first proof: one screen, one button, back to the story (**done 2026-12-23, seen in the test copy of the game**); (4) won or lost comes back to the story (**done 2026-12-23**); (5) a real one: a short car chase for Fear and Loathing (**done 2026-12-23**: "Car chase" is in the Studio's list of minigames, easy, normal or hard, and in story scripts as `car chase`; scene 3.3 of Fear and Loathing uses it).

**Next for action games:** other looks for the chase (the wasteland for The Last Full Tank, a city at night), sound, more games built the same way, and later a "Your own game" kind for pages somebody made in Unreal themselves. How to make one: [unreal/README.md](../unreal/README.md).

**Still open in this step:** keno, the bored dealer's odd games and finding your way through the dam (Vegas Vacation), fishing and rafting from a scene, and hunting targets with the story's own pictures, or by night.

### The stage editor (built 2026-12-23, asked for by the owner)
A scene can be staged before its page, in a picture, the way Ren'Py's image and action editors do it: drag people into place, let them walk in, speak in bubbles, take poses, add objects and effects, move the camera, and play it on a timeline. It uses the game's own stage directions, so it needs no Unreal. How it works, what was seen in the game and what is missing: CLAUDE_PROGRESS.md, session 22.

**Next for it:** stage lines in the story scripts (`docs/stories`), so that written stories can be staged too; objects with the owner's own pictures (a car first, see step 5); the owner's own people.

### Step 5. People and vehicles
- Portraits first, then walking pictures, then a vehicle with its own art, storage and no oxen.
- The Studio takes a sheet of frames and shows the walk before building.

**Done when** a new character and a car cross the screen in rendered frames.

### Step 6. Words, music and add-ons
- **Words:** "wagon", "oxen" and the stat names are shared by the whole game. Offer two builds: *side by side* (keeps the game's words) and *takeover* (changes shared words, icons and menus, one story at a time).
- **Music:** pick from the game's tracks per scene. Test whether a new song can be added.
- **Add-ons:** optional parts switched on per story, such as family relationships, a "heat" or "luck" meter, extra random events or a survival mode.

### Step 7. Story kits
- Start from a blank story, a template or a copy of another story.
- One theme page per story, a checklist of missing pictures and text, and export and import as a single file.
- Then finish the first ten stories, using what Fear and Loathing already proved.

## The ten stories

**Full scripts (chapters, scenes, dialogue, choices and their results, branches, missions, endings) of all ten are in [stories/](stories/README.md).** The table below is the short version: first drafts, written from memory of the originals, for the owner to change. Where the two differ, the script is newer. "Own changes" are what make each one play differently.

| Story | Route | Vehicle and supplies | Minigames | Own changes |
|---|---|---|---|---|
| **Fear and Loathing** | Los Angeles → desert → Las Vegas → a failed escape → Las Vegas again → Los Angeles | Red convertible. The trunk, cash, hotel bills | Desert race, circus casino, talking past hotel staff | A sanity meter. Scenes change when it is low |
| **Vegas Vacation** | Chicago → Las Vegas → Hoover Dam → Cousin Eddie's → casinos → home | Family car. Vacation money | Slots, blackjack, keno, finding your way through the dam | Family of four who split up. Uses the relationships add-on |
| **Beavis and Butt-Head** | Highland → Las Vegas → Hoover Dam → desert and national parks → Washington | Bus, on foot, car trunk. Nachos and no money | Slots, desert survival, avoiding the agents | They misread most choices. Low Wit opens options |
| **EuroTrip** | Ohio → London → Paris → Amsterdam → Bratislava → Berlin → Rome | Trains, bus, hitchhiking. Passports and very little money | Street performer duel, haggling, catching the train | A new currency or price level in each city |
| **Blow** | Massachusetts → California → Mexico → prison → Colombia → Miami | Car, then small planes. Cash that must be hidden | Flying low, counting cash, spotting an informant | A "heat" meter. The story jumps over years, and trust in partners decides the ending |
| **Mad Max style** | Ruined outpost → salt flats → canyon → refinery → dust storm → a green refuge | One armored car. Fuel, water, ammunition and salvaged parts | Scavenging wrecks, raider chases, a fuel heist | Fuel replaces food, and running dry strands you. Every stranger can be helped, robbed or recruited |
| **Supernatural style** | Kansas → a new small town and a new case each leg → a final showdown | Black classic car. The trunk holds salt, silver, holy water and fake badges | Monster hunts, research clues, hustling pool | Each town is an episode. The clues you remember decide which weapon works. The brothers' bond uses the relationships add-on |
| **Road 96 style** | Home → highway stops in a changing order → the border | On foot, hitchhiking, bus or a borrowed car. Very little money and energy | Hiding from police, arcade games, the border crossing | Several short runs, each with a different runaway teen. What you did in earlier runs changes later ones |
| **Jay and Silent Bob** | New Jersey → a bus station → hitchhiking west → a lab in Colorado → the desert → Hollywood | On foot, by thumb, a stolen van. No money and a very noticeable ape | Talking a driver into a lift, breaking into the lab, running from a wildlife marshal across a film studio | Jay talks and it costs you. Silent Bob gets one speech in the whole story, and when you spend it decides the ending |
| **Harold & Kumar** | Hoboken → a burger place that closed → Princeton → a hospital → the back roads → Cherry Hill | Harold's car, until it is gone. Cash, and work due in the morning | Hang gliding, a duel of nerves with the campus guard, getting out of a cell | One night, not a season. Hunger replaces food, and the hours until morning are the enemy |

The three "style" stories add two needs to the plan:
- **Scenes in a random order** (Road 96, and monster cases in Supernatural): pick the next scene by chance from a group. Follows step 1.
- **Memory between runs** (Road 96): remembered facts belong to one run today. Whether anything can carry over to the next run has to be tested.

Harold & Kumar adds one more:
- **A story that takes one night.** The game plays one scene per morning, so a story of 25 scenes takes at least 25 days on its calendar. [The script](stories/harold-and-kumar.md#one-night-many-mornings) solves it with text: every scene says what time it is, and stands for about an hour of the night or less. Several scenes can follow each other on one morning since 2026-12-22 (CLAUDE_PROGRESS.md, session 21), and the story has been played once in the test copy. Still open: a night sky.

"Meters" such as sanity or heat are remembered numbers shown in scene text at first. A bar on the travel screen is a later test.

Write new dialogue instead of copying the scripts, and use the owner's own pictures. Before giving a movie story to anyone else, change the names, music and likenesses or get permission.

## Who does what

Claude does everything, on `claude/native-trails`: scenes and choices, places, items, minigames, vehicles, story kits, and what was Codex's part until 2026-12-22: relationships as a per-story add-on, meters, the dashboard and their tests. Several sessions of Claude can be at work at once.

**The owner's order (2026-12-22):** first all 18 stories at 200 scenes each, one after the other. Then Next of Kin for Hire in the game, but ask the owner before starting that. Both are done (2026-12-23). The owner said "not now" to a second run of it. Next in the plan: step 5.

Agree first on changes to `server.mjs`, `public/index.html`, building packs, quest registration and shared event files, as [COLLABORATION.md](COLLABORATION.md) says.

## Notes for whoever builds it

What has been tested, ruled out or left open is in [FINDINGS.md](FINDINGS.md). The notes here are about where things are in the code and the game's files.

- `native-campaign.mjs`: every road copies `Route04` and every town copies `FortKearny`, which is why they all look alike. Per road: `Routes.ArrivalVisualLink` and `DepartureVisualLink` (rows of `DT_RouteTableData`), plus `Region`, `HuntingAnimals`, `FishingEnvironment` and `FishingFishGroup`. Per town: `LocationVisuals.VisualLink` (rows of `DT_LocationTableData`).
- Years: a campaign that starts in 1890 or later gets its copied rows (`Routes`, `Shops`, `ShopItems`, `RouteWaypoints`, NPCs, town events) extended to 9999. Rows that a later period replaces keep their end.
- Party: empty places are `ScenarioCharacters` entries with the status `NotPresent`, as in the game's own journeys for two or three.
- Scene effects: what a choice can do is defined once in `public/scene-rules.mjs` (used by the editor and the compilers) and turned into event steps by `scene-effects.mjs`. To add a kind of effect, add it to both, to `work/choice-model.mjs` and to `work/choices-demo.json`. `SetStatus` (illness) is not used yet.
- People who are "Away" are in `GroupAbandoned` (corrected on 2026-12-22, see FINDINGS.md). Still remember them in a quest variable, as the game's breakdown event does: bringing them back from that group did not work in an earlier test.
- Moods and health move in fractions during a journey, so compare them with "at least", never "exactly".
- Minigame nodes: `HuntingMinigame` (primary animal, spawn rates, meat and pelts returned in locals), `FishingMinigame` (score and meat returned) and `RaftBegin` (raft, collisions and score returned). Hunting works from our scenes (`hunt` in `scene-effects.mjs`), the other two are not tried.
- Items: `Items` + `ItemUses` + a `DT_ItemVisuals` row (icon, outline, glow, pick-up and drop sound). The bag shape comes from `ItemShapes`. Trades are limited by `TradeExcludedItemElements`.
- Characters and vehicles: `DT_CharacterVisuals`, `DT_WagonVisuals` and `Wagons` (`WindWagon` has `Oxen: 0`). Hunting targets: `HuntingAnimals` + `DT_HuntingActorVisuals`.
- `map-asset.mjs` read all of the tables above except that the animation fields come back as raw bytes, so step 5 needs a parser for them first.
- Adding table rows with new pictures is already proven for map pins and journey cards (`map-marker.mjs`, `native-campaign-assets.mjs`). A new event file is proven by each campaign's own scenario event.
- Music is switched with `AudioActionMusic`. The songs are `.vaff` files in sound banks under `Content/VSS`; the format has not been looked at.
