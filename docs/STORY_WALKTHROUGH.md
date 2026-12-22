# Idea: a walkthrough for making your own story

Written 2026-12-22 from the owner's request: something that walks a person through creating their own story, its actions, and which pictures and things are where on the screen.

**This is an idea, not a feature. Nothing in it has been built yet.** It belongs to step 7 (story kits) of the [game plan](GAMEPLAN.md), but its first version needs only what the Studio can already do.

## In short

The Studio gets a new button, **Walk me through a story**. It asks one small question at a time. Next to the question is the game's own screen, which changes while you answer. Click something on that screen to change it.

- **You can play it early.** After the first four steps there is a scene to click through. Every later step makes it better.
- **Every question already has an answer.** You can press Next all the way and still get a working story.
- **It is a normal story.** The walkthrough fills in the same campaign that the full editor shows. You can leave it at any step, go on in the editor, and come back.
- **It only offers what works.** What the game cannot do yet is not shown as a button.

## What it looks like

```text
+--------------------------------------------------------------------------+
|  THE BELL                                  step 4 of 10     Save  Close  |
+----------------------------+---------------------------------------------+
|  Your first scene          |  +---------------------------------------+  |
|                            |  |           A NEW DAY       88 lb   $40 |  |
|  What does the player      |  +---------------------------------------+  |
|  read?                     |  | A man sits down at your fire. He      |  |
|  [ A man sits down at    ] |  | looks at the shape under the blanket. |  |
|  [ your fire. ...        ] |  | "What is that?"                       |  |
|                            |  |                                       |  |
|  What can they answer?     |  |       (your town, your weather)       |  |
|  [ "A cheese."           ] |  +---------------------------------------+  |
|  [ Pour him a coffee.    ] |  | [ "A cheese." ]  [ Pour him a coffee ]|  |
|  + another answer          |  +---------------------------------------+  |
|                            |                                             |
|  Tip: two or three short   |  Click a part of the screen to change it.   |
|  answers work best.        |                                             |
|  < Back            Next >  |  Play from here                             |
+----------------------------+---------------------------------------------+
```

## The steps

One example runs through all of them: **The Bell**. Tom and Ada carry a stolen church bell home across the desert, and everybody they meet asks what is under the blanket.

| Step | It asks | The Bell | Behind it today |
|---|---|---|---|
| 1. The idea | Who, where to, and what goes wrong? Start empty, from a small example, or from one of the ten [story scripts](stories/README.md) | Two people, a stolen bell, a long way home | New campaign, Story from a script |
| 2. The people | One to four travelers: name, man or woman, job, two traits | Tom, a carpenter. Ada, a banker | Party |
| 3. The road | Start, stops, finish. What does each place look like? Pick from pictures | Dry Creek, Halfway, Home. Two desert roads | Journey flow, the picture list of towns and roads |
| 4. The first scene | What does the player read? What can they answer? | The man at the fire | Story map |
| 5. The screen | [What is where?](#the-screen-what-goes-where) | The man on the left, the fire beside him, mist | Partly. See below |
| 6. The actions | [What does each answer do?](#the-actions-what-a-choice-does) | A coffee costs 1 Coffee, and he becomes a friend | "What it does" at each choice |
| 7. What comes next | Where does each answer lead? Draw a line to the next scene, or make a new one there | "A cheese." leads to the sheriff, the coffee leads to a shortcut | Story map |
| 8. Your own things | Name, picture, price, what happens when it is used | The bell, with your own picture | Items of this story |
| 9. The cover | Title, picture, one line that makes people want to play | A blanket with something round under it | Journey card |
| 10. Try it | Play it here, then see it drawn by the real game (5 to 15 minutes, on a PC with the lab), then put it in your game | | ▶ Play, Render in game, Build & Install |

Steps 4 to 7 repeat for every scene. After the first time through, the walkthrough asks: *another scene, or an ending?*

**The smallest finished story** is two scenes and one ending. The walkthrough offers that first, so everybody finishes something early.

## The screen: what goes where

This is how a story page of the game is laid out, drawn after pictures from the lab. No page of ours shows all of it yet.

```text
+------+-------------------------------------------------------------------+
| ESC  |             A NEW DAY · June 4            food    money    (1)    |
+------+-------------------------------------------------------------------+
|  +------+  The text starts here, at the top left,        Morale -2       |
|  | face |  and moves right to make room for a face.      +1 Coffee   (4) |
|  | Name |  (2)                                                           |
|  +------+                                    (5)  sky and weather        |
|    (3)                                                                   |
|  (6)  trees, hills, houses                                               |
|                                                                          |
|     [thing] (8)    [person] (7)  [person]      oxen === wagon            |
+--------------------------------------------------------------------------+
|  [ answer 1 ]          [ answer 2 ]          [ answer 3 ]            (9) |
|  [ answer 4 ]                                                            |
+--------------------------------------------------------------------------+
```

- **Works today:** the Studio can do it, and it was seen in the game.
- **The game can:** the game does it in its own events. Our stories cannot yet.
- **Not known:** nobody has found out.

| | Part | What you would choose | Where it can go | Now |
|---|---|---|---|---|
| 1 | Top bar | Nothing. The game shows the date, food and money | Fixed | Works today |
| 2 | Text | The words. Up to about 480 letters is a good length | Fixed | Works today |
| 3 | A face with a name | Who is speaking: a traveler, or somebody they meet | Fixed, left of the text | The game can. The family pages already use it, seen in the game |
| 4 | What changed | Nothing. It comes from the answer the player picked | Fixed | Works today |
| 5 | Sky and weather | 10 kinds, such as mist, snow or a thunderstorm | The whole sky, for about a day | Works today |
| 6 | Background | 61 looks for towns, 37 for roads, each with a picture | The whole screen. It belongs to the town or road, not to one scene | Works today |
| 7 | People and animals | 123 figures, from a banker to a bison | On named spots | The game can |
| 8 | Things | Campfire, camp, a standing wagon and about 50 more | On named spots | The game can |
| | The vehicle | One of the game's wagons. A car or a bus is step 5 of the game plan | Fixed, on the road | Works today |
| 9 | Answers | Up to four | Fixed: three in a row, filled in order | Works today |
| | Speech bubbles | Who says it, and how: normal, thinking, angry | At the speaker | The game can |
| | Movement | Walk to a spot, rest, hand something over, cough, play an instrument | From spot to spot | The game can |
| | Camera | Near, far, a slow move, a shake, fade to black | The whole screen | The game can |
| | Music and sounds | From the game's own | | The game can |

### Spots, not free places

The game does not say "put him 300 dots from the left". It has **named spots**, such as `Default_NPC`, `NPC2` to `NPC4`, `Party_01` to `Party_04`, and `OffscreenRight` for people who come and go. So in the walkthrough you would drag a person onto the picture, and they snap to the nearest spot.

Two things have to be found out in the lab first:

1. **Where the spots are.** Their places are not in the event files or the database. One run that puts a person on each of the general spots and takes a picture answers it.
2. **Whether they work on our pages.** Our scenes play in the morning event. That event uses speech bubbles in the original game, but never brings in a person or a thing.

Until then the walkthrough leaves out people and things. Whether something can stand at any place you like is **not known**.

### Your own pictures

| Where | Size | Now |
|---|---|---|
| Cover of the story in the journey menu | 839 × 839 | Works today |
| Background of the travel map | 1024 × 668 | Works today |
| Pins of the towns on that map. **These can be dragged to any place** | up to 256 | Works today |
| Items | Depends on how much room the item takes | Works today |
| A face beside the text | | The game keeps faces in a table we could add to. Not tried |
| A person or a thing in the scene | | The same. Walking needs a whole sheet of small pictures, so standing still comes first |
| Background of a town | | Marked "later" in the game plan |
| A picture in the middle of a page | | The game's pages have no place for one. A thing standing in the scene could take that part |

When a story still misses a picture, the walkthrough shows a gray box with its size, and lists it at the end.

## The actions: what a choice does

There are two kinds of action, and the walkthrough asks for them separately.

### What changes

You put a sentence together from boxes. The Studio can do all of this today. All of it was seen in the game, except repairing the wagon, which was only tested outside it.

> When the player picks **Pour him a coffee**, then **take 1 Coffee** and **remember "the man is a friend"**.
> Only if they **have at least 1 Coffee**.
> It works **always**.

| Box | You can pick |
|---|---|
| then … | Money, an item, health or mood or a skill, time passes, the wagon is damaged or repaired, somebody leaves, somebody comes back, remember something |
| only if … | They have the money, the item, the skill, enough people, or the story remembers something |
| it works … | Always, by luck ("30 in 100"), by a skill, or depending on something. Then the walkthrough also asks what happens if it does not |

### What you see

A short list of stage directions, played from top to bottom. This part has to be built (see the order below).

> 1. **The man** walks in **from the left** to **the fire**.
> 2. **The man** says "Cold night." *(speech bubble)*
> 3. **The page opens.**
> 4. After **Pour him a coffee**: **Ada** hands something over.

## What it watches for

The walkthrough checks these by itself and says what to do about it, in one sentence:

- **There is no ending,** or a scene that nothing leads to.
- **The road is too short.** The game plays one scene each morning. Give about 40 miles to each scene, so four scenes and an ending need 200 miles.
- **A road is too short for its look.** Under about 80 miles the player may never see it.
- **There is not enough food.** Everybody eats 4 pounds a day. At the normal pace the 200 miles of The Bell are about 11 days, so Tom and Ada need 88 pounds.
- **There are no tools and no medicine.** On a long road the wagon breaks and people fall ill.
- **An important thing can be lost.** When the wagon is full, a gift can be left behind. So it offers: "Shall the story also remember that they got it?"
- **Somebody may have died.** A story does not notice that yet. It warns when a scene cannot do without one person.

## The order to build it

| | What | Done when |
|---|---|---|
| **A** | The walkthrough itself, around the editors that exist. Only things marked "works today" | Somebody who has never used the Studio makes a story with two scenes and an ending without help, and it passes the Studio's check |
| **B** | A face with a name beside the text | A page of a story shows the right face in the lab |
| **C** | The spot test, then people, things and speech bubbles on spots | A person stands by a fire on a story page in the lab, where the Studio showed them |
| **D** | Movement, camera, music | Somebody walks in, speaks, and leaves again in the lab |
| **E** | Your own faces, then your own standing figures and things | The owner's picture is on a story page in the lab |

A comes first because it needs no new knowledge about the game. B is the smallest step that changes how every story looks.

## For the owner to decide

Each has a suggestion, so nothing has to wait.

1. **Who is it for?** Suggestion: somebody who has never seen the Studio. You can skip any step.
2. **Where does it start?** Suggestion: with the small example, because changing something is easier than an empty page.
3. **Shall it show what is not possible yet?** Suggestion: no. One line at the end says what is planned.

## For whoever builds it

- It needs a new file, such as `public/story-guide.js`, and a button beside "＋ Native campaign" in `public/workshop.js`. It writes the same project fields as `campaign-editor.js`, so nothing changes for `native-campaign.mjs` in stage A.
- Ready to use: `gameScreens.morning()` for the page and `gameScreens.legMap()` for the map (`game-screens.js`), `storyPlay` for playing, `choicePanel` and `scene-rules.mjs` for the actions, `lookPicker` in `campaign-editor.js` for the pictures of towns and roads, and `/api/campaign-check` for the checks. `campaignEditor.starter` makes a valid empty story. Its two roads have 12 and 15 miles, which is too short for a story of several scenes.
- The preview of a page draws plain paper behind the text. For step 5 it should use the picture of the chosen town or road.
- **A face:** a page shows one when its text names a character: `["CharacterVisual", "$Who"]` and `["Character", "$Who"]`. `makeMenu` in `relationships.mjs` does this. Scenes go through `str()` in `campaign-story.mjs`, which has only the words.
- **People and things:** `AddEventNPC` (`Name`, `Visual`, `Position`, `VariableName`, `SpawnModel`) and `AddProp` (`Visual`, `Position`). `E_General_01.json` uses both, with a face, a bubble and somebody who walks over.
- **Movement and camera:** `WalkTo`, `SetCharacterMove`, `SetCharacterAnimation` (32 movements), `SetCamera`, `SetCameraShake`, `SetUIState` with `FadeToBlack`. **Bubbles:** `DisplaySpeechBubble` (10 styles). **Music:** `AudioActionMusic`.
- These numbers come from the 34 event files that are unpacked. The game has about 800, so there may be more.
