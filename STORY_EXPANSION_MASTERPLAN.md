# Story expansion master plan

**Decision for the next build** — Prove one consequential choice in [Next of Kin for Hire](docs/stories/next-of-kin.md) across a town arrival, native save, reload and ending. Use that result to set the scope of the other seventeen campaigns.

[Campaign briefs](#campaign-briefs) · [Flagship](#flagship) · [Shared systems](#shared-systems) · [Delivery order](#delivery-order) · [Claude handoff](#claude-handoff) · [Release checks](#release-checks)

## Baseline and ambitions

The [18 scripts](docs/stories/README.md) are the source for character voices, routes and existing decisions. At Codex commit 520a63a all 18 passed offline import and compilation. The newest eight share a five-chapter, 31-scene, 64-choice structure. Native behavior varies by build. A passing Studio simulation alone cannot certify a native feature. Everything below is proposed unless linked evidence says otherwise.

Use these as planning ranges for a full expansion. Count distinct authored scenes across all paths, including endings. A player should miss enough on one trip to be curious about a second. Keep smaller campaigns short when the premise depends on it.

| Per campaign | Full expansion ambition |
|---|---|
| Chapters, scenes, choices | 8–15, 100–200, 300–600 |
| Endings and secret storylines | 12–25 materially different resolutions, 3–8 hidden arcs |
| Places and encounters | 25–60 destinations or interiors, 40–100 conditional encounters |
| People and quests | 5–15 potential recruits across runs, 10–25 side quests |
| Inventory and persistent state | 20–50 distinctive items, 20–50 authored variables, subject to measured capacity |
| Activities | 5–12 minigames, including reusable formats with campaign rules |

Measure native party size, quest storage, choice limits, package size, travel days and load times before setting production budgets. Recruits can be alternates or temporary contacts. Avoid padding the totals with renamed copies.

## Flagship

**Next of Kin for Hire** asks when hired strangers start acting like family. Preserve Nell, Gus, Kit, Bo, Inez, the disputed RV and the five current resolutions. Extend the existing Tenant thread first.

1. **Casting office.** Assign cover roles, ages, an invented hometown and a shared memory. Give each adult a private goal, wage and line they refuse to cross. Let the player rehearse together, improvise or admit the arrangement. Track who actually heard each claim.
2. **Model village.** Keep scene 1.4's mailing-list decision. Give Bo a reliable address or keep him out of the sponsor's paperwork. The address can establish tenancy later and expose the cover now. Give the refusal path its own benefit.
3. **Cactus Court.** Preserve the 2.1 mailbox follow-up and 2.1a. Meet Inez, inspect the kitchen and compare records. If Bo is absent, offer a separate records request at a time cost. Never give him dialogue while away.
4. **County fair.** Split the team between the family relay and the advice tent. Pick who handles the microphone. An unrehearsed answer may contradict a previous statement. Kit can walk out over unpaid wages. Gus can repair the step or testify, with time for one.
5. **Border detour.** Offer an optional cross-border publicity trip or domestic tenants' meeting. Inspect documents and resolve inconsistencies through conversation, delay or withdrawal. The inspection asks about an earlier answer. A truthful disclosure can lose the prize and earn a witness.
6. **Breakdown.** Choose between paying wages, fixing the roof and hiring a mechanic. Test real cargo displacement. Upgrades include sleeping berths, a lockable drawer and a porch ramp. Each trades space, cost or time for an interaction.
7. **Sunset Park.** Return to a changed campsite. Use Bo's postmark at 4.4 or call another witness. A betrayed contact can recant. A repaired relationship produces a different statement from an uninterrupted friendship.
8. **Tucson.** Resolve the deed, wages, ownership and public exposure independently. Keep the 5.3 invitation. A crew can win the RV but split up, or lose the drawing and found a cooperative elsewhere. Show who kept a key six months later.

**First acceptance pair** — From identical starting conditions, run one route with 1.4 → mailbox → envelope → invitation and one without the mailing list. Record the Tenant values 1, 2 and 3 on the positive route. On the negative route the gated options remain unavailable. Reload after the mailbox and before the final decision. Compare item counts, town, relationships, eligibility and dialogue against uninterrupted play. Repeat with the family album spent and retained. Log any differences before adding new syntax.

## Shared systems

### People, memory and consequences

- Store directional friendship, attraction where appropriate, trust, respect, loyalty, resentment and jealousy. Store personal fear, stress, goals, secrets and boundaries separately. Record opinions between companions. Four travelers yield six pairs and twelve directions. A secret can have different witnesses and believers.
- Evaluate refusal, private spending, lying to protect a friend, romance, disclosure, desertion, sacrifice, return and antagonism against knowledge, motive and opportunity. Resolve ties consistently. Show a reason or a discoverable clue. Never charge money twice or strand the only route forward.
- Record who did what, where, who saw it and whether it was resolved. Schedule consequences by visit, story beat or elapsed time. Give each a stable ID, expiry, priority, fallback and consumed state. A later apology changes a reaction without erasing the event.
- Example journey through a side quest — repair a stranger's car, give money, offer a ride, ignore the driver, exploit them or delegate. A companion challenges the choice in chapter 2. The driver recognizes the party at a motel in 3. A relative offers or denies work in 5. The driver may testify in 7 and offer transport in 9. If unavailable, use a written record or an explicit missed opportunity. Resolve the relationship in the epilogue.
- Keep quest states for offered, active, delayed, completed, failed and abandoned. Give every mandatory objective a recovery route after loss of an item, NPC, vehicle or optional town. Track who knows a clue separately from whether it is true.

### Places, travel and persistent world

Build one reusable district first. Las Vegas can connect a hotel lobby, rooms, pool, garage, chapel, club, buffet, store, pawnshop, police desk, hospital, alleys, theaters, casinos and hidden service passages. Start with lobby, room and garage. Each place needs hours, employees, prices, stock, activities, missions, eligibility, repeat visits, exits and consequences. Use scene menus where interiors are unavailable.

Track business closures and ownership, police recognition, faction reputation, local news, traveling NPCs, prices, stock, weather, road closures, offscreen developments and rival objectives. Advance them once per time step. Revisit a town after a strike and show a changed shop, a changed conversation and an alternate way to buy necessities. Validate that no closure isolates an active party.

Separate the story clock from native travel days. A late bus can cost one connection without consuming a month of fiction. Budget native food, cash, repairs and rest independently. Test slow and fast routes. Vehicles need capacity, condition, fuel or equivalent, equipment, upgrades, repair and replacement. Explain the sail wagon fallback when a custom vehicle is unavailable.

Encounter pools should filter by location, party, time, weather, recent history and mode. Apply weights, cooldowns, exclusions and repeat limits. Preserve stock events. When a scene loses eligibility, defer it or offer a compatible substitute. Persist any already chosen event so reloads cannot reroll it.

### Activities

| Library | First playable interaction | Extensions |
|---|---|---|
| Gambling | Bet fictional chips, resolve a hand, cash out or leave | Blackjack, poker, roulette, slots, craps, horse racing and sports betting |
| Driving | Choose speed, route and fuel reserve at a checkpoint | Highway races, pursuits, parking, repairs and off-road navigation |
| Social | Present a claim, hear a challenge, spend trust or retreat | Persuasion, interrogation, bluffing, negotiation, dating, drinking contests and karaoke |
| Investigation | Inspect evidence, link clues and confront a contradiction | Timeline reconstruction, suspect identification, room searches and journal puzzles |
| Survival | Choose materials and time, risk tool wear, collect a result | Fishing, hunting, scavenging, cooking, crafting, injury treatment and shelter building |

Start with native choice pages. Prototype custom controls only after a full round works. Every game needs understandable stakes, a quit path, input alternatives, bounded losses, a result recorded once, and a fallback for missing custom UI. No required win can permanently block the main story.

### Modes and endings

| Mode | Rules |
|---|---|
| Story | Authored milestones, optional detours and the standard economy |
| What If | Start from a validated alternate decision with consistent memories |
| Sandbox | Explore repeatable places, allow a voluntary ending and suspend plot deadlines |
| Chaos | Increase surprise weights while preserving prerequisites and essential supplies |
| Realism | Tighten costs, recovery, weather, wear and deadlines within tested limits |
| Alternate Perspective | Change the lead, private knowledge, available actions and narration |
| New Game Plus | Carry selected unlocks into a fresh world. Reset consumed quests and debts |
| Director | Expose cast, seed, event frequency, difficulty and rule switches in a separate profile |

Resolve the main outcome from history, surviving participants, evidence and resources. Reserve the last choice for the remaining possible decisions. Compose individual futures, relationships, finances, legal outcomes, unresolved mysteries, careers, deaths or disappearances, affected towns, secret post-credit scenes and sequel hooks. Prefer a confirmed death over a career card. Never resurrect a missing character accidentally. Test two parties with the same main ending and different epilogues.

### Studio and storage

Build visual editors for characters and personalities, relationship networks and memories, quests and conditional dialogue, factions and reputation, currencies and shops, vehicles and upgrades, interiors and map links, encounters and world events, status effects, activities, story timelines, endings, artwork, music and campaign rules. Start with one loop an author can complete without code. Create an NPC, add a promise, gate a later scene, preview both outcomes, save, reopen and export.

Use stable campaign-local identifiers independent of labels. Proposed data includes actor, target, witnesses, fact or item, condition, effect, due time, once-only key and fallback. Put defaults and migration behavior in writing before changing serialization. Preview and compiler should use the same eligibility and effect rules. Preserve unknown fields on round trip or warn before saving. Flag orphan links, circular prerequisites, impossible deadlines, conflicting epilogues, text overflow and unsupported native effects with file and scene locations. Avoid silent substitutions.

## Campaign briefs

Numbers follow the [script index](docs/stories/README.md). Keep existing scripts playable while expansions develop. Each brief gives a decision to prototype, a delayed payoff and a test that distinguishes it from the others.

### 1. Fear and Loathing — File by sunrise

Choose between covering a race, chasing a hotel rumor and checking a source. Track intoxication, unreliable perceptions, expenses, missed deadlines and room damage. Keep a factual notebook beside subjective narration.

Compare a hallucinated witness with the desk register. Publish, retract or protect a source. An unpaid damage bill can cost a later interview.

**Acceptance test** — Replay the same lobby with different perceptions. Preserve one objective ledger and distinct reports.

### 2. Vegas Vacation — One wallet, four plans

Split family time among casino tables, pool, shows and a room upgrade. Protect a return fare or risk it. Track compulsive play, promises and marital strain independently of winnings.

A missed dinner changes who will cover a debt. A family member can set a spending limit or leave the table. Reunite with separate accounts of the day.

**Acceptance test** — Lose every optional bet and still reach a family decision. Verify the return fare and each absent traveler's balance.

### 3. Beavis and Butt-Head — The wrong contest

Let bad guesses and confidence interact. A television distraction changes the bus. Collect novelty prizes, stumble into a dam safety drill and mistake a warning for a challenge.

Combine two useless souvenirs into an accidental rescue. Fame can get the pair into a studio or land them with a repair bill.

**Acceptance test** — Prove that an apparent mistake can unlock a unique success and that a cautious route still finishes.

### 4. Salt and Silver — Case files

Research local legends, choose disguises, interview witnesses, test protective gear and hunt or spare a suspected creature. A recurring adversary alters evidence between towns.

A spared suspect can identify possession in a companion. Build the season finale from solved cases, surviving witnesses and the price of a cure.

**Acceptance test** — Run a mercy route, a mistaken accusation and a lost witness. No single missing hunter should block the finale.

### 5. The Last Full Tank — Who gets the last gallon

Salvage parts, fit armor or water storage, negotiate faction tolls and decide when to defend a convoy. Fuel, weight and road control change viable routes.

A rescued mechanic can reopen a settlement. Abandoning it lets a faction occupy the pass. Resolve who controls the supply network.

**Acceptance test** — Test an empty tank before a hostile checkpoint. Allow a tow, trade or on-foot fallback and persist the same upgrades after reload.

### 6. EuroTrip — Last train, wrong country

Plan alternate countries around passports, currency exchange, languages, hostels, nightlife and train connections. Meet a traveler who translates favors differently depending on trust.

A missed train opens a local festival and romance while closing an appointment. A borrowed ticket creates a later promise.

**Acceptance test** — Check currency rounding, refunded bookings, a lost passport and two different city orders with a valid reunion.

### 7. The Long Way North — Someone else's road

Choose a ride or walk. Shuffle compatible hitchhiking stories, recurring strangers, checkpoints and political developments. Pass the road to a second protagonist.

A warning left by one traveler changes a later driver's route. News can outlive its author. Resolve the border and the community separately.

**Acceptance test** — Repeat a seed after a handoff. World changes survive while private knowledge stays with the original traveler.

### 8. Blow — The cost of absence

Keep the fictionalized cast. Balance business promises, criminal reputation, household money, investigation pressure and family time. Resolve risky work through abstract decisions and consequences.

A partner can betray the lead. Prison changes the calendar, property and who answers a letter. Returning home is a playable chapter.

**Acceptance test** — Compare equal wealth with opposite trust histories. Test a long absence with no willing business partner.

### 9. Jay and Silent Bob — Last seats west

Alternate hitchhiking, odd vehicles, fan conventions and ridiculous favors. Track a recurring rival and use gestures as a second dialogue channel. Use invented performers for guest encounters.

A convention volunteer can vouch for the pair at a studio gate. A misunderstood gesture can start a fan campaign that complicates the premiere.

**Acceptance test** — Complete a route using gestures for every supported exchange, then compare the rival's account with the spoken route.

### 10. Harold & Kumar — One night only

Use an evening-to-dawn clock, hunger, career calls, restaurant alternatives, friendship and timed errands. Price each diversion in minutes and appetite.

Dinner early can save an interview and spoil the original quest. A favor can keep a kitchen open without reversing the clock.

**Acceptance test** — Compare arrival just before, at and after closing. Verify eating native rations does not silently resolve narrative hunger.

### 11. Next of Kin for Hire — Keys and witnesses

Build the [flagship sequence](#flagship) around fake identities, RV life, wage disputes, inspection and genuine affection. Let each adult decide when to drop the act.

Use Bo's mail, Inez's payments and Kit's contract as independent evidence. A family can survive losing the home.

**Acceptance test** — Run the acceptance pair above and compare cooperative ownership, public exposure and honest withdrawal.

### 12. This Side Uphill — A municipal emergency

Track confidence separately from practical sense. Trade delivery money for ridiculous inventions, elect a miniature mayor and build an emergency raft. Reward plausible accidents.

An early parking promise changes a festival demonstration. A terrible invention may save the model while a correct diagnosis loses the audience.

**Acceptance test** — Deliver intact and damaged globes with identical popularity. Each needs a different stage solution.

### 13. Lost Property at Noon — Who borrowed the parade

Connect fragmented memories, conflicting witnesses, the brass token and missing belongings on an investigation board. Allow several clue orders and distinguish public from private evidence.

Identify the missing paychecks without exposing a worker. A careless recording can turn a labor hearing into a spectacle. Let Ada challenge the reconstruction.

**Acceptance test** — Solve the case without the recording, then with the same facts obtained publicly. Compare consent, turnout and the broadcast.

### 14. Dead Air Buddies — A county on hold

Travel between temporary refuges under pursuit. Separate real sightings from paranoia. Test allies through favors, preserve the recording and negotiate who sings lead.

A station employee can be compromised. A coach, a driver or the night shift can corroborate the disputed auction. Friendship changes whether a live duet survives a failure.

**Acceptance test** — Lose the demo disc and reach a defensible broadcast. Verify the pursuer cannot appear at two refuges in the same time slot.

### 15. Photo Finish — Everybody in frame

Upgrade scripted standings into timed team checkpoints. Give the twins and choir independent travel costs. Offer shortcuts, sabotage, alliances, fictional wagers and vehicle swaps.

A delayed rival may be missing from the required group photo. Winning on time can fail review. Let a rival arrive first while the player helps the old relay runner.

**Acceptance test** — Wait for a full leg and confirm rival movement, then reload at a tie. Resolve penalties, photo eligibility and payouts once.

### 16. High Fidelity Mufflers — Five gears, one set

Build music from road noises, altered truck parts and bandmates. Balance roadside gigs, eccentric audiences, smoke, repair costs and Dot's first paid session.

A discarded door removes a musical part but improves mileage. Play the festival with an unreliable engine, a crowd rhythm section or an acoustic solo.

**Acceptance test** — Remove a recorded instrument before the show. The arrangement and credits must reflect what survived.

### 17. Rush Copy — Whose film is it

Race a campus deadline with stops for parties, hitchhiking, repairs, interviews and a childcare vote. Maintain separate custody histories for the roast and documentary. Let a friend reveal a private edit.

A rushed submission can erase a parent from the credits. A delay can secure an evening program. Decide whether to show both films, use a live feed or give the parents control.

**Acceptance test** — Swap the labels twice, lose the spare deck and verify the projected content, permissions and jury response.

### 18. Please Hold for Earth — A voice of her own

Explore alien abilities through borrowed sounds, signal puzzles, disguises, sightings and a restricted listening facility. Distinguish company tracking from a government investigation.

A scientific discovery can expose Pipette. Tuesday callers can offer another home. First contact should respect her choice to decline a rescue.

**Acceptance test** — Reach the dishes without the calling card. A muted channel stays private after reload and the passenger can refuse the transfer.

## Delivery order

| Phase | Deliverable | Exit condition |
|---|---|---|
| 0. Baseline | Reconcile branches, record supported fields, import all drafts and archive a reproducible lab checkpoint locally | Clean compile and an agreed compatibility table |
| 1. Flagship | Mailbox, inspection, one district, a changed revisit and a conditional epilogue | Both flagship paths survive native reload and a second visit |
| 2. Authoring | Visual quest, memory, dialogue and consequence editors with inline validation | Another author builds the equivalent chain without editing code |
| 3. Time and evidence | Lost Property, Harold & Kumar, Rush Copy and Dead Air Buddies | Time boundaries, evidence custody and absent witnesses pass |
| 4. Social and activities | Vegas Vacation, Fear and Loathing, EuroTrip, Jay and Silent Bob, Beavis and Butt-Head and This Side Uphill | Shared activities support retreat, settlement, alternate dialogue and replay |
| 5. Travel and persistence | Photo Finish, The Last Full Tank, The Long Way North and High Fidelity Mufflers | Rival clocks, repairs, protagonist changes and performances persist |
| 6. Long arcs | Salt and Silver, Blow and Please Hold for Earth | Cases, long absences and consent resolve consistently |
| 7. Modes and release | Add modes incrementally across proven campaigns, profile unlocks and optional follow-ups | Per-mode save tests, asset review and release checks pass |

Each phase starts with one short playable route. Expand it only when its signature test passes. Keep unsupported mechanics optional and label the fallback in the Studio.

## Claude handoff

Suggested ownership for parallel work. Coordinate in [CLAUDE_PROGRESS.md](CLAUDE_PROGRESS.md) before touching shared files.

**Claude — next task on claude/native-trails**

1. Fetch both feature branches and develop. Reconcile the latest food, equipment and importer work with the expanded 18-script index in an integration branch. At planning time Claude tip 1d36b6e and Codex tip 520a63a differ on the index and importer tests. Preserve the additional scripts, coverage checks, and Claude's supply fixes. Run the full test suite below.
2. Import the unexpanded flagship in a disposable lab. Inventory what is actually compiled and saved for Tenant, party, items, money, town and current scene. Record the first mismatching checkpoint, if any. Check whether town-bound scenes queue safely when the wagon travels fast.
3. Own native roads, pins, scenery, vehicle presentation, artwork, music packaging, native menus and minigames, compiler and engine limits. Prototype the three-place district with existing UI first. Report whether each addition is native, preview-only, emulated or blocked.
4. Post the build commit, lab command, save indices, visible results, limits and proposed interface in the progress log. Keep raw saves, binaries and captures local. Agree on the smallest shared format before compiler or serialization changes.

**Codex — next task on codex/relationships**

Write the flagship positive and negative fixtures, extend the family and witness logic, and author the inspection and alternate evidence path. Own scripts, quest states, companion decisions, dynamic encounters, delayed consequences, balance, Story map behavior and replay assertions. Compare Studio decisions with Claude's native traces. Expand the remaining stories in the order above.

**Shared boundary** — One owner per change to story-import.mjs, campaign-story.mjs, public/scene-rules.mjs, the index and shared tests. Describe the proposed fields, default values, save migration, unsupported cases and example trace first. Pair each new editor feature with a compiler fixture and one old-script regression. Target develop for reviewed integration. Record branch, commit, affected files, checks and next owner at each handoff.

## Release checks

- **Offline** — Run `node work/story-import-test.mjs` and `node work/replay-report-test.mjs` from the repository root with the extracted cache installed. Preserve invalid-input tests. Measure reachable scenes, options, success and failure outcomes, endings, seeded replay and recovery paths. Add directed tests for rare gates instead of relying solely on random plays.
- **Studio** — Import, inspect warnings, change an item and a condition, play both routes, save, reopen and compare exported state. Check graph links, long labels, scrolling, focus, Back and controller navigation. Verify a second import leaves the original untouched.
- **Native lab** — Use the isolated offscreen renderer, -nosound and verified per-process mute. Use work/replay.ps1 with a matching disposable pack and campaign-expect file. Select a checkpoint with -Checkpoint and one-based -SaveIndex. Keep normal wear, weather and stock encounters. Use -Repack only for the explicit inventory path. No forced event completion. See the [replay instructions](CLAUDE_PROGRESS.md).
- **Continuity** — Save before and after spending an item, a party departure, a delayed consequence and an arrival. Reload twice. Compare inventory totals and positions, actual purchases and cash, party, memory, clock, cooldowns, road, active objective and final eligibility. Verify the victory screen and completed profile separately from the arrival event.
- **Compatibility** — Confirm stock locations, routes, encounters, stores and existing test saves still work. Never override GameDB.json. Preserve all 20 universal event tags when touching E_StartDay.json. Register strings in ST_Events.csv. Keep original art and licensed assets separate from test material.
- **Evidence** — For each campaign record tested commit, mode, route, seed or checkpoint, expected and observed outcome, save comparison and outstanding gaps. Mark each stage separately as draft, imported, compiled, simulated, rendered, native travel, reload verified or completed. A blocked stage remains open.
