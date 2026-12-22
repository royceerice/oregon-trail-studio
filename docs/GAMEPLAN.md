# Gameplan: make your own story

Written 2026-12-21 from the owner's request. This is the shared plan for both Claude and Codex. Progress and test results stay in [CLAUDE_PROGRESS.md](../CLAUDE_PROGRESS.md) and [FAMILY_PROGRESS.md](../FAMILY_PROGRESS.md).

## The goal

In the owner's words: "I want to make sure that I can make my own stories or recreate stories in the same Oregon Trail kind of style but with its own changes for each story like theme, items, addons, minigames, etc."

Stories to recreate:

1. Blow
2. Fear and Loathing in Las Vegas
3. National Lampoon's Vegas Vacation
4. Beavis and Butt-Head travel America
5. EuroTrip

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
| Own start date, money, supplies, party | Working, with limits | The Studio only allows the years 1800–1899 and exactly four travelers |
| Story scenes with choices | Working, with limits | A choice can only change morale and lead to another scene. The third demo scene does not draw in the lab |
| Scenery | Every town looks like Fort Kearny, every road is prairie | Room for it: the game has 63 town scenes and 39 road sceneries to choose from |
| Vehicle | The game's own wagons | Room for a car or bus: the game's horse, sail wagon and railroad wagons are ordinary vehicle entries, and the sail wagon needs no oxen |
| Items | The game's 51 items | Room for it: an item is one entry, one picture, a price, a bag shape and an optional "use" effect |
| People | The game's characters | Room for it: a character is one entry with portraits and walking pictures. The walking pictures are the most work |
| Minigames | None in stories | Room for it: scenes in the original game start hunting, fishing and rafting, and can roll random numbers |
| Music | The game's own | A scene can switch between the game's tracks. Adding a new song is not proven |
| Overall look | The game's own | Room for it: the game has six picture filters, such as black and white, retro green and old paper |
| Add-ons | Family relationships, for the whole game | Switching them on per story |

## What to build, in order

Fear and Loathing is the suggested test story. It is short, it is mostly one car and one desert road the game already has scenery for, what is in the trunk matters, and two of the other stories can reuse its Las Vegas. It grows with each step below, so every step is proven in a real story.

### Step 1. Choices that matter
- Merge pull request 1 into develop (it was opened against `main`, so change its base first).
- Find out why the third campaign scene is not drawn. Every story depends on scenes.
- Let a choice change money, items, health and any other stat, pass time, damage the vehicle, or make someone leave or come back.
- Add luck ("30% chance"), skill checks ("needs Wit"), requirements ("only with $50"), and remembered facts ("you kept the suitcase") that later scenes can test.
- Allow modern years. The game's own roads and shops end in the year 2000, so EuroTrip needs a later end date on its entries.
- Allow parties of one to four. The game has an "absent" traveler status that may do this. Unproven.

**Done when** a lab run takes both sides of a choice and money, an item, a stat and a remembered fact all change and survive a save.

### Step 2. Places
- Choose the scenery for each town and road from the game's own, with a preview.
- Choose weather, time of day and a picture filter per scene or per story, if the filter can be limited to one story.
- Later: replace the backdrop of a town with the owner's picture.

**Done when** one story shows two different towns and two different roads in rendered frames.

### Step 3. Items
- An item editor: name, description, picture, price, size in the bag, stack size, and what it does when used.
- Sell items in the story's shops, give or take them in scenes, and keep them out of other journeys' shops and trades.

**Done when** a made-up item is bought, used and saved in the lab, and the original trail's shops are unchanged.

### Step 4. Minigames
Three kinds, easiest first:
1. **Table games made from scenes:** slot machine, blackjack, roulette, dice, trivia, haggling, talking your way past a guard. These use the game's own pages, buttons and random numbers. Three of the five stories need a casino.
2. **The game's hunting, fishing and rafting with a new coat:** started from a scene, with the story's own targets and rewards.
3. **Brand-new action games,** such as a car chase. These need real game code made in Unreal Editor 4.27, so they are a separate experiment and nothing else waits for them.

**Done when** a slot machine takes and pays money correctly over many spins, and a hunting game starts from a story scene and returns to the story with its result.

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
- Then finish the five stories, using what Fear and Loathing already proved.

## The five stories

First drafts, written from memory of the films, for the owner to change. "Own changes" are what make each one play differently.

| Story | Route | Vehicle and supplies | Minigames | Own changes |
|---|---|---|---|---|
| **Fear and Loathing** | Los Angeles → desert → Las Vegas → a failed escape → Las Vegas again → Los Angeles | Red convertible. The trunk, cash, hotel bills | Desert race, circus casino, talking past hotel staff | A sanity meter. Scenes change when it is low |
| **Vegas Vacation** | Chicago → Las Vegas → Hoover Dam → Cousin Eddie's → casinos → home | Family car. Vacation money | Slots, blackjack, keno, finding your way through the dam | Family of four who split up. Uses the relationships add-on |
| **Beavis and Butt-Head** | Highland → Las Vegas → Hoover Dam → desert and national parks → Washington | Bus, on foot, car trunk. Nachos and no money | Slots, desert survival, avoiding the agents | They misread most choices. Low Wit opens options |
| **EuroTrip** | Ohio → London → Paris → Amsterdam → Bratislava → Berlin → Rome | Trains, bus, hitchhiking. Passports and very little money | Street performer duel, haggling, catching the train | A new currency or price level in each city |
| **Blow** | Massachusetts → California → Mexico → prison → Colombia → Miami | Car, then small planes. Cash that must be hidden | Flying low, counting cash, spotting an informant | A "heat" meter. The story jumps over years, and trust in partners decides the ending |

"Meters" such as sanity or heat are remembered numbers shown in scene text at first. A bar on the travel screen is a later test.

Write new dialogue instead of copying the scripts, and use the owner's own pictures. Before giving a movie story to anyone else, change the names, music and likenesses or get permission.

## Who does what

| Claude (`claude/native-trails`) | Codex (`codex/relationships`) |
|---|---|
| Scenes and choices, places, items, minigames, vehicles, story kits | Relationships as a per-story add-on, meters, the dashboard, tests for both |

Agree first on changes to `server.mjs`, `public/index.html`, building packs, quest registration and shared event files, as [COLLABORATION.md](COLLABORATION.md) says.

## Notes for whoever builds it

- `native-campaign.mjs`: every road copies `Route04` and every town copies `FortKearny`, which is why they all look alike. Per road: `Routes.ArrivalVisualLink` and `DepartureVisualLink` (rows of `DT_RouteTableData`), plus `Region`, `HuntingAnimals`, `FishingEnvironment` and `FishingFishGroup`. Per town: `LocationVisuals.VisualLink` (rows of `DT_LocationTableData`).
- Years: the compiler asserts 1800–1899. Copied `Routes`, `Shops`, `ShopItems` and `RouteWaypoints` rows carry `EndYear` 1900 or 2000, and stock NPC rows end at 1900.
- Party: `ScenarioCharacters` has `Character1Status` to `Character4Status`, and `ScenarioCharacterStatuses` includes `Absent`.
- Scene effects: the event nodes already in the stock game are `SetStat`, `SetInventory`, `AddTime`, `DamageWagon`, `SetStatus`, `PartyAbandon`, `PartyRejoin`, `SkillCheck` and `SetQuestVariable`. Conditions include `CountItem`, `GetCharacterStat`, `HasCharacterTrait` and `RandomInt`. `campaign-story.mjs` only writes `SetStat` for morale today.
- Minigame nodes: `HuntingMinigame` (primary animal, spawn rates, meat and pelts returned in locals), `FishingMinigame` (score and meat returned) and `RaftBegin` (raft, collisions and score returned). Nobody has started one from our scenes yet.
- Items: `Items` + `ItemUses` + a `DT_ItemVisuals` row (icon, outline, glow, pick-up and drop sound). The bag shape comes from `ItemShapes`. Trades are limited by `TradeExcludedItemElements`.
- Characters and vehicles: `DT_CharacterVisuals`, `DT_WagonVisuals` and `Wagons` (`WindWagon` has `Oxen: 0`). Hunting targets: `HuntingAnimals` + `DT_HuntingActorVisuals`.
- `map-asset.mjs` read all of the tables above except that the animation fields come back as raw bytes, so step 5 needs a parser for them first.
- Adding table rows with new pictures is already proven for map pins and journey cards (`map-marker.mjs`, `native-campaign-assets.mjs`). A new event file is proven by each campaign's own scenario event.
- Music is switched with `AudioActionMusic`. The songs are `.vaff` files in sound banks under `Content/VSS`; the format has not been looked at.
