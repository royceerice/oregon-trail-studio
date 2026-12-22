# Fear and Loathing

Two men drive into the desert to write about a race, and nothing they see can be trusted. The player's real job is to come home with a story worth printing.

How to read the scenes: [README.md](README.md#how-to-read-an-outline).

## Setup

| | |
|---|---|
| **When** | March 1971 |
| **Party** | Duke (leader): Adventurer, Paranoid, Funny. Gonzo: Banker, Hedonist, Pugnacious |
| **Vehicle** | Red convertible. Until cars exist: the sail wagon, which needs no oxen |
| **Start with** | $300, Coffee, Water, Clothes |
| **Goal text** | Get the story. Get home. |
| **Final text** | Los Angeles. The engine ticks as it cools, and nobody asks where you have been. |
| **What makes it different** | *Haze*. The higher it is, the less the scenes can be believed |

## Remembered

| Name | What it does |
|---|---|
| *Haze* | 0 is clear, 4 and up is lost. Changes what people look like and how choices turn out |
| *Notes* | Usable pages for the article. Decides the ending |
| *Fast car* | 1 if the advance went into the engine |
| *Angry hotel* | Unpaid bills and broken rooms. Comes back in chapters 3 and 5 |
| *Loose end* | People who could talk to the police |

## Missions

| Mission | Kind | Scenes | Done when |
|---|---|---|---|
| Cover the race | Main | 1.1 to 2.3 | You reach the track |
| Get out of town | Main | 3.1 to 3.3 | You find the phone |
| Hide in plain sight | Main | 4.1 to 4.4 | You leave the convention |
| Bring home the article | Main | 5.1 to 5.3 | You type the last page |
| The passenger | Side | 1.3a | The hitchhiker leaves calmer than he came |
| Nina's portraits | Side | 4.2a | Nina gets home safe |
| Pay what you owe | Side | 3.1, 5.2 | *Angry hotel* is 0 |

## Route

| Chapter | From | To | Miles | Road looks like |
|---|---|---|---|---|
| 1 | Los Angeles | Barstow | 80 | PrairiesDry |
| 1 | Barstow | Dry Lake | 80 | Desert |
| 1 | Dry Lake | Las Vegas Strip | 80 | 40MileDesert |
| 2 | Las Vegas Strip | Desert Track | 80 | Desert |
| 2 | Desert Track | Big Top Casino | 80 | Desert |
| 3 | Big Top Casino | Baker | 100 | 40MileDesert |
| 3 | Baker | Roadside Phone | 60 | GreatBasinNorth |
| 4 | Roadside Phone | Pink Bird Hotel | 80 | 40MileDesert |
| 4 | Pink Bird Hotel | Convention Hall | 80 | Desert |
| 5 | Convention Hall | The Airstrip | 80 | Desert |
| 5 | The Airstrip | Last Motel | 80 | PrairiesDry |
| 5 | Last Motel | Home | 120 | PrairiesDry |

## Chapter 1: The Desert Road

**1.1 The assignment** · Los Angeles
A magazine will pay for a few pages about a desert race. The advance is already in your hand, and Gonzo is already spending it.
- **Tune the engine.** −$120, *Fast car* = 1
- **Fill the trunk.** −$120, +1 [Mystery case], *Haze* +1
- **Keep it for the hotel.** Morale −1

**1.2 The rental desk** · Los Angeles
The clerk wants a deposit, a signature and some eye contact.
- **Pay the deposit.** −$60
- **Talk fast.** Wit check: −$20; otherwise −$60, *Loose end* +1
- **Sign Gonzo's name.** *Loose end* +1, someone's Loyalty −1

**1.3 A thumb in the heat** · Barstow
A kid with a duffel bag is standing where nobody should be standing. He looks relieved. He should not.
- **Pick him up.** → 1.3a
- **Drive past.** Morale −1

**1.3a The passenger** · road
He has worked out that something is wrong. The next town is an hour off.
- **Explain everything.** *Loose end* +1, *Haze* +1
- **Turn on the radio and say nothing.** Composure check: *Notes* +1; otherwise *Loose end* +1
- **Buy him lunch and let him go.** −$10, Morale +1

**1.4 Something in the sky** · Dry Lake
The sky is full of wings. Gonzo says he sees nothing, and he is the one driving badly.
- **Pull over until it passes.** 4 hours, *Haze* −1
- **Drive through it.** If *Fast car* at least 1: *Haze* +1; otherwise vehicle −2, *Haze* +1
- **Write it all down.** *Notes* +1, *Haze* +1

## Chapter 2: The Race

**2.1 Check-in** · Las Vegas Strip
The line at the desk is long. The clerk's face keeps changing.
- **Hold it together.** Composure check: Morale +1; otherwise *Haze* +1, *Angry hotel* +1
- **Send Gonzo.** Luck 50%: nothing changes; otherwise *Angry hotel* +1
- **Tip the bellhop to do it.** −$20

**2.2 The press table** · Las Vegas Strip
Real reporters, real cameras. One photographer has been assigned to you and is taking it seriously.
- **Let him teach you the race.** *Notes* +1
- **Bluff.** Wit check: *Notes* +1, Morale +1; otherwise Morale −1
- **Fire him.** *Haze* +1, *Loose end* +1

**2.3 Dust** · Desert Track
The race starts. Within a minute nobody can see it, including the people running it.
- **Ride out into it.** `desert-race` Luck 50%: *Notes* +2; otherwise vehicle −2, *Notes* +1
- **Cover it from the beer tent.** −$10, *Notes* +1, *Haze* +1
- **Decide the race is not the story.** *Notes* +1, Attitude +1

**2.4 The Big Top** · Big Top Casino
A casino built like a circus, with people gambling under a trapeze. Gonzo has stopped moving.
- **Play the big wheel.** `wheel` Luck 40%: +$80; otherwise −$40
- **Get him out.** Composure check: *Haze* −1; otherwise *Angry hotel* +1
- **Watch, and write.** *Notes* +1, *Haze* +1

**2.5 The room** · Big Top Casino
You left Gonzo alone for one hour. The bathroom is flooded and the music is very loud.
- **Calm him down.** Attitude check: Loyalty +1; otherwise someone's Health −1, *Angry hotel* +1
- **Lock the door and type until morning.** *Notes* +1, *Angry hotel* +1, someone's Loyalty −1

## Chapter 3: The Getaway

**3.1 The bill** · Big Top Casino
Gonzo is gone. The bill is under the door, and it is longer than your article.
- **Pay it.** −$100, *Angry hotel* = 0
- **Walk out slowly.** `front-desk` Wit check: *Angry hotel* +1; otherwise −$50 or what you have, *Angry hotel* +2
- **Run.** *Angry hotel* +2, Stamina −1

**3.2 The patrolman** · Baker
Lights in the mirror. He walks up slowly, like a man who has all day.
- **Stop and be polite.** If *Loose end* at least 3: −$60 or what you have, Composure −1; otherwise Morale +1
- **Make him chase you first.** If *Fast car* at least 1: *Notes* +1, Morale +1; otherwise vehicle −2, −$80 or what you have
- **Tell him the truth.** Luck 50%: *Haze* −1; otherwise 6 hours

**3.3 One phone call** · Roadside Phone
Gonzo answers. He has a suite, a new job for you and a police convention to cover. It is back the way you came.
- **Turn around.** *Notes* +1
- **Sleep first.** 8 hours, *Haze* −2
- **Demand gas money.** Attitude check: +$60; otherwise someone's Loyalty −1

## Chapter 4: The Convention

**4.1 The suite** · Pink Bird Hotel
The room is perfect. It has perhaps one good day left.
- **Clean up and act like guests.** *Haze* −1, Hygiene +1
- **Order everything.** Health +1, *Angry hotel* +1

**4.2 Nina** · Pink Bird Hotel
Gonzo has invited a painter with a suitcase of portraits. He promised her a meeting with a star. There is no meeting.
- **Put it right.** → 4.2a
- **Let Gonzo handle it.** *Loose end* +2

**4.2a Nina's portraits** · road
She is not angry yet. She is far from home and out of money.
- **Pay for her bus.** −$40, Morale +1, *Loose end* −1
- **Buy a portrait.** −$20, +1 [Portrait]
- **Find her a room and a lie.** Wit check: *Loose end* −1; otherwise *Loose end* +1

**4.3 A room full of police** · Convention Hall
A thousand officers have come to hear about people like you. You are wearing name tags.
- **Take notes.** *Notes* +2
- **Ask a question from the floor.** Wit check: *Notes* +2, Morale +1; otherwise *Loose end* +1
- **Leave before the film.** *Haze* −1

**4.4 The missing day** · Convention Hall
You wake up in what used to be the suite. There is a tape recorder in your hand.
- **Play the tape.** *Notes* +2, Morale −1
- **Erase it.** *Loose end* = 0
- **Help the maid clean.** 4 hours, *Angry hotel* −1, Hygiene +1

## Chapter 5: The Way Home

**5.1 Late for the plane** · The Airstrip
Gonzo's plane is already rolling.
- **Drive onto the runway.** If *Fast car* at least 1: *Notes* +1, Loyalty +1; otherwise vehicle −3, *Loose end* +1
- **Let him miss it and drive home together.** Loyalty +1, *Haze* +1

**5.2 One last bill** · Last Motel
The manager has heard about you. Everyone has heard about you.
- **Settle up.** −$60 or what you have, *Angry hotel* = 0
- **Leave the case as payment.** −1 [Mystery case], *Angry hotel* = 0
- **Out the window.** If *Angry hotel* at least 4: *Loose end* +1, vehicle −2; otherwise vehicle −1

**5.3 The last page** · Last Motel
The typewriter is ready. It is almost dawn, and the page is empty.
- **Write what happened.** (needs *Notes* at least 6) → 5.3a
- **Write what it felt like.** (needs *Haze* at least 3) → 5.3b
- **Write anything and mail it.** → 5.3c

## Endings

**5.3a The real story** · road
You wrote down more than you remember. They print every word, and strangers argue about what it means. **Ends the story.**

**5.3b The strange story** · road
No editor could check one line of it. They print it anyway, and it is the one people remember. **Ends the story.**

**5.3c The wrong story** · road
Four pages about a race you barely saw. The check covers the gas. **Ends the story.**

## Minigames

| Code | What it is | Kind |
|---|---|---|
| `desert-race` | Pick a line through the dust three times. Each guess is a risk to the car and a chance for notes | Table game made from scenes |
| `wheel` | Big wheel: choose a number and a stake, spin again or walk away | Table game made from scenes |
| `front-desk` | Talk your way past the desk: three questions, and *Haze* removes the sensible answers | Table game made from scenes |

## New things and pictures

| Item | Price | What it does | Stand-in for now |
|---|---|---|---|
| [Mystery case] | not sold | Heavy, and useful as payment | Safe |
| [Portrait] | $20 | Nothing at all. Duke keeps it anyway | Guidebook |

Pictures: journey card, red convertible, Duke, Gonzo, desert highway, casino strip at night, circus casino, hotel suite clean, hotel suite ruined.

Music: loud and fast on the road, a slow late-night track in rooms, silence in 4.4.

## Changed from the film

Written fresh, with no lines from the film or the book. The young woman of the film is now Nina, an adult painter who can be helped. What is in the trunk is never listed. Names to change before sharing: Duke is Ray Holloway, Gonzo is Sal Medina.
