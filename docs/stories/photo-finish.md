# Photo Finish

A millionaire has hidden the winning photograph in a county fair booth. The first team to bring back a qualifying print gets the purse. Your rivals are identical sisters on separate motorcycles and a choir with a police escort.

[Reading guide](README.md#how-to-read-a-script) · Movie reference: *Rat Race*. Original cast and dialogue.

## Setup

| | |
|---|---|
| **When** | April 2001 |
| **Party** | Pip (leader): Banker, Neat, Brilliant, woman. Mack: Carpenter, Slack, Paranoid |
| **Vehicle** | A retired school bus. Until then: the sail wagon |
| **Start with** | $420, 200 Hardtack, Coffee, 15 Toolbox (came with the bus), 3 Medicine, 6 Clothes, [Golden ticket] |
| **If someone dies** | Mack → 5.9a, Pip → 5.9b |
| **Goal text** | Return the winning photograph before the motorcycles. |
| **Final text** | Union Hall. The bus still smells faintly of vanilla. |

## People and how they talk

- Pip calculates odds in sandwiches. Mack reads every rule as an invitation.
- Eve and Edie finish each other's threats. The choir director uses a tuning fork as a gavel.

## Remembered

| Name | What it does |
|---|---|
| *Lead* | Bank advantages over the motorcycles |
| *Pact* | Win votes for splitting the purse |
| *Fouls* | Five disputes get the bus disqualified |
| *Anchor* | Carry the last runner to the finish. Start in 1.4, follow up in 2.1 and 4.4, then collect the payoff in 5.3 |

## Missions

1. **On your marks** — Return the winning photograph before the motorcycles.
2. **Parallel lines** — Beat the freight train to the crossing.
3. **Salt and pepper** — Get both halves of the booth address.
4. **Four for a quarter** — Identify the photograph that counts.
5. **Home stretch** — Choose a winner before the purse closes.

## Route

| Chapter | From | To | Miles | Road looks like |
|---|---|---|---|---|
| 1 | Reno | Bus Barn | 160 | GreatBasinNorth |
| 1 | Bus Barn | Sparks | 95 | GreatBasinNorth |
| 2 | Sparks | Rail Spur | 130 | PrairiesDry |
| 2 | Rail Spur | Fernley | 85 | 40MileDesert |
| 3 | Fernley | Salt Basin | 160 | Desert |
| 3 | Salt Basin | Fallon | 95 | 40MileDesert |
| 4 | Fallon | Fairground | 130 | PrairiesDry |
| 4 | Fairground | Silver Road | 105 | GreatBasinNorth |
| 5 | Silver Road | Grandstand | 160 | PrairiesDry |
| 5 | Grandstand | Finish Gate | 95 | GreatBasinNorth |
| 5 | Finish Gate | Union Hall | 150 | GreatBasinNorth |

## Playing notes

Lead represents split times against the twins. Pact counts favors owed across teams. Fouls apply at official review. Rival movement is scripted. The golden ticket works only at the lunch crossing. Road miles represent game pacing rather than highway distances.

## Story map

```mermaid
flowchart TD
  s1_1["1.1 Key scramble"]
  s1_2a["1.2a The starter"]
  s1_2b["1.2b Choir practice"]
  s1_3["1.3 First split"]
  s1_4["1.4 Official time"]
  s2_1["2.1 Crossing bells"]
  s2_2a["2.2a Low bridge"]
  s2_2b["2.2b Lunch break"]
  s2_3["2.3 Weight limit"]
  s2_4["2.4 Second split"]
  s3_1["3.1 Half a map"]
  s3_2a["3.2a A twin alone"]
  s3_2b["3.2b House numbers"]
  s3_3["3.3 The mirage"]
  s3_4["3.4 Third split"]
  s4_1["4.1 Booth row"]
  s4_2a["4.2a Developing"]
  s4_2b["4.2b Grievances"]
  s4_3["4.3 The group shot"]
  s4_4["4.4 The negative"]
  s5_1["5.1 Return lane"]
  s5_2a["5.2a Kitchen pass"]
  s5_2b["5.2b The tow"]
  s5_3["5.3 The photo line"]
  s5_4["5.4 The purse"]
  s5_4a["5.4a First out"]
  s5_4b["5.4b One vote each"]
  s5_4c["5.4c Hostile takeover"]
  s5_4d["5.4d Under review"]
  s5_4e["5.4e Dead heat"]
  subgraph D["If someone dies"]
    s5_9a(["5.9a Rule 41"])
    s5_9b(["5.9b The same price"])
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
  s2_1a["2.1a The wrong decade"]
  s1_4 --> s2_1
  s2_1 --> s2_1a
  s2_1a --> s2_3
  s3_1 --> s3_2b
  s4_4 --> s5_1
  s5_3 --> s5_4
```

## Chapter 1: On your marks

**1.1 Key scramble** · Reno
The keys fall into a wading pool of pudding. Mack dives in wearing his glasses. The twins have brought magnets.
- **Look for the longest key** *Lead* +1 → 1.2a
  - The bus opens before Mack surfaces.
- **Offer the choir a lift** *Pact* +1 → 1.2b
  - Thirty singers strain pudding through a scarf.

**1.2a The starter** · road
Your bus starts in reverse. The twins duck. A banner wraps around the rear wheels.
- **Back through the starting gate** *Lead* +1, *Fouls* −1 → 1.3
  - The judge checks his book. Direction unspecified.
- **Stop to untangle the banner** *Pact* +1, *Fouls* +1 → 1.3
  - The twins sign it as witnesses to your first offense.

**1.2b Choir practice** · road
Thirty singers board in order of height. The basses are still outside when the whistle goes.
- **Wait for the last bass** *Pact* +1 → 1.3
  - He knows a road the maps forgot.
- **Roll down the hill** *Lead* +1, *Fouls* +1 → 1.3
  - The basses catch up. The judge sees six open doors.

**1.3 First split** · road
The twins take opposite sides of a traffic circle. Mack starts a third lap to see which wins.
- **Count exits** *Lead* +1 → 1.4
  - The narrow one smells like freedom and diesel.
- **Ask a rival for directions** *Pact* +1 → 1.4
  - Eve points with her whole motorcycle.
- **Cut through the fountain** *Lead* +1, *Fouls* +1 → 1.4
  - The bus gets a wash and a warning.

**1.4 Official time** · Bus Barn
The timekeeper's watch has stopped in the pudding.
- **Offer your dashboard clock** *Lead* +1 → 2.1
  - It's fast enough to put you in front.
- **Agree to a restart** *Pact* +1, *Fouls* −1 → 2.1
  - Edie shakes your hand through the toll window.
- **Give the reserve runner a seat** *Anchor* +1 → 2.1
  - A woman with a baton climbs aboard. "I started the charity race in 1986. They moved the finish."

## Chapter 2: Parallel lines

**2.1 Crossing bells** · Sparks
A train approaches at walking speed. It stretches all the way to Tuesday.
- **Try the overpass** *Lead* +1 → 2.2a
  - Mack measures clearance in hats.
- **Negotiate with the engineer** *Pact* +1 → 2.2b
  - He leans down to hear your offer.
- **Look for the old course** (needs *Anchor* at least 1) *Anchor* +1 → 2.1a
  - The runner unfolds her map across the windshield.

**2.1a The wrong decade** · road
Her yellow map shows a footpath under the rails. The path is now a miniature golf course. Hole nine still has a faded ribbon tied to the windmill.
- **Ask the owner to honor the entry** *Lead* +1 → 2.3
  - He waives the greens fee and turns off the blades.
- **Take a penalty stroke** *Pact* +1 → 2.3
  - Mack puts the baton through a plastic whale. The runner applauds his stance.

**2.2a Low bridge** · road
The bus fits under the sign with a finger to spare. The rooftop loudspeaker doesn't.
- **Lose the loudspeaker** *Lead* +1, *Fouls* +1 → 2.3
  - It announces the bridge all the way down.
- **Borrow the twins' wrench** *Pact* +1 → 2.3
  - Mack returns it polished on his sleeve.

**2.2b Lunch break** · road
The engineer can uncouple two cars during lunch. He hasn't had lunch.
- **Trade him a song for sandwiches** *Pact* +1, +5 Hardtack → 2.3
  - He feeds the whole bus and opens a gap.
- **Use the golden ticket** −1 [Golden ticket], *Lead* +1 → 2.3
  - The crossing marshal waves you onto the ramp.

**2.3 Weight limit** · road
The scales allow one bus or exactly thirty sopranos. A marshal waits with a clipboard.
- **Unload the seats** *Lead* +1 → 2.4
  - The bus gains a very lively dance floor.
- **Carry the singers in shifts** *Pact* +1 → 2.4
  - The twins shuttle two tenors between them.
- **Request a rolling weigh in** (needs *Lead* at least 2) *Lead* +1 → 2.4
  - Your timing earns a clean green flag.

**2.4 Second split** · Rail Spur
A chalkboard lists the motorcycles first and the bus twice. One entry says BUS IN SPIRIT.
- **Demand a place for every rider** *Pact* +1, *Fouls* +1 → 3.1
  - The board runs out of chalk.
- **Take the earlier time** *Lead* +1 → 3.1
  - Mack tears off the stub before anybody blinks.

## Chapter 3: Salt and pepper

**3.1 Half a map** · Fernley
Wind tears the fair flyer in two. A twin catches the address. You have the opening hours.
- **Exchange halves** *Pact* +1 → 3.2a
  - Eve admits she's been following Edie since Reno.
- **Read the reflection in her visor** *Lead* +1 → 3.2b
  - The number looks like eighty eight either way.
- **Follow the old mile markers** (needs *Anchor* at least 2) Composure check: *Lead* +1 → 3.2a; otherwise *Fouls* +1 → 3.2b
  - Works: A yellow arrow under the salt points to the relay tent.
  - Fails: The arrow points straight into a mirror. Mack starts arguing with the other bus.

**3.2a A twin alone** · road
Eve parks beside the salt flats. "If she wins alone do I get anything for looking like her?"
- **Promise a share** *Pact* +1 → 3.3
  - She gives you her lucky glove.
- **Offer her a head start the wrong way** *Lead* +1, *Fouls* +1 → 3.3
  - She laughs and reports you anyway.

**3.2b House numbers** · road
Every mailbox on the frontage road says 88. Mack knocks on a scarecrow.
- **Check the zip codes** *Lead* +1 → 3.3
  - One mailbox smells of funnel cake.
- **Ask the farmer** *Pact* +1, *Fouls* −1 → 3.3
  - He draws a map on the bus in dust.

**3.3 The mirage** · road
The choir's escort has pulled over a reflection. Edie is losing air from her tire.
- **Lend her the pump** *Pact* +1 → 3.4
  - She returns it with a note for Eve.
- **Race the cooling pavement** *Lead* +1 → 3.4
  - The old tires hold their shape just long enough.
- **Draft behind the choir** (needs *Pact* at least 2) *Lead* +1 → 3.4
  - The director sets a brisk march tempo.

**3.4 Third split** · Salt Basin
Your sponsor offers cash to make the race look closer. Mack asks if he means emotionally.
- **Take a staged tumble** +$15, *Fouls* +1 → 4.1
  - The judges score it for artistic interference.
- **Pass the camera truck** *Lead* +1 → 4.1
  - The sponsor gets an exquisite picture of exhaust.

## Chapter 4: Four for a quarter

**4.1 Booth row** · Fallon
Two booths share a curtain. One takes portraits. One takes complaints.
- **Sit for a portrait** *Lead* +1 → 4.2a
  - A flash leaves Mack seeing tiny flags.
- **File a complaint** *Pact* +1 → 4.2b
  - The attendant stamps it BEFORE THE FACT.

**4.2a Developing** · road
Four pictures emerge. In the third Mack is holding up the rules backward.
- **Read the fine print in reverse** *Lead* +1 → 4.3
  - The winner must return a photo showing every team.
- **Show everyone the strip** *Pact* +1, *Fouls* +1 → 4.3
  - The queue invades the booth. A judge is flattened.

**4.2b Grievances** · road
The complaint clerk unfolds a photograph of the millionaire betting against the racers.
- **Get copies for every team** *Pact* +1 → 4.3
  - The clerk charges you one good insult.
- **Grab the first print** *Lead* +1, *Fouls* +1 → 4.3
  - It's still wet. Your fingerprints cover his horse.

**4.3 The group shot** · road
A sign drops. ALL TEAMS MUST APPEAR. The camera timer gives you eight seconds.
- **Use the bus mirrors** *Lead* +1 → 4.4
  - Both motorcycles fit in a single hubcap.
- **Make room on the bench** *Pact* +1 → 4.4
  - The basses hold the twins like accordions.
- **Let the director arrange it** (needs *Pact* at least 2) *Fouls* +1 → 4.4
  - He insists on a pyramid. The booth tips.

**4.4 The negative** · Fairground
A goat eats the corner of the print. You can still see one eye belonging to Mack.
- **Pay for a duplicate** *Lead* +1, −$10 → 5.1
  - The operator had one ready for the goat.
- **Nominate the goat as judge** *Pact* +1, *Fouls* +1 → 5.1
  - He eats the complaint form too.
- **Register the original finish time** (needs *Anchor* at least 2) *Anchor* +1, *Pact* +1 → 5.1
  - The timekeeper finds a ledger under his chair. He adds fifteen years and a six minute allowance for lunch.

## Chapter 5: Home stretch

**5.1 Return lane** · Silver Road
Only one lane leads home. Choir robes flutter out of a stalled sedan.
- **Take the signed detour** *Lead* +1 → 5.2a
  - It runs through the grandstand kitchen.
- **Hook up a tow rope** *Pact* +1 → 5.2b
  - The first note from the sedan rattles your fillings.

**5.2a Kitchen pass** · road
A cook holds a pie level with your windshield. "What's the password?"
- **Say delivery** *Lead* +1 → 5.3
  - She opens the loading bay with her elbow.
- **Offer to take pies back** *Pact* +1, +$15 → 5.3
  - A second tin holds your delivery fee.

**5.2b The tow** · road
A singer taps your window. "We're missing our last soprano." A high C comes from the roof.
- **Stop and lower the ladder** *Pact* +1 → 5.3
  - She descends holding a perfect pitch.
- **Keep rolling to the gate** *Lead* +1, *Fouls* +1 → 5.3
  - She conducts traffic with both shoes.

**5.3 The photo line** · road
The finish judge holds scissors. He intends to cut everyone except the winner out of the photo.
- **Link arms with the twins** *Pact* +1 → 5.4
  - The scissors hesitate.
- **Slide the print under the tape** *Lead* +1 → 5.4
  - The sensor lights up in your lane.
- **Demand instant replay** (needs *Lead* at least 2) *Fouls* −1 → 5.4
  - The goat is charged with one of your fouls.
- **Break the old ribbon together** (needs *Anchor* at least 3) *Lead* +1, *Pact* +1 → 5.4
  - She runs ten yards on her own. At the line she passes the baton to you. "You can walk your bit."

**5.4 The purse** · Grandstand
The millionaire opens his case. Every bill bears a picture of the bus. "Legal tender at all my establishments."
- **Cash out before the others** (needs *Lead* at least 7) → 5.4a
- **Call a drivers' vote** (needs *Pact* at least 7) → 5.4b
- **Buy the fair together** (needs *Lead* at least 4, *Pact* at least 4) → 5.4c
- **Submit the photo for review** If *Fouls* at least 5: → 5.4d; otherwise → 5.4e

## Endings

**5.4a First out** · road
You reach the cashier while the drawer still holds actual dollars. Mack buys the bus and a lifetime pass to the fair. Next year you drive the shuttle. You can take the entire route in reverse. **Ends the story.**

**5.4b One vote each** · road
Thirty singers vote to split the purse thirty four ways. The twins insist the bus deserves a share too. Its portion buys new brakes. The first time they work everybody applauds. **Ends the story.**

**5.4c Hostile takeover** · road
The concession owners accept the funny money for a controlling share. You elect the complaint clerk president. The first dividend is a quarter and a strip of pictures where nobody has been cut out. **Ends the story.**

**5.4d Under review** · road
The judges unroll a list of offenses down the grandstand stairs. The crowd starts chanting for an encore. You leave without prize money and with a firm offer from a demolition derby. **Ends the story.**

**5.4e Dead heat** · road
The judge measures the photo with a ruler. The reflection of a goat's nose is ahead by a fraction. The animal spends its winnings on the envelope. Eve and Edie finally agree about something. **Ends the story.**

## If someone dies

Anybody can die on the road, on any day, of an illness, hunger or an accident. Then this scene comes the next morning, and the story ends there. So it cannot say where it happens, what it was, or what came before.

**5.9a Rule 41** · road
Mack read every rule as an invitation. You go through the rule book, all of it, and at the back there's a new one, in pencil. *Rule 41. If one of us can't finish, the other one gets both halves of the sandwich.* You've worked out odds your whole life. You never worked out these. You make one sandwich, and you cut it in two. You sit beside his half until it's dark. Somebody else wins the race. **Ends the story.**

**5.9b The same price** · road
Mack finds the odds in your coat. You kept them for everything: rain, brakes, the twins. On the last page it says *Mack does something stupid. One sandwich to one.* And under that, *Mack gets us there anyway*, at the same price. He looks up the rule for what happens now. For once he does exactly what it says. He parks the bus, he hands in the key, and he signs his name. Then he signs yours. **Ends the story.**

## New things and pictures

| Item | Price | What it does | Looks like |
|---|---|---|---|
| [Golden ticket] | not sold | Redeem at the booth for a single express crossing | Hymn book |
