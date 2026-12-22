# Lost Property at Noon

You wake in a shuttered Vegas wedding chapel wearing a referee shirt. Your sister Ada is missing. By noon you owe the city an explanation for a parade nobody remembers authorizing.

[Reading guide](README.md#how-to-read-a-script) · Movie reference: *The Hangover*. Original cast and dialogue.

## Setup

| | |
|---|---|
| **When** | August 2009 |
| **Party** | Sal (leader): Banker, Neat, Paranoid. June: Physician, Slack, Brilliant, woman |
| **Vehicle** | Casino shuttle. Until then: the sail wagon |
| **Start with** | $420, 200 Hardtack, Coffee, 15 Toolbox (under the shuttle's back seat), 3 Medicine (June never travels without), 6 Clothes, [Brass token] |
| **If someone dies** | June → 5.9a, Sal → 5.9b |
| **Goal text** | Find Ada before the noon parade. |
| **Final text** | Home. The whistle hangs by the front door. |

## People and how they talk

- Sal keeps minutes even at parties. June diagnoses lies by repeating them slowly.
- Ada runs the lost property desk. Her recorded messages start with the bad news.

## Remembered

| Name | What it does |
|---|---|
| *Clues* | Reconstruct Ada's route |
| *Consent* | Respect the people caught in last night's recordings |
| *Noise* | Five tips bring a television crew |
| *Banjo* | Bring the clerk her missing instrument. Start in 1.4, follow up in 2.1 and 4.4, then collect the payoff in 5.3 |

## Missions

1. **Seven bells** — Find Ada before the noon parade.
2. **Wet evidence** — Identify the woman in the blue coat.
3. **The hearing** — Learn what the parade is carrying.
4. **Loads of whites** — Get the shuttle to the laundry dock.
5. **Noon sharp** — Choose who gets to tell last night's story.

## Route

| Chapter | From | To | Miles | Road looks like |
|---|---|---|---|---|
| 1 | Chapel Row | Valet Lot | 150 | Desert |
| 1 | Valet Lot | Glitter Gulch | 85 | 40MileDesert |
| 2 | Glitter Gulch | Blue Pool | 140 | Desert |
| 2 | Blue Pool | The Arcade | 95 | PrairiesDry |
| 3 | The Arcade | County Annex | 150 | Desert |
| 3 | County Annex | Bells Hotel | 85 | Desert |
| 4 | Bells Hotel | Laundry Dock | 140 | 40MileDesert |
| 4 | Laundry Dock | Fremont | 115 | Desert |
| 5 | Fremont | Clock Plaza | 150 | Desert |
| 5 | Clock Plaza | Bus Lane | 85 | PrairiesDry |
| 5 | Bus Lane | Home | 160 | Desert |

## Playing notes

The five chapters run from seven to noon on the same morning. Use the scene times for the investigation. The travel calendar is abstract. Spending the token opens a clue on the prize counter path. Road miles represent game pacing rather than highway distances.

## Story map

```mermaid
flowchart TD
  s1_1["1.1 7 AM"]
  s1_2a["1.2a Call log"]
  s1_2b["1.2b Coat check"]
  s1_3["1.3 Security tape"]
  s1_4["1.4 8 AM"]
  s2_1["2.1 Pool rules"]
  s2_2a["2.2a Room service"]
  s2_2b["2.2b Official business"]
  s2_3["2.3 The deep end"]
  s2_4["2.4 9 AM"]
  s3_1["3.1 Prize counter"]
  s3_2a["3.2a Fine print"]
  s3_2b["3.2b Line of sight"]
  s3_3["3.3 County window"]
  s3_4["3.4 10 AM"]
  s4_1["4.1 Wakeup call"]
  s4_2a["4.2a Moving target"]
  s4_2b["4.2b Under the tables"]
  s4_3["4.3 The sheet"]
  s4_4["4.4 11 AM"]
  s5_1["5.1 The explanation"]
  s5_2a["5.2a The safe"]
  s5_2b["5.2b The passengers"]
  s5_3["5.3 Five minutes"]
  s5_4["5.4 The clock strikes"]
  s5_4a["5.4a On record"]
  s5_4b["5.4b Night window"]
  s5_4c["5.4c The last word"]
  s5_4d["5.4d Live at noon"]
  s5_4e["5.4e Rain or shine"]
  subgraph D["If someone dies"]
    s5_9a(["5.9a Present: one"])
    s5_9b(["5.9b June was right"])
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
  s2_1a["2.1a Five strings"]
  s1_4 --> s2_1
  s2_1 --> s2_1a
  s2_1a --> s2_3
  s3_1 --> s3_2b
  s4_4 --> s5_1
  s5_3 --> s5_4
```

## Chapter 1: Seven bells

**1.1 7 AM** · Chapel Row
Your whistle tastes of wedding cake. June wakes under a banner reading RETURN WHAT YOU BORROWED. Ada's phone is in a shoe.
- **Check outgoing calls** *Clues* +1 → 1.2a
  - Seven calls to the valet in eleven minutes.
- **Play the public announcement** *Consent* +1 → 1.2b
  - Ada says to check the pockets of every rented jacket.

**1.2a Call log** · road
The valet answers on the first ring. "Are you finally bringing my father back?"
- **Ask for a description** *Clues* +1 → 1.3
  - Six feet tall. Cardboard. Advertising a steak.
- **Promise a search party** *Consent* +1, *Noise* +1 → 1.3
  - June accidentally puts the call over the chapel speakers.

**1.2b Coat check** · road
Inside your jacket is a hearing aid in a mint tin. Somebody has written DANCE FLOOR on it.
- **Leave it with the attendant** *Consent* +1 → 1.3
  - She signs for it with both hands shaking.
- **Ask the dancers online** *Clues* +1, *Noise* +1 → 1.3
  - A thousand strangers learn your jacket size.

**1.3 Security tape** · road
A guard has footage from three cameras. "One of these is my colonoscopy. Give me a second."
- **Watch the parking lot** *Clues* +1 → 1.4
  - Ada drives a luggage cart east under police escort.
- **Let him describe it** *Consent* +1 → 1.4
  - He remembers her stopping to pick up a man's glasses.
- **Invite the night clerk** *Clues* +1, *Noise* +1 → 1.4
  - She identifies the pool by the screaming flamingos.

**1.4 8 AM** · Valet Lot
A giant cardboard mustache pokes out of the shuttle roof.
- **Return the steak father** *Consent* +1 → 2.1
  - The valet kisses his father's laminated cheek.
- **Follow the tire tracks first** *Clues* +1, *Noise* +1 → 2.1
  - You get a photo of the tread and a reputation for kidnapping.
- **Answer the twanging suitcase** *Banjo* +1 → 2.1
  - A motel bellhop answers the other end of a walkie talkie inside. "You found the case. I have the thing that goes in it."

## Chapter 2: Wet evidence

**2.1 Pool rules** · Glitter Gulch
An empty pool holds forty folding chairs and one wet fur coat. A voice underneath asks for coffee.
- **Bring coffee** *Consent* +1 → 2.2a
  - The woman emerges wearing a sash marked PROPERTY.
- **Read the sash** *Clues* +1 → 2.2b
  - The reverse says DEPARTMENT OF.
- **Meet the bellhop** (needs *Banjo* at least 1) *Banjo* +1 → 2.1a
  - The bellhop whistles from a service entrance.

**2.1a Five strings** · road
The bellhop has six banjos. Only one has a picture of a bulldog pasted inside the drum. A sleepy dog in a red vest watches the selection process.
- **Play a little tune** *Clues* +1 → 2.3
  - The dog sings the missing notes and sits beside the third instrument.
- **Use the dog's nose** *Consent* +1 → 2.3
  - He picks the case with the ham sandwich. June insists on a second opinion.

**2.2a Room service** · road
Pearl sips without opening her eyes. "Last night your sister asked me what I'd lost. I told her my nerve."
- **Sit quietly** *Consent* +1 → 2.3
  - Pearl finishes the coffee and stands without help.
- **Record a statement** *Clues* +1, *Noise* +1 → 2.3
  - You catch the words county annex before she takes your phone.

**2.2b Official business** · road
Pearl flashes a city badge made of marzipan. "Temporary appointment."
- **Read her itinerary** *Clues* +1 → 2.3
  - Ada had scheduled a hearing for nine.
- **Offer a dry shirt** *Consent* +1 → 2.3
  - Pearl puts on the stripes and immediately calls a foul.

**2.3 The deep end** · road
Someone has chalked a map on the pool floor. Sprinklers tick awake.
- **Sketch the intersections** *Clues* +1 → 2.4
  - All streets lead to the arcade.
- **Rescue the chairs** *Consent* +1 → 2.4
  - Thirty-nine fold. One is occupied by a very small magician.
- **Match the map to a receipt** (needs *Clues* at least 2) *Clues* +1 → 2.4
  - The red cross marks machine 44.

**2.4 9 AM** · Blue Pool
A hotel blogger offers money for a picture of the empty pool. Pearl is still changing.
- **Sell a cropped shot** +$15, *Noise* +1 → 3.1
  - Her reflection appears in a chrome rail.
- **Stand in front of the lens** *Consent* +1, *Noise* −1 → 3.1
  - Your referee shirt becomes a local meme.

## Chapter 3: The hearing

**3.1 Prize counter** · The Arcade
Machine 44 contains a city permit and a glass eye. The attendant asks which one you lost.
- **Claim the permit** *Clues* +1 → 3.2a
  - He asks for three supporting documents.
- **Ask about the eye** *Consent* +1 → 3.2b
  - "Been watching me all morning." He looks tired.
- **Ask for the dog's opinion** (needs *Banjo* at least 2) Composure check: *Clues* +1 → 3.2a; otherwise *Noise* +1 → 3.2b
  - Works: The dog points at the prize counter with a damp nose.
  - Fails: A mechanical bulldog outside the clerk’s window starts a barking contest.

**3.2a Fine print** · road
The permit grants passage to ONE FLOAT, UNLIMITED UMBRELLAS. Your signature fills the bottom.
- **Read the destination** *Clues* +1 → 3.3
  - Clock Plaza, noon, rain or shine.
- **Confess to the attendant** *Consent* +1, *Noise* +1 → 3.3
  - He rings a bell marked FIRST HONEST CUSTOMER.

**3.2b Line of sight** · road
The eye belongs to a retired ventriloquist. His dummy has filed a separate claim.
- **Hear both sides** *Consent* +1 → 3.3
  - The dummy gets weekends.
- **Redeem the token** −1 [Brass token], *Clues* +1 → 3.3
  - The drawer opens. A luggage tag reads BELLS HOTEL.

**3.3 County window** · road
The clerk slides you a transcript. Last night you testified that every lost thing deserves a ride home.
- **Read Ada's testimony** *Clues* +1 → 3.4
  - She requested a bus for the unclaimed boxes.
- **Ask about the owners** *Consent* +1 → 3.4
  - Most work nights. The desk closes at four.
- **Invite them on local radio** (needs *Consent* at least 2) *Noise* +1 → 3.4
  - The switchboard fills with descriptions of umbrellas.

**3.4 10 AM** · County Annex
A cancellation form sits under a paperweight shaped like a judge.
- **Leave it blank** *Consent* +1, *Noise* −1 → 4.1
  - The clerk smiles. "Good. I lost a banjo."
- **Request the original filing** *Clues* +1, *Noise* +1 → 4.1
  - You get Ada's route and a reporter on your heels.

## Chapter 4: Loads of whites

**4.1 Wakeup call** · Bells Hotel
At the hotel your own recorded voice says, "Don't trust the towels." June checks her pulse.
- **Count the laundry carts** *Clues* +1 → 4.2a
  - One rolls against the slope.
- **Ask housekeeping for help** *Consent* +1 → 4.2b
  - A maid shows you a tunnel under the casino.

**4.2a Moving target** · road
A cart sneezes. Inside is a boyish man of sixty in a parade marshal's cap.
- **Check his clipboard** *Clues* +1 → 4.3
  - Ada signed out a bus at dawn.
- **Offer him the whistle** *Consent* +1, *Noise* +1 → 4.3
  - He wakes the entire baccarat room.

**4.2b Under the tables** · road
The tunnel walls are covered with notes from workers looking for lost belongings.
- **Sort by shift** *Consent* +1 → 4.3
  - June finds three names she knows.
- **Photograph the dates** *Clues* +1, *Noise* +1 → 4.3
  - Complaints go back eleven years. Security sees the flash.

**4.3 The sheet** · road
A bedsheet hangs over the dock like a cinema screen. Last night's video starts playing on it.
- **Cover the faces** *Consent* +1 → 4.4
  - June makes shadow rabbits with magnificent ears.
- **Study the background** *Clues* +1 → 4.4
  - Ada points at a clock with its hands reversed.
- **Ask permission to show it** (needs *Consent* at least 2) *Consent* +1 → 4.4
  - The workers vote to keep the rabbits.

**4.4 11 AM** · Laundry Dock
A bus horn plays the first eight notes of a wedding march. Ada waves from behind the wheel.
- **Ask if she wants company** *Consent* +1 → 5.1
  - "Yes. Bring the entire night shift."
- **Check the cargo** *Clues* +1 → 5.1
  - Hundreds of boxes. Every tag has a name.
- **Check the lost property book** (needs *Banjo* at least 2) *Banjo* +1, *Consent* +1 → 5.1
  - The clerk's signature curls into the shape of a bulldog. You wrap the banjo in a sheet marked RETURN TO COUNTY.

## Chapter 5: Noon sharp

**5.1 The explanation** · Fremont
Ada hands you a resignation letter. "They told me to throw it all away today. I needed a witness."
- **Read the disposal order** *Clues* +1 → 5.2a
  - It includes the contents of the company safe.
- **Ask why she picked you** *Consent* +1 → 5.2b
  - "You write down everything. Even when you can't stand up."

**5.2a The safe** · road
Inside lies a stack of uncashed paychecks. June stops making jokes.
- **Copy the check numbers** *Clues* +1 → 5.3
  - They run in order for almost a year.
- **Seal the envelopes** *Consent* +1, *Noise* −1 → 5.3
  - A porter recognizes the handwriting on his.

**5.2b The passengers** · road
The shuttle fills with people in soft shoes. Someone makes space for a banjo.
- **Pass around the microphone** *Consent* +1 → 5.3
  - A woman describes a lunchbox her daughter painted.
- **Call roll** *Clues* +1, *Noise* +1 → 5.3
  - The city desk hears thirty names on an open channel.

**5.3 Five minutes** · road
The mayor wants a ribbon. The manager wants his boxes. Ada wants you to stop blowing the whistle.
- **Read the permit out loud** *Clues* +1 → 5.4
  - Nobody can find a clause about ribbons.
- **Give Ada the whistle** *Consent* +1 → 5.4
  - She blows twice. Everybody sits.
- **Accept a sponsor** +$15, *Noise* +1 → 5.4
  - An inflatable steak rises above the bus.
- **Hand over the banjo** (needs *Banjo* at least 3) *Clues* +1, *Consent* +1 → 5.4
  - The clerk plays three notes. The dog comes running from a block away, dragging a thrilled bellhop.

**5.4 The clock strikes** · Clock Plaza
Ada opens the doors. For the first time all morning you remember something. You promised her the last word.
- **Present the evidence at city hall** (needs *Clues* at least 7) → 5.4a
- **Run a private collection desk** (needs *Consent* at least 7) → 5.4b
- **Let the workers hold a hearing** (needs *Clues* at least 4, *Consent* at least 4) → 5.4c
- **Start the parade** If *Noise* at least 5: → 5.4d; otherwise → 5.4e

## Endings

**5.4a On record** · road
The county freezes the disposal order. Ada reads the check numbers into the record while you keep time with a borrowed pencil. By Friday the first paychecks clear. The clerk sends a thank you card with a banjo pick inside. **Ends the story.**

**5.4b Night window** · road
You move the desk to the bus and open at midnight. The first customer asks for a painted lunchbox. Ada makes her describe the crooked sun before she hands it over. Some things still need a little proof. **Ends the story.**

**5.4c The last word** · road
The workers elect Pearl to chair the meeting. She wears the stripes. Ada speaks last, just as promised. When the manager asks who gave them permission, thirty hands point at the signature you still can't remember writing. **Ends the story.**

**5.4d Live at noon** · road
The television crew follows the bus for six blocks. By supper the story is about a referee who stole a steak. Ada turns the sound down. Behind the reporter you can just see a porter opening an envelope. **Ends the story.**

**5.4e Rain or shine** · road
Umbrellas bloom down Fremont in the full sun. You walk behind the bus, returning hats. At the corner Ada tosses you the keys. "Your shift." This time you write it on your arm. **Ends the story.**

## If someone dies

Anybody can die on the road, on any day, of an illness, hunger or an accident. Then this scene comes the next morning, and the story ends there. So it cannot say where it happens, what it was, or what came before.

**5.9a Present: one** · road
You keep the minutes. *Present: one*, you write, and you look at that for a while. *Sal is fine.* She would have said it back to you, slowly, the way she did when somebody was lying. "Sal. Is. *Fine*." You cross it out. You write down everything you remember about her, with the times. It takes four notebooks. You hand them in at a lost property desk. Under *Description* you put: one of a kind. **Ends the story.**

**5.9b June was right** · road
June finds your notebook. The last page says *June is wrong about this*, and under it, smaller, *June was right.* "June was right," she says slowly, to hear if it's a lie. It isn't. In your pocket there's a pencil with your teeth marks. She takes it to a lost property desk, and she fills in the form, every line. Then she sits down on the chair beside it, in case you come to pick it up. **Ends the story.**

## New things and pictures

| Item | Price | What it does | Looks like |
|---|---|---|---|
| [Brass token] | not sold | Number 44, good for one retrieval | Hymn book |
