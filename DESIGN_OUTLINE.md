# Families & Relationships 2.0 — Deep System Design Outline

A comprehensive, deeply layered **Family, Romance, Friendship & Rivalry** system for *The Oregon Trail*—packed with **heartwarming highs, hilarious frontier comedy, gritty survival problems, and juicy soap-opera drama** at every stage of the 2,000-mile journey.

---

## 1. Core Meters: Bond, Tension & Attraction

Every pair of travelers tracks three evolving values behind the scenes:
- **Bond (0–100):** Trust, affection, shared survival, and loyalty.
- **Tension (0–100):** Grudges, jealousy, exhaustion, and unresolved arguments.
- **Spark / Romance (0–100):** Flirtation, chemistry, and romantic momentum (for non-bloodline pairs).

```mermaid
flowchart TD
    ST["Strangers"] -->|Small Talk / Help| ACQ["Trail Acquaintances"]
    ACQ -->|Shared Laughs| BUD["Campfire Buddies"]
    BUD -->|High Bond| BF["Best Friends"]
    BF -->|Crisis Sacrifice| FF["Ride-or-Die Found Family"]

    ACQ -->|High Spark / Flirting| CR["Awkward Crush"]
    CR -->|Confession Event| SW["Sweethearts"]
    SW -->|Trail Wedding Quest| SP["Devoted Spouses"]
    SP -->|High Tension / Scandal| STR["Strained Marriage"]
    STR -->|Heart-to-Heart| SP
    STR -->|Breaking Point| SEP["Estranged / Cold War"]

    ACQ -->|Friction / Pranks| ANN["Mildly Annoyed"]
    ANN -->|Unresolved Spats| RIV["Bitter Rivals"]
    RIV -->|Boiling Point| EN["Sworn Enemies (Brawl Risk)"]
    RIV -->|Shared Survival Crisis| ALLY["Unlikely Allies"]
```

---

## 2. Deep Layer-by-Layer Progression Tracks

### Track A: Romance & Marriage (*Strangers → Crush → Sweethearts → Spouses → Strained/Reconciled*)

#### Stage 1: Awkward Crush / Flirting
- **Good Parts:** Sweet nervous glances on the trail (**+1 Morale**), volunteering to take each other's watch shift, picking wildflowers by the wagon.
- **Funny Parts:**
  - *Terrible Frontier Pickup Lines:* A high-Flirtiness traveler tries to impress their crush while holding a dead squirrel or muddy boot—the whole party groans (**+1 Party Morale** from laughing at them, **-1 Composure** for the flirter).
  - *Trips Over an Ox:* Trying to look heroic while walking past their crush and face-planting straight into a mud puddle (**-1 Hygiene**, **+1 Morale** to crush).
- **Problems:** Distracted daydreaming leads to forgetting to grease a wheel or burning the evening hardtack (**-1 Stamina** or **-1 Food**).
- **Drama:** A *third* traveler notices the crush before the crush does—do they play matchmaker, tease them mercilessly, or get jealous because *they* liked them too?
- **Upgrade Trigger:** Reach **Spark 40+** and succeed (or hilariously stumble through) the **"Under the Stars Confession"** multi-choice event → upgrades to **Sweethearts**.

#### Stage 2: Sweethearts (Courting on the Trail)
- **Good Parts:** Strong daily **+2 Morale** glow, sharing coats in freezing rain (**+1 Health** protection), sneaking extra rations to each other, singing duets while walking.
- **Funny Parts:**
  - *The Annoyed Wagonmates:* The rest of the party gets sick of their mushy pet names ("Snookums of the Prairie") and stages a mock protest (**+1 Morale** to couple, **-1 Morale** to the third wheel unless bribed with Coffee!).
  - *Over-the-Top Carving:* Carves a giant heart into Chimney Rock with a spelling mistake in their sweetheart's name.
- **Problems:** Staying up too late stargazing leaves both exhausted for tomorrow's grueling pace (**-1 Stamina**); refusing to split up during camp chores slows down wagon repairs.
- **Drama:**
  - *Wandering Eyes (Flirtiness Trigger):* If one sweetheart has high **Flirtiness**, they get caught charming a fort shopkeeper or another party member—sparking a **Jealousy Confrontation** (Trust them / Confront them / Make them sleep under the wagon!).
  - *Love Triangle Ultimatum:* If two party members both have high Spark with the same person, they demand a choice at camp!
- **Upgrade Trigger:** Complete the 3-stage **Trail Wedding Quest** → upgrades to **Devoted Spouses**.

#### Stage 3: Devoted Spouses (Married)
- **Good Parts:** Unshakable partnership—tends each other's wounds when Health drops low (**+1 Health**), shares emotional burden during storms (**+2 Morale**), teamwork bonus when repairing/foraging together (**+Meat / +Stamina**).
- **Funny Parts:**
  - *The Snoring War:* One spouse snores like a stampeding bison inside the wagon—choose to *Kick them gently*, *Stuff cotton in your ears*, or *Banish them to sleep next to the oxen*!
  - *Backseat Wagon Driver:* Endless comedic debate over whether they missed a turn 40 miles back at Fort Kearny.
- **Problems:** Deep shared anxiety—when one spouse falls ill or injured (`Health <= 2`), the other loses **-1 to -2 Morale** worrying; if food is low, a loyal spouse secretly gives away their own portion (**-1 Stamina** to self, **+1 Health** to spouse).
- **Drama:**
  - *The Big Crossroads Fight:* Disagreement over pace, river crossings, or spending the last of the money at a fort. If Tension hits **60+**, the marriage drops to **Strained Marriage**.
  - *Widow/Widower Bereavement:* If a spouse dies, the survivor suffers a devastating mourning scene (**-3 Morale, -2 Stamina**) and may swear a grim vow to reach Oregon in their memory.

#### Stage 3B (Branch): Strained Marriage / Cold War
- **Problems:** Icy silence on the trail (**-1 Morale** to both, awkward mood for the whole party).
- **Funny Parts:** Passive-aggressive speech bubbles (*"Oh, I'm sure {CharacterName1} knows the way better than the actual map."*).
- **Drama:** **Make-or-Break Heart-to-Heart** event—spend an evening (or a gift like Coffee/Clothes) to forgive and **Reconcile** (returns to **Devoted Spouses** with **+3 Morale** relief!) OR let pride win and stay **Estranged** (**Rival-level** friction).

---

### Track B: Family Bloodlines (*Parent ↔ Child* & *Siblings*)

#### Parent ↔ Child
- **Good Parts:**
  - *Protective Shield:* Parent gives up their coat, medicine, or wagon seat so the Child stays healthy (**+1 Health / +1 Hygiene** to Child).
  - *Proud Moment:* When the Child succeeds at a `SkillCheck` (hunting, fishing, repairing), the Parent beams with pride (**+2 Morale** to both!).
- **Funny Parts:**
  - *"Are We There Yet?"* The Child asks for the 47th time if that hill is Oregon—choose to *Make up a wild tall tale* (**+1 Morale**), *Give them a chore to hush them* (**+1 Stamina**), or *Groan loudly*.
  - *Pocket Frog:* The Child tries to smuggle a muddy toad or stray skunk into the wagon as a "pet" (**-1 Hygiene**, **+2 Morale** if kept for a day!).
- **Problems:** Exhausting parental load (**-1 Stamina** on grueling days); overprotective parenting slows down foraging or causes panic (**-2 Morale**) whenever the Child gets even a minor scrape.
- **Drama:**
  - *Rebellious Streak:* The Child wants to be treated like an adult and volunteers for a dangerous river crossing or hunting task—Parent must choose **Let them prove themselves** (SkillCheck: huge **+Bond** & **+Morale** on success, **-Health** risk on fail) vs. **Forbid it** (safe, but **+Tension** & **-Morale**).
  - *Tragic Loss:* Unbearable grief (**-3 Morale, -2 Stamina**) if either parent or child dies on the trail.

#### Siblings
- **Good Parts:** Uncanny teamwork—flushing game together (**+Meat**), covering for each other's mistakes, instant morale bounce-back when one is sad (**+1 Morale**).
- **Funny Parts:**
  - *The Mud Prank War:* Escalating pranks (putting burrs in boots, hiding the other's hat, splashing mud at a river) — hilarious speech bubbles, **+2 Morale**, **-1 Hygiene**!
  - *"I'm Telling Ma!"* Even as grown adults on the frontier, they still tattle on each other to the party leader.
- **Problems:** Petty squabbles over who gets the dry blanket or bigger piece of jerky (**-1 Morale**); reckless sibling dares ("Bet you can't jump that creek!") risking a sprain (**-1 Health**).
- **Drama:**
  - *Old Family Secret:* An argument unearths a years-old grudge (who was the favorite, who lost the family heirloom)—choose to **Bury the Hatchet** (upgrades to **Unbreakable Siblings**) or **Hold the Grudge** (**+Tension**).

---

### Track C: Friendship & Found Family (*Acquaintances → Buddies → Best Friends → Found Family*)

#### Campfire Buddies → Best Friends
- **Good Parts:** Reliable trail support—splitting heavy packs (**+1 Stamina**), swapping stories around the fire (**+1 Morale**), watching each other's back during bandit/wolf encounters.
- **Funny Parts:**
  - *Disastrous Campfire Chef:* One friend insists on "inventing" a frontier stew with questionable herbs—the other bravely eats it to be polite (**-1 Health/Hygiene** or hilarious **+2 Morale** bonding over how awful it tasted!).
  - *Inside Jokes:* Random nonsense speech bubbles on the trail that only the two of them laugh at.
- **Problems:** *Solidarity Guilt*—refuses to let a friend suffer alone, taking **-1 Stamina** to carry their load when they're sick.
- **Drama:** *Caught in the Middle*—when two of their friends (or a friend and a spouse) fight, they're forced to pick a side or step in as **Peacemaker**!

#### Ride-or-Die Found Family (Max Bond)
- **Good Parts:** Ultimate trail synergy—auto-boosts **+2 Morale** during blizzards/breakdowns, never abandons each other, unlocks **"No One Left Behind"** heroic saves.
- **Drama:** If one dies, the survivor gets a poignant **Found Family Eulogy** scene (**-2 Morale**).

---

### Track D: Rivalry & Feud (*Mildly Annoyed → Bitter Rivals → Sworn Enemies OR Unlikely Allies*)

#### Stage 1: Mildly Annoyed → Bitter Rivals
- **Good Parts (The Silver Lining!):** **Spite-Powered Grit!** Refusing to look weak in front of their rival gives **+1 to +2 Stamina** and fuels **Rivalry Wagers** (hunting/foraging contests that haul in **+4 to +5 Meat** or **+Money**!).
- **Funny Parts:**
  - *Petty One-Upmanship:* One rival brags about lifting a wagon wheel, so the other tries to lift two and immediately pulls a muscle (**+1 Morale** to everyone watching, **-1 Stamina** to the show-off).
  - *Passive-Aggressive Compliments:* *"Impressive—you only dropped half the firewood this time, {CharacterName1}."*
- **Problems:** Constant friction (**-1 Morale** to both), refusing to share medicine or tools unless the leader intervenes.
- **Drama:**
  - *The Sabotage Accusation:* Supplies go missing or a wheel breaks, and one rival blames the other! Leader must investigate (**Wit SkillCheck**), **Take a Side**, or **Force Them to Fix It Together**.

#### Stage 2A: Sworn Enemies (High Tension 75+)
- **Drama & Danger:** **The Trailside Brawl!** Fists fly in the dirt (**-1 to -2 Health**, **-2 Hygiene**), risking an ultimatum where one threatens to leave the party unless calmed down!

#### Stage 2B: Unlikely Allies (Redemption Arc)
- **How It Triggers:** Surviving a major crisis together (low food, breakdown, or saving each other in a storm) unlocks **"Respect Earned"**—they still trade snarky banter, but now grant **+2 Stamina** AND **+1 Morale** with zero morale penalties!

---

## 3. Extra Personality Stats (5-Stat Character Sheet in Mod Studio)

| Stat (1–10) | High (7–10) Effects | Low (1–3) Effects |
| :--- | :--- | :--- |
| **Flirtiness** 💘 | Sparks fast crushes, charms fort NPCs for supplies/money, triggers **Jealousy** & **Too Flirty** comedy/drama | Oblivious to hints; immune to jealousy traps |
| **Loyalty** 🛡️ | Resists temptation, sacrifices own Stamina/Health for family, stronger devotion buffs | Tempted by drama; complains during ration cuts |
| **Temper** 🔥 | Escalates spats into feuds/brawls, unlocks high-reward **Rivalry Wagers** | **Peacemaker**—can defuse arguments between *other* travelers |
| **Nurturing** 🏡 | Faster wound/hygiene care for kids & spouses, unlocks **Passing the Torch** lessons | Tough-love discipline (+Stamina, -Morale) |
| **Mischief / Humor** 🃏 | Triggers pranks, terrible jokes, and tall tales (**+Morale**, occasional **-Hygiene** chaos!) | Serious & stoic (+Composure, groans at pranks) |

---

## 4. Funny Modern Events (1848 Meets Modern Comedy)

Optional **"Modern Humor Pack"** toggle in Mod Studio that mixes hilarious modern-relatable situations into frontier life:
- **The Wagon Thermostat War:** Endless heated debate over whether the canvas flap stays *open* (freezing!) or *shut* (stuffy!). Choose a side or compromise (**+Tension** or **+1 Morale**).
- **Who Ate My Labeled Jerky?!** Someone wrote their name on a strip of dried meat and it vanished—full crime-scene interrogation at camp (accuse the Rival, blame the Child, or confess!).
- **Ghosting Someone in a 10-Foot Wagon:** A traveler tries to give their crush/ex the silent treatment while sitting two feet apart for 14 miles (**funny speech bubbles**, **-1 Morale** or hilarious **+2 Morale** when they crack up).
- **Frontier "Influencer" Sketchbook:** A traveler refuses to let anyone eat dinner until they finish sketching the beans "for the journal" (**-1 Stamina** from waiting, **+2 Morale** when the sketch looks terrible).
- **Wagon Road Rage:** Yelling at a slow-moving ox or passing wagon ("Use your blinker—er, lantern!")—sparks either a bonding laugh (**+1 Morale**) or an awkward staredown.
- **Impromptu Frontier Therapy:** A low-Temper Peacemaker sits two feuding travelers on tree stumps and asks *"And how did that broken axle make you FEEL?"* (**-Tension**, **+1 Morale**).

---

## 5. "Spend the Night Together" System (Manual & Automatic Modes)

For **Sweethearts** and **Spouses** (configurable in Mod Studio as **Manual Choice**, **Automatic Roll**, or **Off**):

- **Manual Mode (Interactive Camp Choice):** At nightfall, choose the vibe:
  1. **Romantic Stargazing / Quiet Night** — high chance of a **Good** session.
  2. **Playful / Chaotic Night** — high chance of a **Funny** session.
  3. **Cozy Up in the Wagon** — balanced chance of **Good / Funny / Awkward**.
  4. **Just Sleep (We're Exhausted)** — safe **+1 Stamina**, no drama.
- **Automatic Mode:** Runs silently at night/dawn and rolls a **Good / Funny / Bad** outcome with morning speech bubbles and stat changes:
  - **Good Session (*Blissful Night*):** **+2 Morale**, **+1 Health**, **+Bond** (*"Best night's sleep on the whole trail..."*).
  - **Funny Session (*Blanket Thief / Creaky Wagon / Snoring Disaster*):** One steals all the quilts, or the wagon springs squeak so loudly the whole camp wakes up and makes awkward eye contact at breakfast (**+1 Morale** from laughing, **-1 Stamina** from no sleep, hilarious morning speech bubbles!).
  - **Bad / Awkward Session (*Cramped Elbow-to-the-Nose / Cold Feet*):** Someone accidentally elbows their partner in the ribs or kicks them out into the cold (**-1 Health** or **-1 Stamina**, **-1 Morale**, **+Tension**).

---

## 6. Interactive Co-Op Quests & All Side Activities

### Two-Person Co-Op Action Quests
- **Two-Person Hunting Expedition & Animal Ambush:** Two travelers head off the trail to hunt together—halfway through, one twists an ankle or gets charged by a **bear, cougar, or rattlesnake**! The partner must choose:
  - *Stand your ground & fend off the beast!* (**SkillCheck** — huge **+25 Bond**, **+5 Meat**, **+2 Morale** on success; **-2 Health** injury on fail!)
  - *Fire a warning shot & drag them back to the wagon* (costs **Ammo**, saves both, **+15 Bond**)
  - *Patch their wound on the spot* (costs **Medicine**, **+Health**, **+20 Bond**)
- **Midnight Breakdown Duo:** Two travelers stay up in the rain fixing a snapped axle together—bonding through misery (**+Bond**, **-1 Stamina**, **-1 Hygiene**).
- **Fort Shopping & Haggling Duo:** A high-Flirtiness or Wily traveler teams up with a partner to charm a shopkeeper for a discount or bonus supplies (**+Money / +Items**).

### Full Side-Activity Integration (All Game Journeys + Custom Activities)
Tying relationship perks, banter, and custom choices into **every** side activity across *The Oregon Trail*'s journeys, plus brand-new custom activities:

| Activity Type | Built-In Game Activities Enhanced | Brand-New Custom Activities Added |
| :--- | :--- | :--- |
| **Survival & Action** | **Hunting**, **Fishing**, **Rafting**, **River Crossings**, **Gold Panning (California Trail)** | **Two-Person Hunting Ambush & Rescue**, **Rivalry Hunting/Foraging Wager (SkillCheck)** |
| **Camp & Downtime** | **Broken-Down Days**, **Campfire Rest**, **Wagon Repairs** | **Spend the Night Together (Manual/Auto)**, **Heart-to-Heart Talk**, **Campfire Truth-or-Dare**, **Disastrous Frontier Cooking** |
| **Towns & Landmarks** | **Fort Trading / Shop**, **Waypoint Sightseeing** | **Fort Date / Shopping Spree**, **Carving Initials at Landmarks**, **Trailside Wedding Ceremony** |
| **Party & Drama** | **Daily Travel**, **Illness/Injury Care**, **Death / Gravestones** | **Gift Giving (Coffee/Clothes/Meat)**, **Peacemaker Intervention**, **Wagon Chores Showdown**, **Family Portrait / Journal** |

---

## 7. Multi-Stage Flagship Relationship Quests

1. **The Trail Wedding** *(Sweethearts → Spouses)*: Proposal under the stars → Party prepares feast/ring (`SkillCheck`) → Full trailside wedding ceremony!
2. **Too Flirty for Their Own Good** *(High Flirtiness)*: Wandering eyes & awkward flirting → Jealousy blowup or fort scandal → Trust test & resolution.
3. **Passing the Torch** *(Parent ↔ Child)*: 3 milestone lessons (Foraging → Navigation → Courage) culminating in a proud coming-of-age payoff.
4. **Burying the Hatchet** *(Rivals / Old Grudge)*: Blowup → Forced teamwork during a breakdown or animal ambush → Truce (**Unlikely Allies**) or **Sworn Enemies** brawl.

---

## 8. Phased Implementation Plan

1. **Phase 1 — Personality Stats, Modern Humor & "Spend the Night Together":** Add the 5 personality stat sliders (*Flirtiness, Loyalty, Temper, Nurturing, Mischief*), Backstory Hooks, the **Modern Humor Pack** toggle, and **Spend the Night Together (Manual / Automatic)** to Mod Studio and `E_StartDay.json`.
2. **Phase 2 — Co-Op Action Quests & Campfire Activities:** Add the **Two-Person Hunting Ambush & Rescue**, **Gift Giving**, **Heart-to-Heart**, **Peacemaker**, and **SkillCheck Wagers** (hooking both `E_StartDay.json` and `E_BrokenDownStartDay.json`).
3. **Phase 3 — Dynamic Progression & Multi-Stage Quests:** Track persistent Bond/Tension/Spark progression so relationships upgrade/downgrade mid-journey and unlock the 4 multi-stage quests (*Trail Wedding*, *Too Flirty*, *Passing the Torch*, *Burying the Hatchet*).
4. **Phase 4 — Live Relationship Dashboard:** Add a live side-panel in Mod Studio (via UE4SS) showing real-time **Bond/Tension/Spark meters**, current **Relationship Tiers**, and **Active Quest stages** as you travel!
