# Story scripts

There is one draft for each of the 18 stories in the [game plan](../GAMEPLAN.md#the-ten-stories). A script holds the whole story: what it is really about, how each person talks, every scene with its dialogue, every choice with what happens next, the branches, the missions and all the endings. They are drafts for the owner to change.

Played in the game (isolated lab): all 18, each one way through its 200 scenes, from the first page to an ending. The other ways and endings have only been played by the script tests. Of the scenes for a death only Gonzo's has run. The others have only been read into the Studio and checked there. [CLAUDE_PROGRESS.md](../../CLAUDE_PROGRESS.md) has the list of the runs.

## The ten, in suggested build order

| # | Story | Chapters | Scenes | Choices | Why here |
|---|---|---|---|---|---|
| 1 | [Fear and Loathing](fear-and-loathing.md) | 5 | 200 | 588 | The test story. Two people, one car, one desert |
| 2 | [Vegas Vacation](vegas-vacation.md) | 5 | 200 | 575 | Reuses Las Vegas and the desert, adds the casino games |
| 3 | [Beavis and Butt-Head](beavis-and-butt-head.md) | 5 | 200 | 577 | Reuses Las Vegas, the dam and the slot machine |
| 4 | [Salt and Silver](salt-and-silver.md) (Supernatural style) | 6 | 200 | 576 | Separate cases, so it can grow one town at a time. First use of hunting |
| 5 | [The Last Full Tank](the-last-full-tank.md) (Mad Max style) | 5 | 200 | 583 | Needs fuel as an item, and chases |
| 6 | [EuroTrip](eurotrip.md) | 6 | 200 | 577 | Simple rules, but the most new pictures: seven cities |
| 7 | [The Long Way North](the-long-way-north.md) (Road 96 style) | 5 | 200 | 597 | Best once scenes can come in a random order |
| 8 | [Blow](blow.md) | 6 | 200 | 579 | The longest road, and based on real people. It needs the most care |
| 9 | [Jay and Silent Bob](jay-and-silent-bob.md) | 5 | 200 | 585 | Added later. Simple rules, one desert and one ape, so it could move up |
| 10 | [Harold & Kumar](harold-and-kumar.md) | 5 | 200 | 582 | Added later. Takes one night, so it is best once scenes can follow each other within a day |

Scenes include the endings, five in every story, and the scenes for when a traveler dies. Together that is 2,000 scenes, 5,819 choices and about 402,000 words of game text. One play of a story with 200 scenes shows 80 to 95 of them on 26 to 30 mornings, and one with about 40 scenes shows 24 to 32. So nobody sees all of it the first time.

The three "style" stories are original, with their own names and worlds.

## Additional scripts

These eight original road stories use the selected films as references. Each has five endings and a scene for every traveler who can die (rule 13 below), and every party starts with tools, medicine and spare clothes (rules 11 and 12). The counts above cover only the first ten. None of the eight has been played in the game yet.

| # | Story | Chapters | Scenes | Choices | Movie reference |
|---|---|---|---|---|---|
| 11 | [Next of Kin for Hire](next-of-kin.md) | 5 | 200 | 560 | We're the Millers |
| 12 | [This Side Uphill](uphill-delivery.md) | 5 | 200 | 568 | Dumb and Dumber |
| 13 | [Lost Property at Noon](lost-property.md) | 5 | 200 | 568 | The Hangover |
| 14 | [Dead Air Buddies](dead-air.md) | 5 | 200 | 569 | Pineapple Express |
| 15 | [Photo Finish](photo-finish.md) | 5 | 200 | 570 | Rat Race |
| 16 | [High Fidelity Mufflers](high-fidelity.md) | 5 | 200 | 568 | Cheech & Chong's Up in Smoke |
| 17 | [Rush Copy](rush-copy.md) | 5 | 200 | 562 | Road Trip |
| 18 | [Please Hold for Earth](please-hold.md) | 5 | 200 | 565 | Paul |

## How to read a script

Each file starts with the plan (setup, what the story is about, voices, what it remembers, big branches, missions, route) and a **story map**, a drawing of every scene and every way between them. Then come the chapters.

A scene looks like this:

> **2.1 Check-in** · Las Vegas Strip
> The line at the desk is long. "Name?" says the clerk. It is the hardest question anyone has asked you in days.
> - **Say your own name. Slowly.** Composure check: Morale +1; otherwise *Haze* +1
>   - Works: "Duke," you say, and it sounds right.
>   - Fails: You hear yourself say "Yes". She waits.
> - **Tip the bellhop to be you.** −$20 → 2.2a
>   - He does a fine job. He even limps a little.

It has a number, a title, the town where it waits, the text, and up to four choices. After each choice comes what it does, and under it the page the player reads next. These are the same parts the Studio's Story map asks for.

| You see | It means |
|---|---|
| `road` instead of a town | Plays the next morning, wherever the party is |
| `right away` instead of a town | Comes straight after the choice that leads to it, on the same morning |
| *Haze* +1, *Haze* = 0 | Something the story remembers. All of them start at 0 and can go below it |
| Luck 40%, Wit check, If … | The choice can turn out two ways. The second way follows "otherwise" |
| Works / Fails | The result page for luck and checks |
| If so / If not | The result page for "If …" |
| (needs …) | Greyed out unless the player has it |
| → 2.2a | Jumps to that scene. Without an arrow, the next scene without a letter plays |
| 2.2a | A side scene. Only an arrow leads to it |
| [Fuel can] | An item of the story’s own. The table at the end of the script gives its price, what it does and which item of the game it looks like |
| `slots` Luck 35%: … | A minigame, played on the game’s own pages. Here the player gets three free pulls and 35 of 100 players win. What they win or lose is what the line says. `wheel` works the same way, with one spin |
| `slots $5` Ahead: … | The same machine for money: $5 a pull, and the player stops when they like. `blackjack $5` and `wheel $5` too. The game takes and pays the money itself. "Ahead" is for leaving with more than they put in, "otherwise" is for everybody else |
| `hunt Deer` Hit: … | The game’s own hunting. The best shot of the party goes, and it needs ammunition. "Hit" is for bringing something down, "otherwise" is for coming back with nothing. More can be said: `hunt Coyote, snow, no meat`. The place is desert, forest, prairie or snow. The game shows every hunt by day |
| `car chase` Away: … | A game of the Studio’s own, made in Unreal: the player steers a car through traffic for half a minute, with the police behind. "Away" is for reaching the end, "otherwise" is for being caught. It can say how hard it is: `car chase, easy` or `car chase, hard` |
| `keno` | A minigame that does not exist yet. The choice works as written, with luck, a check or a plain result |
| Morale +1 | For everyone, unless it says leader or someone (a random traveler) |
| Setup: If someone dies | The scene that comes the next morning when that traveler has died, such as "Gonzo → 5.9a". It has to say `road`. No choice leads to it |
| (needs Gonzo alive), If Gonzo dead | Asks how a traveler is: alive, dead, or here (alive and not away) |
| Ellen leaves | That person is out of the party until "Ellen returns". Anyone in the party except the leader. "Someone leaves" is a random traveler |

A choice that leads straight to an ending has no result page. The ending is the result.

## Rules the scripts follow

These come from how the Studio and the game work today. Keep to them when you change a script.

1. **One new scene per morning, and what follows from it right away.** A scene in a town or on the `road` waits for a new morning. A scene marked `right away` follows on the same one, so a conversation can go on over several pages. Keep it to three or four pages a morning: the player wants to travel. Every road is long enough that even the fastest pace (37 miles a day) cannot outrun the story. Allow 40 miles for every morning still to come. Scenes that come right away need no miles. Miles are game miles, not real ones.
2. **The final town ends the journey the moment the party arrives.** So every ending plays on the last road, never in the last town.
3. **There is one final text per story,** so it has to fit every ending. What makes endings different is in the ending scene.
4. **A scene without choices ends the story.** A card in the middle needs at least one choice, such as "Go on".
5. **Every scene needs one choice that is open to everyone,** or a player with no money is stuck.
6. **No scenes in a town the player can drive past.** The scene would still play later, in the wrong place.
7. **A place visited twice is two towns,** such as "Harbor Town" and "Harbor Town Again".
8. **Setbacks, not game overs.** A bad choice costs something and the story goes on.
9. **Short pages.** A page (town, title and text) is at most 480 letters, a result page 480, and a button 64. The game's own longest pages are that long.
10. **The text cannot know what the player did earlier,** unless the choice tests for it with "If" or "needs". So a scene everybody reaches must not mention something that only some players saw. A scene that comes right away, and that only one choice leads to, can: it knows that choice.
11. **Feed them.** Everybody eats 4 pounds a day, and a day is 18 miles, so two people need about 600 pounds on the way. Either the party can pay for that (flour is $16 for 100 pounds, and a scene that takes the money away takes the food too), or the scenes hand it out, like *+150 Foodstuffs*. Then put it in a place that every player comes through, and in every choice there. The import works out the worst way through and says "Not enough food for the road" if somebody would go hungry. It does not look at room. The wagon has 36 places, and 100 pounds of Foodstuffs take 4 of them, as many as 200 of Meat. Some 15 to 25 places break in 70 days, so give every party 12 to 24 Toolbox at the start: more for a long journey, fewer where the wagon starts nearly full. Hardtack takes the least room, because it fits into any single place. One piece mends one place.
12. **Keep them clean, and give them medicine.** A dirty traveler gets dysentery, and that is what people die of. In both stories played in the lab so far, somebody did. Hygiene starts at 6 and is used up after some 50 days. One of Clothes gives 3 back, so give every party 2 or 3 for each person at the start. Ten share one stack. Medicine (3 pieces to a stack) gives a weak traveler health back. Each stack takes 2 places, so do not add more than the food can spare. But all of this takes room from the food: `node work/wagon-room.mjs` shows how many sacks of flour the first shop can add to each script.
13. **Somebody can die on any day.** Give every traveler a scene for it, in the Setup row "If someone dies". The rest of the story talks to them as if they were there, so the easiest way is to let that scene end the story. It plays the same morning the game says who has died, wherever the party is. So it must not say where they are, what it was, or anything that only some players saw.
14. **Two hundred scenes are for more than one trip.** The road has room for 30 to 35 mornings, so nobody sees them all. Give each choice pages of its own, and let small things from the first chapters come back in the last ones. The Studio takes 300 scenes at most. A choice that leads to a scene right away may go without a result page, so that people can simply talk. To add scenes, write them in a file and let `node work/story-weave.mjs docs/stories/<story>.md <file>` sort them in. It draws the story map again and corrects the index. More scenes give more of everything that is remembered, so let `node work/story-stats.mjs docs/stories/<story>.md --like=<the copy before> --write` set the numbers that endings and choices ask for.

## What the stories need from the Studio

| Need | Stories | Game plan |
|---|---|---|
| Table games: several rounds on one page | All ten | Step 4 |
| Scenery for each town and road | All ten. The roads look the way their scripts say. Towns look like Fort Kearny until you pick a look for them in the Studio | **Done** on 2026-12-22 (step 2) |
| A car, bus or plane | All ten. The sail wagon needs no oxen and can stand in, but has not been tried in a campaign | Step 5 |
| Words other than "wagon" | All ten | Step 6 |
| New items | Fear and Loathing, EuroTrip, Salt and Silver, Last Full Tank, Long Way North, Jay and Silent Bob, Harold & Kumar | **Done** on 2026-12-22 (step 3). A script's [new items] become real ones |
| Choosing who leaves and who comes back | Vegas Vacation, Blow, Last Full Tank | **Done** on 2026-12-22. A choice names the traveler, in a script and in the Studio |
| Hunting started from a scene | Salt and Silver, later Last Full Tank | Step 4 |
| Scenes in a random order | Long Way North | After step 1 |
| **A new traveler name halfway** | Long Way North | **Not in the plan yet.** The text can carry the names |
| **A story that takes one night** | Harold & Kumar | In the plan as an open question. The game plays one scene per morning, so for now [the text tells the time](harold-and-kumar.md#one-night-many-mornings) |
| **Jumping the calendar by years** | Blow | **Not in the plan yet.** The text can say the year |
| Reading a script into the Studio | All ten | **Done** on 2026-12-22. See [Starting a story in the Studio](#starting-a-story-in-the-studio) |
| A lab run after the year 2000 | EuroTrip, Last Full Tank, Jay and Silent Bob, Harold & Kumar | Only simulated so far |
| A lab run with a party of one or three | Long Way North, Blow | Only simulated so far |

**Made once, used again:** Las Vegas (three stories), the dam and the slot machine (two), a car (six), the desert roads (all but three).

## Starting a story in the Studio

1. Open **Story, Trail & Scene Workshop** and press **＋ Story from a script**.
2. Press **Make a campaign** next to a story. For a script of your own, press **Choose a script file…**.
3. Read the notes at the top. They say what the script could not settle: which portraits to check, which minigames were left out.
4. Press **Go to the Story map**, then **▶ Play**, and play the story there.
5. Press **Save Journey** to keep it.

It is now a normal campaign. Changing it does not change the script, and picking the script again makes a second campaign. So change a script before you import it, or change the campaign after.

**If a script has a mistake,** nothing is imported and you get a list like this: *Scene 3.1 (line 287), choice "Hug them. Tell them seven o'clock": I do not understand "Ellen goes".* Fix the lines in a text editor, save the file and pick it again.

**What the import cannot take from a script:**

| Part | What you get |
|---|---|
| Men and women | Everybody gets a man's portrait. Change it under Party, or write "woman" after the person's traits in the script |
| Minigames other than `slots`, `blackjack`, `wheel`, `hunt` and `car chase` | The choice works as written, with luck, a check or a plain result |
| Uses and shops of new items | A new item is made with the picture of the game item its table names. Set its own picture, its shops and what using it does under **Items** |
| Road scenery | Each road looks the way the script says |
| Town scenery | Scripts do not say it. Towns look like Fort Kearny until you pick a look under **Towns** |
| Weather | Scripts do not say it. Pick it per scene in the Story map |
| Shops | Normal shops at normal prices |

## How these were checked

Stories 11–18 add 248 scenes, 512 choices and 40 endings. Each has a side story that begins in 1.4. See Remembered for the steps to finish it. The importer test compiles each script and checks coverage of the new choices, including both outcomes of the Composure check and the final risk choice. A 3,000-play simulation for each of the 18 drafts passed. This tests Studio rules and compilation. Native gameplay remains untested for the new drafts.

On 2026-12-21 the first eight scripts were each turned into a campaign project by a throwaway tool and passed the Studio's own checks (`campaignLegs`, `compileCampaign`, `compileCampaignStory`). Each story was then played 20,000 times with random choices: nobody got stuck, and every choice came up with both of its results. It was also played 2,000 times for each ending, choosing whatever helps to reach it, and every ending can be reached.

On 2026-12-22 the same eight went through the Studio's own import. They pass every check the Studio makes before staging, and a test (`work/story-import-test.mjs`) repeats this for every script in this folder. One of them, Vegas Vacation, was also imported, played to an ending, saved, staged and built through the Studio's page in a browser.

Jay and Silent Bob and Harold & Kumar were written later that day, straight for the import. Both pass the same checks. In 20,000 random plays of each, nobody got stuck, every choice came up with both of its results, and all five endings were found by chance. Neither has been opened in the Studio's page yet.

On 2026-12-22 food and tools were added to five scripts that ran out of food: Beavis and Butt-Head, EuroTrip, Jay and Silent Bob, The Last Full Tank and The Long Way North. Before that, 59 to 100 of every 100 random plays ran out. The tools are there because food alone was not enough: the wagon wears out, and late in the journey the food had no room. Now somebody goes hungry in fewer than 1 of 100 plays (1,000 of each), and then for four days at most. This was counted day by day outside the game, with a player who mends every place as soon as it breaks. In EuroTrip the player also buys flour in the towns while there is money. In the other four the player buys nothing.

The other five scripts then got tools as well. With a player who buys flour but never tools, 81 to 99 of every 100 plays went hungry in them, because the food had no room. Now it is fewer than 1 in 100 in Blow, Harold & Kumar and Vegas Vacation (800 plays of each). In Salt and Silver it is 18 in 100, but nearly always half a meal on one day, when Wyatt comes back on the road. In Fear and Loathing tools alone left 23 in 100, because there the bills take the money. So its scenes hand out food from chapter 3 on, and now it is fewer than 1 in 100 as well (800 plays).

Each script was also read through once for scenes that mention something the player may not have done. Some will have been missed.

The tests described here are offline.

The hardest endings to find are *A full table* in Salt and Silver, which needs all three monsters spared, *The road south* in The Long Way North, and *Thirty each* in Harold & Kumar, which needs you to say no to almost everybody who offers you food. They are meant to be the reward for a second play.

For the original batch, the film plots were checked against their Wikipedia summaries. The dialogue is new.

## Before sharing

The seven film stories use other people's titles and characters. Each script ends with replacement names for sharing, and Blow already uses invented ones because the film is about real people. New music and the owner's own pictures are needed too.
