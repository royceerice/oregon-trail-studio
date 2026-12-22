# Salt and Silver

*In the style of Supernatural. An original story, with its own family, monsters and rules.*

Two brothers inherit a black car, a trunk full of odd tools and their father's unfinished notebook. Every town on the way to him has something wrong with it. Guess what it is before it guesses what you are.

How to read the scenes: [README.md](README.md#how-to-read-an-outline).

## Setup

| | |
|---|---|
| **When** | October 1998 |
| **Party** | Cole Harlan (leader): Trapper, Heroic, Funny. Wyatt Harlan: Missionary, Brilliant, Paranoid |
| **Vehicle** | Black classic car. Until cars exist: the sail wagon |
| **Start with** | $180, Ammunition, Coffee, Knife, Flour (as salt) |
| **Goal text** | Find Dad. Help whoever is on the way. |
| **Final text** | The road is empty and the tank is full. Somewhere, a phone starts to ring. |
| **What makes it different** | Each town is an episode. The clues you find decide which weapon works, and you only get one try |

## Remembered

| Name | What it does |
|---|---|
| *Clues* | Clues in the current case. Goes back to 0 in each new town |
| *Bond* | Between the brothers. Decides the ending |
| *Pages* | Pages of Dad's notebook. Six exist, five are enough |
| *Saved* | People still alive because of you. They count for something in the mine |
| *Badge trouble* | How many real police are asking about two fake ones |
| *Deal* | 1 if Cole signed something he should not have. The mine knows |

## Missions

| Mission | Kind | Scenes | Done when |
|---|---|---|---|
| Find Dad | Main | whole story | Chapter 6 |
| Case 1: The Weeping Motel | Main | 2.1 to 2.3 | The crying stops |
| Case 2: The Long Moon | Main | 3.1 to 3.3 | The moon goes down |
| Case 3: The Man at the Crossroads | Main | 4.1 to 4.3 | The contract is burned, or signed |
| Case 4: The Good Harvest | Main | 5.1 to 5.3 | The field is empty |
| The notebook | Side | 1.2, 2.2a, 3.2a, 4.2a, 5.2a | *Pages* reaches 5 |
| Stay out of jail | Side | 2.1, 3.1, 5.1 | *Badge trouble* stays below 3 |

Every case has the same shape, so new ones are easy to add: arrive, look for clues, one side lead with a notebook page, then the hunt. The right tool is only clear if you did the work.

## Route

| Chapter | From | To | Miles | Road looks like |
|---|---|---|---|---|
| 1 | Harlan Garage | County Line Diner | 100 | PrairiesFlat |
| 2 | County Line Diner | Weeping Motel | 80 | PrairiesHills |
| 2 | Weeping Motel | Gas and Bait | 100 | FoothillsForest |
| 3 | Gas and Bait | Pine Hollow | 80 | ConiferousForest |
| 3 | Pine Hollow | Logging Camp | 100 | MountainForest |
| 4 | Logging Camp | Four Corners | 80 | PrairiesDry |
| 4 | Four Corners | Pool Hall | 100 | Desert |
| 5 | Pool Hall | Goodwill | 80 | PrairiesPawnee |
| 5 | Goodwill | Empty Field | 100 | PrairiesHills |
| 6 | Empty Field | The Old Mine | 80 | ConiferousForestSnow |
| 6 | The Old Mine | First Light | 180 | MtHood |

## Chapter 1: The Car

**1.1 Dad's garage** · Harlan Garage
He has been gone nine days. The car is here, which is worse. He never leaves the car.
- **Open the trunk.** +10 Ammunition, +1 [Fake badge]
- **Call Wyatt.** *Bond* +1
- **Look for a note.** Wit check: *Pages* +1; otherwise 2 hours

**1.2 Two years of silence** · Harlan Garage
Wyatt comes back with one bag. He says he is here for Dad, not for this.
- **Say you missed him.** *Bond* +1
- **Throw him the notebook.** *Pages* +1
- **Tell him he can drive.** *Bond* +1, someone's Morale +1

**1.3 How it works** · County Line Diner
Over bad coffee, the rules: salt for what is dead, silver for what turns, fire for what is old. And never sign anything.
- **Have him repeat it.** someone's Wit +1
- **Order pie.** −$8, Health +1, Morale +1
- **Hustle a game of pool.** `pool` Wit check: +$60; otherwise −$20 or what you have

## Chapter 2: The Weeping Motel

**2.1 Room nine** · Weeping Motel
Three guests have walked into the lake in their sleep. The owner would like you to be quick, and quiet.
- **Show the badges.** Composure check: *Clues* = 1; otherwise *Clues* = 0, *Badge trouble* +1
- **Check in to room nine.** −$25, *Clues* = 1, Composure −1
- **Ask the cleaner.** *Clues* = 1, 2 hours

**2.2 What the walls remember** · Weeping Motel
Water under the wallpaper. A child's drawing behind the mirror. The crying starts at three.
- **Read the old newspapers.** `research` Wit check: *Clues* +2; otherwise *Clues* +1, 4 hours
- **Sit up and listen.** *Clues* +1, Stamina −1
- **Follow the wet footprints.** *Clues* +1 → 2.2a

**2.2a The drowned room** · road
Behind the boiler there is a door that is not on the plan. Someone has been here before you. It is Dad's handwriting.
- **Take the page.** *Pages* +1
- **Take the doll as well.** *Pages* +1, *Clues* +1, Composure −1

**2.3 Three in the morning** · Weeping Motel
She is standing at the end of your bed, dripping. One of these will work.
- **Salt the door and burn the doll.** (needs *Clues* at least 2) `hunt` −1 Flour, *Saved* +2, *Bond* +1
- **Shoot.** −4 Ammunition, Health −1, *Saved* +1
- **Get everyone out.** *Saved* +1, someone's Health −1, *Bond* +1

## Chapter 3: The Long Moon

**3.1 Pine Hollow** · Pine Hollow
A logging town, and the full moon has lasted four nights. Everyone is polite about it.
- **Talk to the sheriff.** Attitude check: *Clues* = 1; otherwise *Clues* = 0, *Badge trouble* +1
- **Talk to the vet.** *Clues* = 1
- **Look at the claw marks.** *Clues* = 1, 2 hours

**3.2 Four suspects** · Pine Hollow
The baker with the bandage. The priest who will not go out. The girl with new boots. The sheriff's dog, who is missing.
- **Watch who flinches at a silver coin.** −$1, *Clues* +2
- **Ask Wyatt to read up.** `research` Wit check: *Clues* +2; otherwise 4 hours
- **Follow the priest.** → 3.2a

**3.2a The cellar** · road
He has chained himself to the wall every night, for nothing. He thinks it is him. It is not.
- **Tell him.** *Saved* +1, *Clues* +1, *Pages* +1
- **Take the chains.** *Pages* +1, Morale −1

**3.3 The moon goes down** · Logging Camp
It is fast, it is very sad, and it is wearing new boots.
- **Silver, and a steady hand.** (needs *Clues* at least 3) `hunt` Shooting check: *Saved* +2; otherwise *Saved* +1, Health −1
- **Chain her until sunrise.** (needs *Clues* at least 2) *Saved* +2, Stamina −1, *Bond* +1
- **Run her off.** −4 Ammunition or what you have, Health −1

## Chapter 4: The Man at the Crossroads

**4.1 Good luck town** · Four Corners
Everybody here is successful. Everybody here is thirty-nine.
- **Ask what happens at forty.** *Clues* = 1, Composure −1
- **Look at the graveyard.** *Clues* = 1, 2 hours
- **Enjoy it for a day.** Morale +1, *Clues* = 0

**4.2 The offer** · Four Corners
A neat man with a neat pen. He knows where your father is. He only wants something you will not miss for ten years.
- **Read every page.** Wit check: *Clues* +2; otherwise *Clues* +1, 4 hours
- **Sign.** *Deal* = 1, *Pages* +1, *Bond* −2
- **Ask who else signed.** → 4.2a

**4.2a The mayor's safe** · road
Forty contracts. One of them has your last name on it. The first name is Dad's.
- **Burn them all.** *Saved* +2, *Pages* +1
- **Burn one.** *Pages* +1, *Bond* −1
- **Tell Wyatt.** *Bond* +2, *Pages* +1

**4.3 A friendly game** · Pool Hall
He will play you for it. He has never lost, and he says so, because he may not lie.
- **Play straight.** `pool` Luck 25%: *Saved* +2, *Deal* = 0; otherwise Morale −2
- **Use his own rule.** (needs *Clues* at least 3) *Saved* +2, *Deal* = 0, *Bond* +1
- **Leave him to it.** *Bond* −1

## Chapter 5: The Good Harvest

**5.1 Welcome to Goodwill** · Goodwill
Perfect corn in a dead county. A town dance, tonight, in your honor.
- **Dance.** Morale +1, *Clues* = 0
- **Count the scarecrows.** *Clues* = 1
- **Show the badges.** If *Badge trouble* at least 2: −$60 or what you have, 8 hours, *Clues* = 0; otherwise *Badge trouble* +1, *Clues* = 1

**5.2 Couples only** · Goodwill
Every year two strangers pass through. Every year the corn is perfect. The sums are not hard.
- **Search the church.** `research` Wit check: *Clues* +2; otherwise *Clues* +1, *Badge trouble* +1
- **Ask the kid on the fence.** *Clues* +1 → 5.2a
- **Get the car.** vehicle −2, *Clues* +1

**5.2a The kid on the fence** · road
She has the last page. A man in a leather coat told her to keep it for two brothers who argue.
- **Argue, to prove it.** *Pages* +1, Morale +1
- **Take her with you to the bus.** *Pages* +1, *Saved* +1, −$20

**5.3 The scarecrow walks** · Empty Field
It has climbed down. It has chosen Wyatt.
- **Burn the oldest tree.** (needs *Clues* at least 2) `hunt` *Saved* +2, *Bond* +1
- **Stand in front of him.** Health −2, *Bond* +2, *Saved* +1
- **Drive through it.** vehicle −3, *Saved* +1

## Chapter 6: What Dad Found

**6.1 The mine** · The Old Mine
His handwriting is on the wall, and it gets worse as it goes down.
- **Read it aloud.** If *Pages* at least 4: Composure +1, *Clues* = 3; otherwise Composure −1, *Clues* = 1
- **Go down first.** If *Deal* at least 1: *Bond* −1, leader's Health −1; otherwise *Bond* +1
- **Send Wyatt first.** *Bond* −1

**6.2 Dad** · The Old Mine
He is sitting at a table, not a day older. Behind him is the thing that asked him to wait.
- **Ask him what he promised.** *Clues* +1
- **Tell him about the last two years.** *Bond* +1, Morale +1
- **Name everyone you saved.** (needs *Saved* at least 6) *Bond* +1, Composure +1
- **Raise the gun.** Composure check: *Clues* +1; otherwise *Bond* −1

**6.3 One of you stays** · The Old Mine
That is the rule. It has always been the rule. It has only ever been told to one person at a time.
- **Say no, together.** (needs *Bond* at least 6) → 6.3a
- **Finish the notebook.** (needs *Pages* at least 5) → 6.3b
- **Let Dad choose.** → 6.3c

## Endings

**6.3a Two against one** · road
The rule was written for one person. It has nothing to say about brothers. Three of you walk out. **Ends the story.**

**6.3b The last page** · road
Dad had every piece but the ending. You write it. The mine closes behind you like a book. **Ends the story.**

**6.3c His turn** · road
He throws Cole the keys. He says the car pulls to the left. **Ends the story.**

## Minigames

| Code | What it is | Kind |
|---|---|---|
| `research` | Four headlines. Find the two that belong to the same case | Table game made from scenes |
| `pool` | Aim, soft or hard, three shots. You can lose on purpose first to raise the bet | Table game made from scenes |
| `hunt` | The game's hunting at night with one target, started from a scene | The game's hunting with a new coat |

## New things and pictures

| Item | Price | What it does | Stand-in for now |
|---|---|---|---|
| [Fake badge] | not sold | Opens doors, raises questions | Guidebook |
| [Rock salt] | $5 | Works on what is dead | Flour |
| [Silver bullet] | $30 | Works on what turns | Ammunition |
| [Holy water] | $10 | Works on what makes offers | Water |

Pictures: journey card, black car with the trunk open, Cole, Wyatt, Dad, a motel at night, pine town under a moon, a crossroads, corn and scarecrows, the mine.

Music: a guitar track for driving and one low note for hunting. The original show used famous rock songs. We should not.

## What is original here

The family, monsters, towns and rules are invented. Avoid names, car model, symbols and catchphrases from the show, and it can be shared as it is.
