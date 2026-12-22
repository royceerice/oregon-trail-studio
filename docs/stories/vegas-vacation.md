# Vegas Vacation

A father takes his family to Las Vegas to renew his wedding vows, and the city takes the family apart one member at a time. Winning money is easy to want. Getting everyone back to one table is the real game.

How to read the scenes: [README.md](README.md#how-to-read-an-outline).

## Setup

| | |
|---|---|
| **When** | June 1997 |
| **Party** | Clark (leader): Banker, Optimistic, Heroic. Ellen: Missionary, Kind, Refined. Rusty: Adventurer, Wily, Funny. Audrey: Musician, Charming, Pessimistic |
| **Vehicle** | Family station wagon. Until cars exist: the sail wagon |
| **Start with** | $900, Foodstuffs, Clothes, Coffee |
| **Goal text** | Renew the vows. Bring everybody home. |
| **Final text** | Home. The lawn needs cutting, and nobody minds. |
| **What makes it different** | The party splits up and has to be found again. *Fever* pulls against *Together* |

## Remembered

| Name | What it does |
|---|---|
| *Together* | How much this still feels like a family. Decides the ending |
| *Fever* | Clark's gambling. At 3 he stops being able to walk past a table |
| *Leak* | 1 if the dam is dripping because of you. It reaches the chapel |
| *Rusty's streak* | How far Rusty's luck has gone. Pays out in cars |
| *Eddie's jar* | 1 if you lost Cousin Eddie's savings too |
| *Kind to a stranger* | 1 if you made room for the old man at the keno table |

## Missions

| Mission | Kind | Scenes | Done when |
|---|---|---|---|
| Get them there | Main | 1.1 to 1.3 | You reach the hotel |
| A nice family holiday | Main | 2.1 to 2.4 | You survive dinner at Eddie's |
| Alone day | Main | 3.1 to 3.5 | Everybody has gone their own way |
| Find everyone | Main | 4.1 to 4.4 | All four are back |
| The last two dollars | Main | 4.5, 4.6 | The keno numbers are drawn |
| Renew the vows | Main | 5.1 to 5.3 | You choose how to go home |
| Out of the dam | Side | 2.2a | You find daylight |
| Pay Eddie back | Side | 4.2, 5.2 | *Eddie's jar* is 0 |

## Route

| Chapter | From | To | Miles | Road looks like |
|---|---|---|---|---|
| 1 | Chicago | Prairie Diner | 100 | PrairiesFlat |
| 1 | Prairie Diner | Las Vegas Hotel | 100 | 40MileDesert |
| 2 | Las Vegas Hotel | Hoover Dam | 100 | GranitePass |
| 2 | Hoover Dam | Eddie's Place | 80 | Desert |
| 3 | Eddie's Place | Grand Casino | 100 | Desert |
| 3 | Grand Casino | The Mansion | 100 | Desert |
| 4 | The Mansion | Cheap Casino | 100 | 40MileDesert |
| 4 | Cheap Casino | Old Keno Hall | 100 | 40MileDesert |
| 5 | Old Keno Hall | Wedding Chapel | 80 | Desert |
| 5 | Wedding Chapel | Highway Motel | 80 | PrairiesDry |
| 5 | Highway Motel | Home | 120 | PrairiesFlat |

## Chapter 1: The Bonus

**1.1 Good news, everybody** · Chicago
Clark has a bonus, a map and a speech. The family is waiting for the word "beach".
- **Say it straight: Las Vegas.** Morale −1, *Together* +1
- **Call it a surprise.** Morale +1, *Together* −1
- **Promise everyone one wish.** −$80, *Together* +1

**1.2 The envelope** · Chicago
The holiday money goes in one envelope. Somebody has to hold it.
- **Ellen holds it.** *Together* +1, Composure +1
- **Clark holds it.** *Fever* +1
- **Split it four ways.** Morale +1, *Rusty's streak* +1

**1.3 Are we there yet** · Prairie Diner
Day three. Every song has been sung. The pie is good.
- **One more family game.** Attitude check: *Together* +1; otherwise Morale −1
- **Everybody gets pie.** −$20, Morale +1
- **Drive through the night.** 8 hours, Stamina −1

## Chapter 2: The Family Holiday

**2.1 Four tickets** · Las Vegas Hotel
A famous singer has sent tickets and a dress for Ellen. Nobody knows why.
- **Go, and be proud of her.** *Together* +1
- **Go, and sulk.** *Together* −1
- **Sell the tickets.** +$100, someone's Loyalty −1

**2.2 The dam tour** · Hoover Dam
The guide says to stay with the group and touch nothing. Clark has touched something.
- **Plug it with chewing gum.** Carpentry check: Morale +1; otherwise *Leak* = 1 → 2.2a
- **Tell the guide.** −$50, Composure +1
- **Look for another way out.** *Leak* = 1 → 2.2a

**2.2a Inside the wall** · road
Ladders, pipes and a door that only opens from the other side.
- **Climb toward the light.** `dam-maze` Wayfinding check: Morale +1; otherwise leader's Health −1, 4 hours
- **Wait for the next tour.** 6 hours, *Together* −1

**2.3 Cousin Eddie** · Eddie's Place
Eddie lives where the government used to test bombs. Dinner is ready. It is best not to ask.
- **Eat it all.** Health −1, Loyalty +1, *Together* +1
- **Say you ate already.** Wit check: nothing changes; otherwise Morale −1
- **Bring groceries.** −$30, Morale +1

**2.4 The fence at night** · Eddie's Place
Eddie points at a patch of dirt. "In case things go wrong," he says.
- **Thank him, and mean it.** Loyalty +1
- **Ask how much is in there.** *Fever* +1

## Chapter 3: Alone Day

**3.1 Everyone for themselves** · Eddie's Place
One day apart, says Ellen. Meet for dinner. Nobody writes down where.
- **Agree on a time and a place.** Ellen leaves, Rusty leaves, Audrey leaves, *Together* +1
- **Say have fun.** Ellen leaves, Rusty leaves, Audrey leaves

**3.2 The dealer** · Grand Casino
He knows Clark's name already. He seems to enjoy it.
- **Play one hand.** `blackjack` Luck 40%: +$50, *Fever* +1; otherwise −$50 or what you have, *Fever* +1
- **Win it all back.** `blackjack` Luck 25%: +$200, *Fever* +2; otherwise −$300 or what you have, *Fever* +2
- **Walk away.** (needs *Fever* below 3) Composure +1

**3.3 Meanwhile: the lucky jacket** · Grand Casino
Rusty has a borrowed name, a borrowed jacket and the best luck in Nevada.
- **Let it ride.** `slots` Luck 60%: *Rusty's streak* +2; otherwise *Rusty's streak* +1
- **Cash out.** +$150
- **Get noticed.** *Rusty's streak* +1, *Together* −1

**3.4 Meanwhile: backstage** · Grand Casino
Audrey's cousin Vicki has found her a job moving scenery for a stage show. She is good at it. She may not come back.
- **Call the hotel and leave a message.** *Together* +1
- **Stay for the late show.** Morale +1, *Together* −1

**3.5 Meanwhile: dinner for two** · The Mansion
The singer has cooked. He is kind, he listens, and he has a very large photograph of Ellen.
- **Talk about Clark all evening.** *Together* +1
- **Sing one song and go.** Morale +1
- **Ask for a ride to the hotel.** Attitude check: *Together* +1; otherwise 4 hours

## Chapter 4: The Last Two Dollars

**4.1 The empty account** · The Mansion
Clark has done the sum four times. It comes out the same.
- **Tell Ellen now.** *Together* +1, leader's Morale −1
- **One more casino.** *Fever* +1, *Together* −1

**4.2 Eddie to the rescue** · Cheap Casino
Eddie has dug up the jar. He puts it on the table and says family is family.
- **Give it back.** *Together* +1, *Fever* −1
- **Try the strangest games in town.** `odd-games` Luck 30%: +$150; otherwise *Eddie's jar* = 1, Morale −1
- **Spend it on dinner for everyone.** *Eddie's jar* = 1, Health +1

**4.3 Two children, one city** · Cheap Casino
Rusty is in a penthouse. Audrey is on a stage. Both say they are fine.
- **Say you were wrong.** Rusty returns, Audrey returns, *Together* +1
- **Order them into the car.** Rusty returns, Audrey returns, Attitude −1
- **Ask what they won.** Rusty returns, Audrey returns, *Fever* +1

**4.4 The singer's door** · Cheap Casino
Ellen is on the other side of it.
- **Say it plainly.** Ellen returns, *Together* +1
- **Sing it.** Attitude check: Ellen returns, *Together* +2; otherwise Ellen returns, Morale −1

**4.5 Keno** · Old Keno Hall
Two dollars left between four people. There is an old man at the table, alone.
- **Play the family's birthdays.** `keno` nothing changes
- **Ask him to join your family for the night.** *Kind to a stranger* = 1, Morale +1
- **Keep the two dollars.** *Fever* −1

**4.6 The numbers** · Old Keno Hall
The last ball drops. Clark's ticket is worth nothing. The old man starts to laugh.
- **Go to him.** If *Kind to a stranger* at least 1: +$2000, Morale +1; otherwise Morale −1
- **Go home.** *Together* +1

## Chapter 5: The Vows

**5.1 The chapel** · Wedding Chapel
Everybody is dressed. Nobody planned it, and it is nearly perfect. If the dam still drips, so does the ceiling.
- **Say the vows you wrote.** If *Leak* at least 1: −$50 or what you have, *Together* +1; otherwise *Together* +1, Morale +1
- **Make new ones up.** Wit check: *Together* +2; otherwise Morale +1

**5.2 What we owe** · Wedding Chapel
Eddie pretends not to look at your pocket.
- **Pay him back twice over.** −$500, *Eddie's jar* = 0, Loyalty +1
- **Pay him back.** −$100 or what you have, *Eddie's jar* = 0
- **Promise to visit.** If *Eddie's jar* at least 1: Loyalty −1, *Together* −1; otherwise Morale +1

**5.3 The way home** · Highway Motel
The road is empty and the light is good.
- **One car, everybody in it.** (needs *Together* at least 6) → 5.3a
- **One car each.** (needs *Rusty's streak* at least 2) → 5.3b
- **Just drive.** → 5.3c

## Endings

**5.3a One car** · road
They sing the whole way. It is terrible. It is the best holiday they have had. **Ends the story.**

**5.3b Four cars** · road
Four shiny cars in a row, one Griswold in each, all of them racing for the same driveway. **Ends the story.**

**5.3c Quiet car** · road
Somebody turns on the radio, and after a while somebody else turns it up. It is a start. **Ends the story.**

## Minigames

| Code | What it is | Kind |
|---|---|---|
| `blackjack` | Hit, stand or leave. The dealer comments on every loss | Table game made from scenes |
| `slots` | Pull again or cash out. Shared with Beavis and Butt-Head | Table game made from scenes |
| `keno` | Pick family numbers and watch them drawn | Table game made from scenes |
| `odd-games` | Guess the number, rock paper scissors, coin toss, all against a bored dealer | Table game made from scenes |
| `dam-maze` | Left, right, up or down for six turns, with a map you saw once | Table game made from scenes |

## New things and pictures

No new items needed. Later, for fun: [Casino chips], [Singer's dress], [Eddie's jar of cash].

Pictures: journey card, station wagon, the family of four, a desert trailer home, the dam, casino floor, keno hall, chapel, four cars.

Music: cheerful road song, casino noise, the singer's slow number for 3.5 and 4.4.

## Changed from the film

Written fresh, with no lines from the film. The celebrity is an invented singer with no name, because the film used a real person. Audrey's job is stagehand instead of dancer. Family names to change before sharing: the Griswolds are the Pruitts (Hal, Diane, Toby and Claire), and Cousin Eddie is Cousin Dwight.
