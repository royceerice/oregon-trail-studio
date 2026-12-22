# Rush Copy

You mailed a tape of your friends roasting the dean to the scholarship jury. Somewhere on the same mail truck is the documentary that could keep the campus daycare open.

[Reading guide](README.md#how-to-read-a-script) · Movie reference: *Road Trip*. Original cast and dialogue.

## Setup

| | |
|---|---|
| **When** | May 2000 |
| **Party** | Bea (leader): Banker, Neat, Paranoid, woman. Otis: Carpenter, Slack, Brilliant. Val: Physician, Neat, Brilliant, woman |
| **Vehicle** | Campus bookmobile. Until then: the sail wagon |
| **Start with** | $420, 200 Hardtack, Coffee, 15 Toolbox (the bookmobile needs it), 3 Medicine (from Val's bag), 8 Clothes, [Library card] |
| **If someone dies** | Otis → 5.9a, Val → 5.9b, Bea → 5.9c |
| **Goal text** | Beat the wrong tape to the scholarship screening. |
| **Final text** | Campus Green. The bookmobile comes back full of folding chairs. |

## People and how they talk

- Bea edits people mid sentence. Otis does impressions when nervous. Val has a toddler and very little patience with metaphors.
- Dean Frost knows exactly how she sounds.

## Remembered

| Name | What it does |
|---|---|
| *Speed* | Get ahead of the delivery schedule |
| *Credit* | Give the parents and crew ownership of the film |
| *Delay* | Five lost connections put the tape in the public screening |
| *Nursery* | Win evening hours for the daycare. Start in 1.4, follow up in 2.1 and 4.4, then collect the payoff in 5.3 |

## Missions

1. **Outgoing** — Beat the wrong tape to the scholarship screening.
2. **Lake effect** — Catch the truck before it changes drivers.
3. **The remix** — Build a replacement version in Atlanta.
4. **Return address** — Find out who requested the comedy tape.
5. **Screen time** — Decide which version the jury sees.

## Route

| Chapter | From | To | Miles | Road looks like |
|---|---|---|---|---|
| 1 | Athens | Mail Center | 150 | RiverValley |
| 1 | Mail Center | Madison | 85 | FoothillsForest |
| 2 | Madison | Lake Road | 140 | RiverValley |
| 2 | Lake Road | Atlanta | 95 | FoothillsForest |
| 3 | Atlanta | Peach Depot | 150 | RiverValley |
| 3 | Peach Depot | Marietta | 85 | FoothillsForest |
| 4 | Marietta | College Hill | 140 | PrairiesHills |
| 4 | College Hill | Dalton | 115 | FoothillsForest |
| 5 | Dalton | Sorting Hall | 150 | ConiferousForest |
| 5 | Sorting Hall | Chattanooga | 85 | FoothillsForest |
| 5 | Chattanooga | Campus Green | 160 | RiverValley |

## Playing notes

Speed buys an early screening. Credit measures how much control the people on camera retain. Delay matters if the scheduled tape rolls. The library card is a way out of the opening paperwork. Road miles represent game pacing rather than highway distances.

## Story map

```mermaid
flowchart TD
  s1_1["1.1 Final cut"]
  s1_2a["1.2a Dispatch"]
  s1_2b["1.2b Disclosure"]
  s1_3["1.3 Borrowing period"]
  s1_4["1.4 Forwarding"]
  s2_1["2.1 The shortcut"]
  s2_2a["2.2a Water crossing"]
  s2_2b["2.2b Conference call"]
  s2_3["2.3 Heat damage"]
  s2_4["2.4 Lunch whistle"]
  s3_1["3.1 Public access"]
  s3_2a["3.2a Fast cut"]
  s3_2b["3.2b Tag team"]
  s3_3["3.3 Room tone"]
  s3_4["3.4 The dub"]
  s4_1["4.1 Office hours"]
  s4_2a["4.2a The lesson"]
  s4_2b["4.2b The receipt"]
  s4_3["4.3 The swap"]
  s4_4["4.4 Last pickup"]
  s5_1["5.1 The program"]
  s5_2a["5.2a The splice"]
  s5_2b["5.2b The vote"]
  s5_3["5.3 House lights"]
  s5_4["5.4 The input switch"]
  s5_4a["5.4a Just in time"]
  s5_4b["5.4b Live from row one"]
  s5_4c["5.4c Double feature"]
  s5_4d["5.4d Viral before lunch"]
  s5_4e["5.4e Mixed reviews"]
  subgraph D["If someone dies"]
    s5_9a(["5.9a Eleven seconds"])
    s5_9b(["5.9b No metaphors"])
    s5_9c(["5.9c Things to cut"])
  end
  s1_1 --> s1_2a
  s1_1 --> s1_2b
  s1_2a --> s1_3
  s1_2a --> s1_3
  s1_2b --> s1_3
  s1_2b --> s1_3
  s1_3 --> s1_4
  s1_3 --> s1_4
  s1_3 --> s1_4
  s1_4 --> s2_1
  s1_4 --> s2_1
  s2_1 --> s2_2a
  s2_1 --> s2_2b
  s2_2a --> s2_3
  s2_2a --> s2_3
  s2_2b --> s2_3
  s2_2b --> s2_3
  s2_3 --> s2_4
  s2_3 --> s2_4
  s2_3 --> s2_4
  s2_4 --> s3_1
  s2_4 --> s3_1
  s3_1 --> s3_2a
  s3_1 --> s3_2b
  s3_2a --> s3_3
  s3_2a --> s3_3
  s3_2b --> s3_3
  s3_2b --> s3_3
  s3_3 --> s3_4
  s3_3 --> s3_4
  s3_3 --> s3_4
  s3_4 --> s4_1
  s3_4 --> s4_1
  s4_1 --> s4_2a
  s4_1 --> s4_2b
  s4_2a --> s4_3
  s4_2a --> s4_3
  s4_2b --> s4_3
  s4_2b --> s4_3
  s4_3 --> s4_4
  s4_3 --> s4_4
  s4_3 --> s4_4
  s4_4 --> s5_1
  s4_4 --> s5_1
  s5_1 --> s5_2a
  s5_1 --> s5_2b
  s5_2a --> s5_3
  s5_2a --> s5_3
  s5_2b --> s5_3
  s5_2b --> s5_3
  s5_3 --> s5_4
  s5_3 --> s5_4
  s5_3 --> s5_4
  s5_4 --> s5_4a
  s5_4 --> s5_4b
  s5_4 --> s5_4c
  s5_4 --> s5_4e
  s2_1a["2.1a Six tiny chairs"]
  s1_4 --> s2_1
  s2_1 --> s2_1a
  s2_1a --> s2_3
  s3_1 --> s3_2b
  s4_4 --> s5_1
  s5_3 --> s5_4
```

## Chapter 1: Outgoing

**1.1 Final cut** · Athens
The VCR spits out a tape labeled JURY. Your own voice begins explaining diaper costs. Otis stops chewing. "Then what did we mail?"
- **Read the dispatch sheet** *Speed* +1 → 1.2a
  - The truck stops for lunch in Madison.
- **Tell Val first** *Credit* +1 → 1.2b
  - She closes her eyes. "How good is the impression?"

**1.2a Dispatch** · road
A courier offers you a lift as far as the bookmobile lot. His scooter has a basket.
- **Ride with the tape** *Speed* +1 → 1.3
  - Otis jogs alongside making siren noises.
- **Wait for everybody** *Credit* +1, *Delay* +1 → 1.3
  - You learn exactly which scenes Val shot herself.

**1.2b Disclosure** · road
Otis performs the dean ordering a sandwich. Val nearly drops the documentary.
- **Ask what needs cutting** *Credit* +1 → 1.3
  - "My kid in the bath. The dean can stay."
- **Call the projectionist** *Speed* +1, *Delay* +1 → 1.3
  - He agrees to hold the projector and tells his entire dorm.

**1.3 Borrowing period** · road
The bookmobile has an overdue notice under the wiper. The due date was last spring.
- **Use the emergency loan** −1 [Library card], *Speed* +1 → 1.4
  - A librarian waves you out with a date stamp.
- **Sign as a group** *Credit* +1 → 1.4
  - Val insists on a line for the daycare.
- **Run a mobile book sale** +$15, *Delay* +1 → 1.4
  - A professor buys his own memoir twice.

**1.4 Forwarding** · Mail Center
The clerk can redirect a package if you can name the contents without laughing.
- **Say educational satire** *Speed* +1 → 2.1
  - He prints a tracer slip without looking up.
- **Let Otis demonstrate** *Credit* +1, *Delay* +1 → 2.1
  - Two clerks applaud. The lunch truck pulls away.
- **Offer to cover the night shift** *Nursery* +1 → 2.1
  - Val makes you repeat the offer into the tape recorder. "For the minutes," she says, grinning.

## Chapter 2: Lake effect

**2.1 The shortcut** · Madison
A hand painted arrow promises a ferry. The official road curls around the lake like a question mark.
- **Take the ferry** *Speed* +1 → 2.2a
  - The captain measures your bus in fishing rods.
- **Take the long road** *Credit* +1 → 2.2b
  - Val gets a call through to the parents.
- **Visit the night class** (needs *Nursery* at least 1) *Nursery* +1 → 2.1a
  - The students are still here after a very long shift.

**2.1a Six tiny chairs** · road
A lecturer teaches accounting with a baby asleep across his knees. His students have built a playpen from library carts. He wants the empty room next door opened after six.
- **Draw up a volunteer roster** *Speed* +1 → 2.3
  - Six hands go up. A seventh is busy keeping a cart from rolling downhill.
- **Film the improvised nursery** *Credit* +1 → 2.3
  - Everyone signs a release. The baby prints a thumb in applesauce.

**2.2a Water crossing** · road
The captain charges by the book. Otis points out most are periodicals.
- **Show the circulation report** *Speed* +1, *Delay* −1 → 2.3
  - The captain declares magazines weightless.
- **Read to the passengers** *Credit* +1, *Delay* +1 → 2.3
  - The children demand another chapter before docking.

**2.2b Conference call** · road
Three parents talk over each other. The quietest asks who gets to spend the grant.
- **Hand Val the phone** *Credit* +1 → 2.3
  - She arranges a vote for pickup time.
- **Promise a quick decision** *Speed* +1, *Delay* +1 → 2.3
  - You hang up in time for the turn. Your pager goes wild.

**2.3 Heat damage** · road
The tape case curls on the dashboard. A gas station sells ice and blank tapes.
- **Buy a cooler** *Speed* +1, −$10 → 2.4
  - The clerk draws a snowflake on the lid.
- **Ask Val for her spare footage** *Credit* +1 → 2.4
  - She packed copies in a lunchbox marked PEAS.
- **Use the time to label every scene** (needs *Speed* at least 2) *Credit* +1 → 2.4
  - Otis writes the camera operator beside each one.

**2.4 Lunch whistle** · Lake Road
Two identical trucks pull out. A driver waves a brown paper bag at you.
- **Follow the one with mail bins** *Speed* +1 → 3.1
  - You see Chattanooga on a tag.
- **Return the forgotten lunch** *Credit* +1, *Delay* +1 → 3.1
  - The driver gives you half and directions.

## Chapter 3: The remix

**3.1 Public access** · Atlanta
A TV station has a free editing bay and an occupied elevator. A wrestling class is filming upstairs.
- **Race up the stairs** *Speed* +1 → 3.2a
  - You arrive in time for a twelve minute slot.
- **Ask the wrestlers for help** *Credit* +1 → 3.2b
  - A masked man treats the tapes like newborn birds.
- **Call the night students** (needs *Nursery* at least 2) Composure check: *Speed* +1 → 3.2a; otherwise *Delay* +1 → 3.2b
  - Works: The students have a list of willing editors and one very fast elevator key.
  - Fails: The baby answers. You hear several buttons being pressed in quick succession.

**3.2a Fast cut** · road
You have time for a voiceover or credits. Val sets a timer shaped like a chicken.
- **Record a single take** *Speed* +1 → 3.3
  - The chicken rings just after the budget total.
- **Type every name** *Credit* +1, *Delay* +1 → 3.3
  - The last name rolls over the first minute of a sermon.

**3.2b Tag team** · road
The wrestlers can record an introduction. One of them used to teach preschool.
- **Let him talk about wages** *Credit* +1 → 3.3
  - He removes the mask to say what he earned.
- **Borrow their title cards** *Speed* +1, *Delay* −1 → 3.3
  - Big block letters save ten minutes of typing.

**3.3 Room tone** · road
A microphone picked up a parent saying she might drop out. Her face is off camera.
- **Phone for permission** *Credit* +1 → 3.4
  - She asks to say it again with her name attached.
- **Cut to playground noise** *Speed* +1 → 3.4
  - The edit fits between two swings.
- **Offer a second interview** (needs *Credit* at least 2) *Delay* +1 → 3.4
  - She brings her class schedule and three friends.

**3.4 The dub** · Peach Depot
Otis finds a second copy of the roast. On its spine is a note from the dean. NICE TRY.
- **Trace the handwriting** *Speed* +1 → 4.1
  - She teaches a comedy elective on Thursdays.
- **Show the whole crew** *Credit* +1, *Delay* +1 → 4.1
  - Val needs a five minute laughing break.

## Chapter 4: Return address

**4.1 Office hours** · Marietta
Dean Frost answers on the first ring. "Your impression needs more breath support."
- **Let Otis answer in character** *Credit* +1 → 4.2a
  - She grades him on diction.
- **Ask for the shipment number** *Speed* +1 → 4.2b
  - She reads it from a carbon copy.

**4.2a The lesson** · road
Frost demonstrates her own laugh. It sounds nothing like the real one.
- **Give her a credit** *Credit* +1 → 4.3
  - "Consulting villain will do."
- **End the call on the bell** *Speed* +1, *Delay* +1 → 4.3
  - She calls back twice while you navigate.

**4.2b The receipt** · road
The dean paid for a second package herself. The address is the student comedy showcase.
- **Compare the two zip codes** *Speed* +1 → 4.3
  - Same building, different floor.
- **Explain the confusion to Val** *Credit* +1, *Delay* −1 → 4.3
  - She stops composing a resignation letter.

**4.3 The swap** · road
A sorting clerk remembers a broken mailbag. He needs a description of both tapes.
- **Describe the melted corners** *Speed* +1 → 4.4
  - He checks the damaged goods cart first.
- **List the contributors** *Credit* +1 → 4.4
  - He remembers a toddler with a boom mic.
- **Have the parents call dispatch** (needs *Credit* at least 2) *Speed* +1 → 4.4
  - Six independent descriptions settle the claim.

**4.4 Last pickup** · College Hill
Both tapes went to the auditorium. The clerk hands you a choice of keys.
- **Take the freight entrance** *Speed* +1 → 5.1
  - You shave a mile off the approach.
- **Take the accessible entrance** *Credit* +1, *Delay* +1 → 5.1
  - The family delegation can come in together.
- **Get a room reservation** (needs *Nursery* at least 2) *Nursery* +1, *Credit* +1 → 5.1
  - Frost signs the slip under Adult Education. "I expect the adults to learn a great deal."

## Chapter 5: Screen time

**5.1 The program** · Dalton
The printed program calls your film CHILDCARE IS A JOKE. Val looks at you for a long time.
- **Find the booth** *Speed* +1 → 5.2a
  - The operator is counting down from sixty.
- **Call a crew vote** *Credit* +1 → 5.2b
  - Even the toddler gets a ballot.

**5.2a The splice** · road
A strip of tape hangs out of the deck. "It was like that when I got here," says the operator.
- **Wind it by hand** *Speed* +1, *Delay* −1 → 5.3
  - The picture steadies just before the title.
- **Bring in Otis** *Credit* +1, *Delay* +1 → 5.3
  - His repair takes a minute. He apologizes to the machine.

**5.2b The vote** · road
The parents want the budget shown in full. Otis wants to keep the joke about the dean's parking space.
- **Offer them the final cut** *Credit* +1 → 5.3
  - They keep the parking joke. It's a very expensive space.
- **Write a new cue sheet** *Speed* +1, *Delay* +1 → 5.3
  - The projectionist starts while the ink is wet.

**5.3 House lights** · road
A microphone comes down the aisle. Frost is saving a seat in the front row.
- **Seat Val beside her** *Credit* +1 → 5.4
  - The two compare daycare waiting lists.
- **Give the operator a hand signal** *Speed* +1 → 5.4
  - The spare deck spins up.
- **Ask for a short recess** (needs *Speed* at least 2) *Delay* −1 → 5.4
  - The jury grants exactly one bathroom break.
- **Read out the evening hours** (needs *Nursery* at least 3) *Speed* +1, *Credit* +1 → 5.4
  - A woman in the back takes a folded registration form from her coat. She smooths it against her knee and starts writing.

**5.4 The input switch** · Sorting Hall
Two green lamps glow. A third socket takes a live camera. Otis whispers, "Whatever happens, I did my own stunts."
- **Run the clean copy now** (needs *Speed* at least 7) → 5.4a
- **Give the parents the live feed** (needs *Credit* at least 7) → 5.4b
- **Screen both with introductions** (needs *Speed* at least 4, *Credit* at least 4) → 5.4c
- **Leave the scheduled tape rolling** If *Delay* at least 5: → 5.4d; otherwise → 5.4e

## Endings

**5.4a Just in time** · road
The last budget figure lands as the bell sounds. You win one semester of rent. Val hands you a pencil and a waiting list. The next deadline is Monday. This time you label the envelope before you seal it. **Ends the story.**

**5.4b Live from row one** · road
A father holds up a tuition bill and a daycare receipt. He asks which one the jury would stop paying. The camera stays still for forty seconds. A juror breaks the silence by offering space in her building. **Ends the story.**

**5.4c Double feature** · road
Frost introduces the roast in a flawless imitation of Otis. Val follows with the documentary. The jury funds the center and the comedy club agrees to cover Friday snacks. The first delivery consists entirely of peas. **Ends the story.**

**5.4d Viral before lunch** · road
The dean's sandwich order goes out over campus television. The grant goes elsewhere. At pickup time you find Otis in the parking lot selling tickets to a benefit performance. The dean has demanded top billing. **Ends the story.**

**5.4e Mixed reviews** · road
An operator catches the mixup halfway through. The jury requests a resubmission. You spend Sunday at Val's kitchen table cutting a new version while her child labels everything in sight, including your forehead. **Ends the story.**

## If someone dies

Anybody can die on the road, on any day, of an illness, hunger or an accident. Then this scene comes the next morning, and the story ends there. So it cannot say where it happens, what it was, or what came before.

**5.9a Eleven seconds** · road
You're an editor. You know how to take things out. Now you sit with the tapes, and you can't find anything to cut. Here he's the dean. Here he's you, talking over somebody. And here he's forgotten that the camera is on, and he's nobody. He's just Otis, looking out of a window. It's eleven seconds. You leave it in. You show it to everybody who knew him, and for eleven seconds nobody even coughs. **Ends the story.**

**5.9b No metaphors** · road
You drive all night. You write down what you're going to say, and you cut it to one line, and then you cut that. Val had no patience with metaphors. So you don't say *asleep*, and you don't say *a long trip*. You get down on your knees, in front of somebody very small, and you say it straight. Then you stay. You stay the next day too. You finish her film that winter, and it has her name on it, and nobody else's. **Ends the story.**

**5.9c Things to cut** · road
Nobody in the bookmobile finishes a sentence. They keep leaving room for you to come in and fix it. In your bag there's a list called *Things to cut*, and most of it is you. *My joke. My other joke. Me talking.* They finish the film at a kitchen table, and they put all of it back in. It's four minutes too long, and you're talking over everybody. When the lights come on, nobody gets up. **Ends the story.**

## New things and pictures

| Item | Price | What it does | Looks like |
|---|---|---|---|
| [Library card] | not sold | One emergency loan, even during finals | Hymn book |
