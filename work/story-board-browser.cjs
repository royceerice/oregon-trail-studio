// Browser regression for the Story map (public/story-board.js) and its in-game preview
// (public/game-screens.js). Starts a disposable server on port 3498 (GAME_DIR and STUDIO_WORKSPACE
// in a fresh work/trial folder, never the live install) and drives the map with the mouse:
// acts, moving cards between acts and onto places, wiring choices to scenes and to empty space,
// problems, undo, delete, the morning-screen preview with its before/after compare, then saves,
// stages and builds, and checks the compiled event text.
//   node work/story-board-browser.cjs [--keep]
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/story-ui-'));
console.log(root);
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:process.env.STUDIO_TEST_PORT||'3498',GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
fs.mkdirSync(path.join(root,'TheOregonTrail/Content/Paks/~mods'),{recursive:true});
b=await chromium.launch({channel:'chrome',headless:true});
const t=await b.newPage({viewport:{width:1700,height:1000}});t.setDefaultTimeout(8000);
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());
await t.goto('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'');
await t.getByText(/Story, Trail & Scene Workshop/).first().click();
await t.getByText('＋ Playable example',{exact:true}).click();

// The example opens on the Story map: one act, three scenes, two links, no problems.
const node=title=>t.locator('.sb-node',{has:t.locator('.sb-head span',{hasText:new RegExp('^'+title+'$')})});
const lanes=()=>t.locator('.sb-lane-head').allInnerTexts();
await node('Three rings').waitFor();
assert.equal(await t.locator('.sb-node').count(),3);
assert.equal(await t.locator('.sb-edges path[marker-end]').count(),2,'two links drawn');
assert.match(await t.locator('.sb-status').innerText(),/Ready to stage/);
assert.deepEqual((await lanes()).map(x=>x.split('\n')[1]),['A signal','2 scenes']);
assert.equal(await node('Three rings').locator('.sb-tag.start').count(),1,'opening scene marked');
console.log('story map: 3 scenes, 2 links, acts',await lanes());

const box=async l=>{await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();assert(r,'not visible');return r};
const center=r=>[r.x+r.width/2,r.y+r.height/2];
async function dragTo(from,[x,y]){await t.mouse.move(...from);await t.mouse.down();for(let i=1;i<=12;i++)await t.mouse.move(from[0]+(x-from[0])*i/12,from[1]+(y-from[1])*i/12);await t.mouse.up()}

// Wide mode hides the project list.
await t.getByText('⤢ Wide',{exact:true}).click();
assert.equal(await t.locator('#journeyList').isVisible(),false);
// Add an act and rename it.
await t.getByText('＋ Act',{exact:true}).click();
await t.locator('.sb-insp').getByLabel('Title',{exact:true}).fill('The crossing');
assert.deepEqual((await lanes()).map(x=>x.split('\n')[1]),['A signal','The crossing','2 scenes']);

// Move "The ferryman" into the new act by its title bar.
const actLane=t.locator('.sb-lane').nth(1);
{const head=await box(node('The ferryman').locator('.sb-head')),lane=await actLane.boundingBox();
 await dragTo([head.x+30,head.y+10],[lane.x+60,head.y+10]);}
assert.match((await lanes())[1],/1 scene/i);
assert.match((await lanes())[2],/1 scene/i);
console.log('moved The ferryman into act 2');

// Rewire choice 2 of "Three rings" to The ferryman: High water becomes unreachable.
const dot=(title,k)=>node(title).locator('.sb-dot').nth(k);
await dragTo(center(await box(dot('Three rings',1))),center(await box(node('The ferryman').locator('.sb-text'))));
assert.match(await t.locator('.sb-status').innerText(),/1 problem/);
assert.equal(await node('High water').evaluate(n=>n.classList.contains('bad')),true);
await t.locator('.sb-status').click();
await t.locator('.sb-insp li',{hasText:'No choice leads here from the opening scene.'}).waitFor();
console.log('relinked choice 2: High water flagged as unreachable');
// Undo restores the link.
await t.locator('.sb-scroll').focus();await t.keyboard.press('Control+z');
assert.match(await t.locator('.sb-status').innerText(),/Ready to stage/);
console.log('undo restored the link');

// Drop High water on the "1 · Ash Ford" place.
await dragTo(center(await box(node('High water').locator('.sb-head'))),center(await box(t.locator('.sb-place',{hasText:'Ash Ford'}))));
assert.match(await node('High water').locator('.sb-where').innerText(),/^Ash Ford · mile 14$/);
console.log('High water now happens at Ash Ford');

// Give The ferryman a choice and drag it onto empty space in act 2: a new linked scene.
await node('The ferryman').getByText('＋ Choice').click();
await t.locator('.sb-insp').getByLabel('Choice 1',{exact:true}).fill('Ring the bell for the ferry');
{const from=center(await box(dot('The ferryman',0))),lane=await actLane.boundingBox(),view=await t.locator('.sb-scroll').boundingBox();
 await dragTo(from,[lane.x+lane.width-40,view.y+view.height-140]);}
await node('Ring the bell for the ferry').waitFor();
assert.match(await t.locator('.sb-status').innerText(),/1 problem/,'the new scene needs narration');
await t.locator('.sb-insp textarea').fill('The ferry answers with three short rings.');
assert.match(await t.locator('.sb-status').innerText(),/Ready to stage/);
assert.match((await lanes())[1],/2 scenes/i);
console.log('dragging a choice to empty space created "Ring the bell for the ferry" in act 2');

// The morning screen shows place, title, narration and one button per choice.
await node('Three rings').locator('.sb-text').click();
const screen=t.locator('.sb-insp .gs-screen').last();
assert.match(await screen.locator('.gs-text').innerText(),/^Ash Ford\nThree rings\nThe rope hangs slack/);
assert.deepEqual(await screen.locator('.gs-btn').evaluateAll(b=>b.map(x=>x.firstChild.textContent)),['Unhitch the team and take the skiff','Climb the ridge to scout']);
assert.equal(await screen.locator('.gs-title').innerText(),'A NEW DAY');
console.log('morning screen preview matches the scene');

// Double-click empty board for a scene, then delete it with the Delete key.
{const lane=await t.locator('.sb-lane').nth(0).boundingBox(),view=await box(t.locator('.sb-scroll'));await t.mouse.dblclick(Math.max(view.x+20,lane.x+lane.width/2),view.y+view.height-70);}
await node('New scene').waitFor();
await t.locator('.sb-scroll').focus();await t.keyboard.press('Delete');
assert.equal(await node('New scene').count(),0);
assert.equal(await t.locator('.sb-node').count(),4);

// What a choice does: effects, a remembered fact, luck with another outcome, requirements and cost.
await node('The ferryman').locator('.sb-text').click();
const panel=t.locator('.sb-insp .cp').first(),pick=(name,value,n=0)=>panel.getByLabel(name,{exact:true}).nth(n).selectOption(value);
await panel.locator('summary').click();
await pick('Add an effect','money');await pick('Gain or lose','-');await panel.getByLabel('Amount',{exact:true}).first().fill('5');
await panel.getByText('Because of what it can cost, it also needs').waitFor();
await pick('Add an effect','fact');await pick('What to remember','+');
await panel.getByLabel('Name',{exact:true}).first().fill('Rang the bell');
await panel.getByLabel('What the player reads afterwards (optional)').fill('The bell is louder than you expected.');
await pick('How it turns out','luck');await panel.getByLabel('Chance in percent').fill('70');
await panel.locator('.cp-else').getByLabel('Leads to',{exact:true}).selectOption('');
await panel.getByLabel('What the player reads then (optional)').fill('Nobody comes.');
await pick('Add a requirement','fact');
const does=node('The ferryman').locator('.sb-does').first();
for(const words of [/70% luck/,/5/,/Rang the bell/])assert.match(await does.innerText(),words);
assert.equal(await node('The ferryman').locator('.sb-port.fail').count(),1,'a second dot for when it fails');
// The only choice may not cost anything: the board says so until there is a free one.
assert.match(await t.locator('.sb-status').innerText(),/problem/);
await node('The ferryman').getByText('＋ Choice').click();
await t.locator('.sb-insp').getByLabel('Choice 2',{exact:true}).fill('Wait');
assert.match(await t.locator('.sb-status').innerText(),/Ready to stage/);
// Drag the failing dot to another scene, then undo it and drag it again.
const failDot=node('The ferryman').locator('.sb-port.fail .sb-dot');
await dragTo(center(await box(failDot)),center(await box(node('Ring the bell for the ferry').locator('.sb-text'))));
assert.match(await failDot.getAttribute('title'),/Then leads to Ring the bell for the ferry/);
await t.locator('.sb-scroll').focus();await t.keyboard.press('Control+z');
assert.match(await failDot.getAttribute('title'),/Then ends the journey/);
await dragTo(center(await box(failDot)),center(await box(node('Ring the bell for the ferry').locator('.sb-text'))));
if(process.argv.includes('--keep')){await node('The ferryman').locator('.sb-text').click();await t.screenshot({path:path.join(root,'choice-panel.png')})}
console.log('choice panel: '+await does.innerText());

// The same choice as a minigame: set up in the panel, undone afterwards. (Playing one: story-import-browser.cjs.)
await node('The ferryman').locator('.sb-text').click();
await pick('How it turns out','game');
assert.deepEqual(await panel.getByLabel('Minigame',{exact:true}).locator('option').allInnerTexts(),['Slot machine','Blackjack','Big wheel','Hunt','Car chase']);
assert.match(await t.locator('.sb-status').innerText(),/problem/,'what it costs on top has to be "or all they have"');
await panel.getByText('or all they have').first().click();
assert.match(await t.locator('.sb-status').innerText(),/Ready to stage/);
assert.match(await does.innerText(),/Slot machine, \$5 a pull/);assert.match(await panel.innerText(),/leave with more than they put in/i);
await panel.getByText('Because of what it can cost, it also needs').waitFor();
if(process.argv.includes('--keep'))await panel.screenshot({path:path.join(root,'minigame-panel.png')});
await pick('What they play for','story');assert.match(await does.innerText(),/Slot machine, 70% luck/);
// Blackjack is only for money, so it brings its price along and does not ask; the wheel can be both.
await pick('Minigame','blackjack');assert.match(await does.innerText(),/Blackjack, \$5 a hand/);assert.equal(await panel.getByLabel('What they play for',{exact:true}).count(),0);
await pick('Minigame','wheel');assert.match(await does.innerText(),/Big wheel, \$5 a spin/);await pick('What they play for','story');assert.match(await does.innerText(),/Big wheel, 70% luck/);
await pick('Minigame','slots');assert.match(await does.innerText(),/Slot machine, /);await pick('What they play for','story');
await pick('What they play for','money');assert.match(await does.innerText(),/Slot machine, \$5 a pull/);
console.log('minigame set up in the panel: '+await does.innerText());
for(let i=0;i<30&&!/70% luck/.test(await does.innerText())||/Slot|wheel|Black/.test(await does.innerText());i++)await t.getByText('↶ Undo',{exact:true}).click();
await node('The ferryman').locator('.sb-text').click();
assert.equal(await failDot.count(),1);assert.match(await does.innerText(),/70% luck/);assert(!/Slot|wheel|Black/.test(await does.innerText()));

// Save, then edit: the card is marked EDITED and the preview compares with the last save.
await t.locator('#saveJourneyBtn').click();await t.getByText('Journey saved').waitFor();
await node('Three rings').locator('.sb-text').click();
await t.locator('.sb-insp').getByLabel('What happens (narration and dialogue)').fill('The rope hangs slack. The bell rings a fourth time.');
await node('Three rings').locator('.sb-tag.edited').waitFor();
await t.locator('.sb-insp .gs-diff',{hasText:'Changed: narration'}).waitFor();
await t.locator('.gs-switch').getByText('Before · last save').click();
assert.match(await t.locator('.sb-insp .gs-stack .gs-text').innerText(),/The bell rings again\.$/);
await t.locator('.gs-switch').getByText('Compare ⇆').click();
assert.equal(await t.locator('.sb-insp .gs-stack .gs-frame').count(),2);
await t.locator('.gs-handle').waitFor();
console.log('before/after: last save vs edited narration');

// Acts and Scenes tabs use the same names.
await t.getByRole('button',{name:'Acts',exact:true}).click();
await t.getByLabel('Act title').first().waitFor();
await t.getByRole('button',{name:'Scenes',exact:true}).click();
await t.locator('#journeyEditor label').filter({hasText:/^ActNot in an act/}).first().waitFor();

// Stage and build: the map's layout data rides along and the compiled event has the scenes.
await t.getByRole('button',{name:'Overview',exact:true}).click();
const staged=t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST');
await t.getByText('Save & stage for build').click();
const reply=await (await staged).json();assert(reply.ok,reply.error);
const list=await (await fetch('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/studio-projects')).json();
const p=list.stagedJourney;
assert.equal(p.title,'The Bell at Ash Ford');
assert.deepEqual(p.story.map(a=>a.title),['A signal','The crossing']);
const by=Object.fromEntries(p.scenes.map(s=>[s.title,s]));
assert.equal(by['The ferryman'].beat,p.story[1].id);
assert.equal(by['High water'].stop,p.trail[0].id);
assert.equal(by['The ferryman'].options[0].to,by['Ring the bell for the ferry'].id);
{const o=by['The ferryman'].options[0],fact=p.facts[0];
 assert.equal(fact.name,'Rang the bell');
 assert.deepEqual(o.effects,[{kind:'money',value:-5},{kind:'fact',fact:fact.id,op:'set',value:1}]);
 assert.equal(o.result,'The bell is louder than you expected.');
 assert.equal(o.chance.kind,'luck');assert.equal(o.chance.percent,70);assert.equal(o.chance.result,'Nobody comes.');
 assert.equal(o.chance.to,by['Ring the bell for the ferry'].id);
 assert.equal(o.needs.length,1);}
assert(p.scenes.every(s=>Number.isFinite(s.board?.x)&&Number.isFinite(s.board?.y)),'card positions saved');
// Reopening shows "Before · staged build" with no changes.
await t.getByRole('button',{name:'Story map',exact:true}).click();
await node('Three rings').locator('.sb-text').click();
await t.locator('.sb-insp .gs-diff',{hasText:'No changes · compared with the staged build'}).waitFor();
assert.equal(await t.locator('.sb-tag.edited,.sb-tag.new').count(),0);
const built=await (await fetch('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();
assert(built.ok,built.error);
const out=path.join(root,'unpacked');execFileSync('tools/repak.exe',['unpack','-q','--output',out,built.outPak]);
const csv=fs.readFileSync(path.join(out,'TheOregonTrail/Content/StringTables/Events/ST_Events.csv'),'utf8');
for(const text of ['The rope hangs slack. The bell rings a fourth time.','The ferry answers with three short rings.','Ring the bell for the ferry','The bell is louder than you expected.','Nobody comes.'])assert(csv.includes(text),'compiled text missing: '+text);
{const db=JSON.parse(fs.readFileSync(path.join(out,'TheOregonTrail/Content/DB/GameDB.json'),'utf8'));
 assert.equal(Object.keys(db.QuestVariables).filter(k=>k.startsWith('ZZStudioStory#StudioFact')).length,1,'the fact is a quest variable');}
console.log('staged and built:',built.size,'bytes; compiled event has the edited scenes');

// The game fonts are served from the install (cached).
const font=await fetch('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/game-font?name=Exo2');
assert.equal(font.headers.get('content-type'),'font/ttf');
if(process.argv.includes('--keep'))await t.screenshot({path:path.join(root,'story-map.png')});
console.log('story map browser test passed');
}catch(e){console.error(e);process.exitCode=1}
finally{
 await b?.close();server.kill();
 if(!process.argv.includes('--keep')){await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
}
})();
