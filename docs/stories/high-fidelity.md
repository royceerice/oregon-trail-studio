# High Fidelity Mufflers

Your smoke belching truck plays a different chord in every gear. A washed-up promoter books the truck for a festival. He has no idea two musicians come with it.

[Reading guide](README.md#how-to-read-a-script) · Movie reference: *Cheech & Chong's Up in Smoke*. Original cast and dialogue.

## Setup

| | |
|---|---|
| **When** | June 1978 |
| **Party** | Sol (leader): Carpenter, Slack, Brilliant. Rudy: Farmer, Neat, Paranoid |
| **Vehicle** | A converted ice cream truck. Until then: the sail wagon |
| **Start with** | $420, 200 Hardtack, Coffee, 15 Toolbox (Sol's own), 3 Medicine, 6 Clothes, [Master reel] |
| **If someone dies** | Rudy → 5.9a, Sol → 5.9b |
| **Goal text** | Get the singing truck to the Pomona festival. |
| **Final text** | Breakfast Club. A spoon rings against a coffee cup. |

## People and how they talk

- Sol tunes by smell. Rudy gets very formal when high.
- Dot drives the festival tow truck and plays spoons with surgical precision.

## Remembered

| Name | What it does |
|---|---|
| *Groove* | Collect sounds for an original set |
| *Torque* | Keep enough parts to leave town |
| *Smoke* | At five the fire marshal shuts the stage |
| *Solo* | Get Dot her first paid session. Start in 1.4, follow up in 2.1 and 4.4, then collect the payoff in 5.3 |

## Missions

1. **An accidental booking** — Get the singing truck to the Pomona festival.
2. **The waterfront** — Find a bass note on the docks.
3. **The orchard sessions** — Choose which part of the truck can become an instrument.
4. **The back lot** — Pass the safety inspection before sundown.
5. **Encore in neutral** — Settle who gets top billing.

## Route

| Chapter | From | To | Miles | Road looks like |
|---|---|---|---|---|
| 1 | Venice | Machine Shop | 145 | PrairiesHills |
| 1 | Machine Shop | Long Beach | 100 | RiverValley |
| 2 | Long Beach | Pier Nine | 135 | PrairiesDry |
| 2 | Pier Nine | Seal Beach | 90 | RiverValley |
| 3 | Seal Beach | Orange Grove | 145 | PrairiesDry |
| 3 | Orange Grove | Anaheim | 100 | FoothillsForest |
| 4 | Anaheim | Back Lot | 135 | PrairiesDry |
| 4 | Back Lot | Pomona | 110 | PrairiesHills |
| 5 | Pomona | Sound Tent | 145 | PrairiesDry |
| 5 | Sound Tent | Bandstand | 100 | RiverValley |
| 5 | Bandstand | Breakfast Club | 155 | PrairiesHills |

## Playing notes

Groove is the set list. Torque measures mechanical reserves. Smoke threatens the solo at the last song. A session fee for Dot is a separate win even if the marshal calls off the concert. Road miles represent game pacing rather than highway distances.

## Story map

```mermaid
flowchart TD
  s1_1["1.1 First gear"]
  s1_2a["1.2a Requests"]
  s1_2b["1.2b The loose wrench"]
  s1_3["1.3 The audition"]
  s1_4["1.4 Load out"]
  s2_1["2.1 Low tide"]
  s2_2a["2.2a Echo chamber"]
  s2_2b["2.2b Shipshape"]
  s2_3["2.3 Parking ticket"]
  s2_4["2.4 Intermission"]
  s3_1["3.1 Windfalls"]
  s3_2a["3.2a The picker"]
  s3_2b["3.2b Weight reduction"]
  s3_3["3.3 The demo"]
  s3_4["3.4 Payment due"]
  s4_1["4.1 Stand ins"]
  s4_2a["4.2a Call and response"]
  s4_2b["4.2b Borrowed shine"]
  s4_3["4.3 Emissions"]
  s4_4["4.4 Fine print"]
  s5_1["5.1 Backstage"]
  s5_2a["5.2a The lyric"]
  s5_2b["5.2b The lesson"]
  s5_3["5.3 The plug"]
  s5_4["5.4 Festival lights"]
  s5_4a["5.4a Road music"]
  s5_4b["5.4b Quiet business"]
  s5_4c["5.4c Live transmission"]
  s5_4d["5.4d Foam party"]
  s5_4e["5.4e One hit"]
  subgraph D["If someone dies"]
    s5_9a(["5.9a A little flat"])
    s5_9b(["5.9b Ladies and gentlemen"])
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
  s2_1a["2.1a Cutlery test"]
  s1_4 --> s2_1
  s2_1 --> s2_1a
  s2_1a --> s2_3
  s3_1 --> s3_2b
  s4_4 --> s5_1
  s5_3 --> s5_4
```

## Chapter 1: An accidental booking

**1.1 First gear** · Venice
You wake to applause. Rudy's elbow has been resting on the horn through a very long red light.
- **Take a bow** *Groove* +1 → 1.2a
  - The crowd requests the left turn signal.
- **Check under the hood** *Torque* +1 → 1.2b
  - A wrench is keeping time against the fan housing.

**1.2a Requests** · road
A promoter shoves a contract through the window. The artist line says MISTER SOFT SERVE.
- **Sign as his manager** *Groove* +1 → 1.3
  - Rudy becomes director of cones.
- **Demand travel expenses** *Torque* +1, *Smoke* +1 → 1.3
  - You get a can of oil that smells like incense.

**1.2b The loose wrench** · road
A mechanic asks why the carburetor has a mustache. Rudy whispers that it's a disguise.
- **Trade it for a gasket** *Torque* +1 → 1.3
  - The mechanic mounts the mustache on his clock.
- **Tap out a rhythm** *Groove* +1, *Smoke* +1 → 1.3
  - The exhaust answers with a perfectly round cloud.

**1.3 The audition** · road
The promoter wants to hear your brakes. A bicycle bell rings behind you.
- **Invite the cyclist in** *Groove* +1 → 1.4
  - She plays a solo through the serving window.
- **Demonstrate the parking brake** *Torque* +1, *Smoke* −1 → 1.4
  - The truck stays put. This is new.
- **Sell him the sound of reverse** +$15, *Smoke* +1 → 1.4
  - He pays dearly for six seconds of gravel.

**1.4 Load out** · Machine Shop
Dot arrives with a tow hook and a tambourine. "Which end's the front?"
- **Let her inspect the axle** *Torque* +1 → 2.1
  - She finds a bearing you thought you'd eaten.
- **Start a convoy in second gear** *Groove* +1, *Smoke* +1 → 2.1
  - The smell reaches the pier first.
- **Put Dot on the union sheet** *Solo* +1 → 2.1
  - She crosses out DRIVER and prints MUSICIAN so hard it goes through six copies.

## Chapter 2: The waterfront

**2.1 Low tide** · Long Beach
A foghorn answers every time Rudy coughs. He removes his sunglasses in respect.
- **Record the conversation** *Groove* +1 → 2.2a
  - A gull supplies the profanity.
- **Look for marine parts** *Torque* +1 → 2.2b
  - The chandlery sells belts by the yard.
- **Take Dot to the hiring hall** (needs *Solo* at least 1) *Solo* +1 → 2.1a
  - Dot knocks twice on the door with the good spoons.

**2.1a Cutlery test** · road
A drummer in a narrow tie says spoons count as kitchen equipment. Dot empties his coffee into a plant and starts playing his cup. His foot gives him away.
- **Count the beats out loud** *Groove* +1 → 2.3
  - He comes in exactly on four with a stapler. The secretary gives Dot a provisional card.
- **Offer him the sugar bowl** *Torque* +1 → 2.3
  - He plays it upside down like a tiny steel drum. Dot lets him keep the spoon.

**2.2a Echo chamber** · road
Under the pier your voices come back older. "I sound like my landlord," says Sol.
- **Collect the rent in harmony** *Groove* +1 → 2.3
  - A fisherman joins in with exact change.
- **Clean the tape heads** *Torque* +1, *Smoke* −1 → 2.3
  - You find a little strand of seaweed playing bass.

**2.2b Shipshape** · road
The clerk offers a choice of fan belts or a ship's bell engraved LAST CHANCE.
- **Fit the wide belt** *Torque* +1 → 2.3
  - The alternator begins earning its keep.
- **Mount the bell** *Groove* +1, *Smoke* +1 → 2.3
  - The extra weight makes the tailpipe kiss the road.

**2.3 Parking ticket** · road
A harbor officer says amplified music requires a permit. Dot says the engine is entirely acoustic.
- **Demonstrate with spoons** *Groove* +1 → 2.4
  - He adds a very strict rim shot.
- **Ask for a push start** *Torque* +1 → 2.4
  - His squad car has rubber bumpers.
- **Play back the pier** (needs *Groove* at least 2) *Groove* +1 → 2.4
  - He recognizes his own whistle and asks for royalties.

**2.4 Intermission** · Pier Nine
A freezer full of orange bars begins to drip down the rear tire.
- **Sell floats** +$15, +5 Hardtack → 3.1
  - You make enough for dinner and keep the broken cones.
- **Fix the freezer first** *Torque* +1, *Smoke* +1 → 3.1
  - Cold returns in a blast of hot dust.

## Chapter 3: The orchard sessions

**3.1 Windfalls** · Seal Beach
Oranges hit the metal roof in a leisurely shuffle. Rudy parks beneath the busiest tree.
- **Open the ceiling vent** *Groove* +1 → 3.2a
  - One orange lands exactly on the snare.
- **Check the suspension** *Torque* +1 → 3.2b
  - Dot rigs a brace with a crate slat.
- **Check Dot's booking** (needs *Solo* at least 2) Composure check: *Groove* +1 → 3.2a; otherwise *Smoke* +1 → 3.2b
  - Works: Dot has a slot between the fruit pickers and a man who plays the saw.
  - Fails: The producer has booked her to set tables. Rudy requests a very loud demonstration.

**3.2a The picker** · road
A picker drops fruit according to a handwritten score. "This one's for the guys on ladders."
- **Give him a verse** *Groove* +1 → 3.3
  - The crew stomps on the downbeat.
- **Catch the heavy ones** *Torque* +1, *Smoke* −1 → 3.3
  - The roof slowly regains its old shape.

**3.2b Weight reduction** · road
Rudy wants to remove the passenger door. He draws up a formal eviction notice.
- **Remove the empty freezer instead** *Torque* +1 → 3.3
  - The springs make a grateful little hop.
- **Make a door harp** *Groove* +1, *Smoke* +1 → 3.3
  - It sings beautifully above forty and whistles blue below.

**3.3 The demo** · road
A producer offers a studio in the back of a fruit stand. His only tape contains his wedding.
- **Offer your master reel** −1 [Master reel], *Groove* +1 → 3.4
  - A perfect minute fills with oranges and spoons.
- **Record straight to his answering machine** *Torque* +1 → 3.4
  - You save a trip and a tank of gas.
- **Run the freezer as an amplifier** (needs *Torque* at least 2) *Smoke* +1 → 3.4
  - A fog rolls out smelling of creamsicles.

**3.4 Payment due** · Orange Grove
The producer wants half the band. "By weight," he adds when Dot steps forward.
- **Offer the percussion section** *Groove* +1 → 4.1
  - He gets a box of gravel with a handwritten thank you.
- **Read him the vehicle title** *Torque* +1, *Smoke* −1 → 4.1
  - He retreats at the word lien.

## Chapter 4: The back lot

**4.1 Stand ins** · Anaheim
Another ice cream truck waits outside the gate. It is cleaner, younger and already wearing your name.
- **Challenge it to a duet** *Groove* +1 → 4.2a
  - It only knows one song.
- **Compare inspection stickers** *Torque* +1 → 4.2b
  - Its certificate expires in five minutes.

**4.2a Call and response** · road
The trucks trade jingles. An ice cream line forms between them.
- **Sell the rhythm by the scoop** *Groove* +1, +5 Hardtack → 4.3
  - Someone tips a bag of pretzels.
- **Let the other truck overheat** *Torque* +1, *Smoke* +1 → 4.3
  - Its driver parks beside your intake.

**4.2b Borrowed shine** · road
The other driver produces a wrench. "Before we start fighting, which of us is leaking?"
- **Put paper under both engines** *Torque* +1, *Smoke* −1 → 4.3
  - One stain turns out to be fudge.
- **Sample the dripping** *Groove* +1 → 4.3
  - Rudy gets a hollow sound with a tin cup.

**4.3 Emissions** · road
The marshal holds up a white handkerchief. "Try to leave me a white corner."
- **Let Dot adjust the idle** *Torque* +1 → 4.4
  - The handkerchief comes away smelling faintly of mint.
- **Play the short version** *Groove* +1, *Smoke* +1 → 4.4
  - One loud chord leaves a perfect black circle.
- **Ask for the rolling test** (needs *Torque* at least 2) *Smoke* −1 → 4.4
  - The breeze does some of the work.

**4.4 Fine print** · Back Lot
The contract includes a replacement clause for any unreliable performer. The promoter points at you.
- **Claim mechanic status** *Torque* +1 → 5.1
  - He issues two backstage passes shaped like nuts.
- **Introduce the truck as your son** *Groove* +1, *Smoke* +1 → 5.1
  - He calls the union and lights a cigar.
- **Demand her own dressing room** (needs *Solo* at least 2) *Solo* +1, *Torque* +1 → 5.1
  - They give her the silverware drawer in the catering trailer. She hangs a star on it and invites the entire crew inside.

## Chapter 5: Encore in neutral

**5.1 Backstage** · Pomona
Dot polishes her spoons. Rudy hands you a resignation letter written on a napkin. "From driving. I want to sing."
- **Give him the opening line** *Groove* +1 → 5.2a
  - He hums until the paper vibrates.
- **Teach Dot the clutch** *Torque* +1 → 5.2b
  - The truck approves with a low purr.

**5.2a The lyric** · road
Rudy has written one hundred verses about a left shoe. You have ninety seconds.
- **Start at the breakup** *Groove* +1 → 5.3
  - The audience immediately understands the missing sock.
- **Cut to the walk home** *Torque* +1, *Smoke* −1 → 5.3
  - The engine gets a full minute to cool.

**5.2b The lesson** · road
Dot can shift with her elbow. Her hands are free for a considerably faster tempo.
- **Mark the good gears** *Torque* +1 → 5.3
  - She puts little stars beside two and four.
- **Try a double time chorus** *Groove* +1, *Smoke* +1 → 5.3
  - The oil light joins the light show.

**5.3 The plug** · road
The promoter unplugs the stage. "Let's hear what I paid for." Behind him a thousand people lean forward.
- **Start with the crowd clapping** *Groove* +1 → 5.4
  - The truck rocks without moving an inch.
- **Set the wheels on blocks** *Torque* +1 → 5.4
  - Dot tests each corner with a spoon.
- **Rev the opening chord** (needs *Groove* at least 2) *Smoke* +1 → 5.4
  - A pigeon disappears in the haze.
- **Present her first session fee** (needs *Solo* at least 3) *Groove* +1, *Torque* +1 → 5.4
  - She folds the bills lengthwise and tucks them in her sock. "I want to walk home on this."

**5.4 Festival lights** · Sound Tent
Rudy raises the microphone. Dot looks at your hand on the key. The truck shivers like a dog about to sing.
- **Lead the orchestra** (needs *Groove* at least 7) → 5.4a
- **Keep it in neutral** (needs *Torque* at least 7) → 5.4b
- **Play the whole route in five gears** (needs *Groove* at least 4, *Torque* at least 4) → 5.4c
- **Give the truck a solo** If *Smoke* at least 5: → 5.4d; otherwise → 5.4e

## Endings

**5.4a Road music** · road
You conduct a thousand sets of keys. Rudy sings about a shoe that outlived its owner. The truck sits in the middle of the stage with the lights on and the motor off. Nobody asks for a refund. **Ends the story.**

**5.4b Quiet business** · road
The motor idles so smoothly a mechanic in the front row proposes a partnership. By September your shop is open. Every repair includes a sound check and the right to refuse an encore. **Ends the story.**

**5.4c Live transmission** · road
First gear is Venice. By third the crowd can hear the orchard. Dot shifts into fifth and for one glorious bar all the sounds of the road agree. The record comes out with the grease stain printed on the sleeve. **Ends the story.**

**5.4d Foam party** · road
The marshal empties an extinguisher into the spotlight. Rudy bows in a white beard. The promoter takes back the fee but the crowd carries you to the breakfast club, truck and all. **Ends the story.**

**5.4e One hit** · road
The truck plays its little tune once. A boy near the fence asks for a lemon ice. You find one in a corner of the cooler, still solid. He gives you a dime. The first money you ever made playing music goes in the meter. **Ends the story.**

## If someone dies

Anybody can die on the road, on any day, of an illness, hunger or an accident. Then this scene comes the next morning, and the story ends there. So it cannot say where it happens, what it was, or what came before.

**5.9a A little flat** · road
The truck is quiet. You didn't know that it could be. You put your elbow on the horn, where his always went, and you hold it until a dog answers. Rudy would have said that the dog was a little flat. He would have said it very formally. So you tune the horn to the dog. It takes all day. You do it by smell, like always: oil, and vanilla, and his good jacket. **Ends the story.**

**5.9b Ladies and gentlemen** · road
Rudy puts on a tie. He makes the speech to the truck, because the truck knew you best. "Ladies and gentlemen," he says. "He could smell a loose bolt from across the street. And he never told me to stop singing." He can't go on after that. He turns the key. The engine catches, and it's in tune. It's perfectly in tune, and nobody will ever find out how you did it. He lets it play until the tank is dry. **Ends the story.**

## New things and pictures

| Item | Price | What it does | Looks like |
|---|---|---|---|
| [Master reel] | not sold | One clean minute of silence recorded at considerable expense | Hymn book |
