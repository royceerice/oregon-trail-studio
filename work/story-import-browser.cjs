// Browser regression for "Story from a script" and playing a story in the Story map (public/story-import.js,
// public/story-play.js, story-import.mjs). Starts a disposable server on port 3497 or STUDIO_TEST_PORT (GAME_DIR and
// STUDIO_WORKSPACE in a fresh work/trial folder, never the live install or a real profile), refuses a broken
// script with its scene number, imports Vegas Vacation from the list, plays it to an ending with the right
// people leaving and coming back, lets a traveler die and sets what comes then, picks who leaves by name, saves, reloads, stages and builds it. Also reads every script through the server's own campaign check.
//   node work/story-import-browser.cjs [folder for screenshots]
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/import-ui-')),shots=process.argv[2],PORT=process.env.STUDIO_TEST_PORT||'3497',home='http://localhost:'+PORT;
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT,GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
b=await chromium.launch({channel:'chrome',headless:true});
const t=await b.newPage({viewport:{width:1600,height:1000}});t.setDefaultTimeout(10000);
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());
const shot=async(name,l)=>{if(shots)await (l||t).screenshot({path:path.join(shots,name+'.png')})};
const workshop=async()=>{await t.goto(home);await t.getByText(/Story, Trail & Scene Workshop/).first().click()};

// All of them through the server, with the check that staging uses (art, pins and scenes).
const {scripts}=await (await t.request.get(home+'/api/story-scripts')).json();
assert.equal(scripts.length,fs.readdirSync('docs/stories').length-1,'every script but the README');assert(scripts.length>=18);
await Promise.all(scripts.map(async s=>{
 const r=await (await t.request.post(home+'/api/story-import',{data:{file:s.file}})).json();
 assert(r.ok,s.file+': '+r.problems.join('\n'));assert.equal(r.project.scenes.length,s.scenes);
}));
assert.equal((await t.request.post(home+'/api/story-import',{data:{file:'../../server.mjs'}})).status(),404,'only listed scripts are read');
console.log('server reads and checks all',scripts.length,'scripts');

await workshop();
await t.getByText('＋ Story from a script',{exact:true}).click();
const page=t.locator('[data-section="Import"]');
await page.locator('.si-row').first().waitFor();
assert.equal(await page.locator('.si-row').count(),scripts.length);
await shot('1-pick');
const projects=()=>t.locator('#journeyList .journey-project').allInnerTexts();
const before=await projects();

// A script with three mistakes: all are listed, with their scenes, and nothing is added.
const vegas=fs.readFileSync('docs/stories/vegas-vacation.md','utf8');
const SCENES=vegas.match(/^\*\*\d+\.\d+[a-z]? .+\*\* · /gm).length;
const first=vegas.match(/^\*\*1\.1 .+\*\* · (.+)$/m)[1];
fs.writeFileSync(path.join(root,'mine.md'),vegas.replace('** · '+first,'** · Nowhere').replace('Ellen returns','Elen returns').replace(/^(\*\*3\.1 [^]*?\n- \*\*[^\n]*?)Ellen leaves/m,'$1Ellen goes'));
await page.locator('input[type=file]').setInputFiles(path.join(root,'mine.md'));
await page.getByText('mine.md cannot be used yet. 3 things need fixing:').waitFor();
const wrong=await page.locator('.si-problems li').allInnerTexts();
assert.match(wrong[0],/^Scene 1\.1 \(line \d+\): “Nowhere” is not a town/);assert.match(wrong[1],/^Scene 3\.1 \(line \d+\), choice .*“Ellen goes”/);
assert.match(wrong[2],/^Scene 4\.4 \(line \d+\), choice .*“Elen returns” names somebody who is not in the party\. Did you mean Ellen\?/);
assert.deepEqual(await projects(),before,'nothing added');
await shot('2-broken');
console.log('broken script refused:\n  '+wrong.join('\n  '));

// The real one becomes a campaign. The script names who leaves, so there is nothing to warn about.
await page.getByRole('button',{name:'Make a campaign from Vegas Vacation'}).click();
const notes=t.locator('[data-section="Import notes"]');await notes.waitFor();
const warn=notes.locator('.si-note.warning');
assert.equal(await warn.count(),0,'no warnings');assert(!/by chance/.test(await notes.innerText()));
assert.equal((await projects()).length,before.length+1);
await t.waitForFunction(()=>document.querySelector('p[data-ok]')?.dataset.ok==='yes');
await shot('3-notes');
const story=t.locator('[data-section="Story"]');
await notes.getByText('Go to the Story map').click();
assert.equal(await story.locator('.sb-node').count(),SCENES);
assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);
assert.equal((await story.locator('.sb-lane-head small').allInnerTexts()).length,6,'five legs and the empty column');
assert.equal(await story.locator('.sb-node .sb-num').first().innerText(),'1.1');
const card=n=>story.locator('.sb-node').filter({has:t.locator('.sb-num',{hasText:new RegExp('^'+n.replace('.','\\.')+'$')})});
assert.match(await card('3.1').innerText(),/Ellen leaves, Rusty leaves, Audrey leaves/);assert.match(await card('4.4').innerText(),/Ellen comes back/);
console.log('imported: '+SCENES+' scenes in the Story map, no warnings, and the cards say who leaves');

// Play it: the first choice that is open, to an ending.
await story.getByText('▶ Play',{exact:true}).click();
const play=story.locator('[data-section="Play"]');
await play.locator('.gs-btn').first().waitFor();
await shot('4-play',play);
const money=()=>play.locator('dd').evaluateAll(es=>es.map(e=>e.textContent).find(x=>x.startsWith('$')));
assert.equal(await money(),'$950','$900 from the script and $50 a Banker brings');
assert.equal(await play.locator('.sp-bar b').innerText(),'Scene 1 of this play · 1.1');
assert.equal(await story.locator('.sb-node.playing .sb-num').innerText(),'1.1');
const games={};let scenes=1,results=0,flipped=0,greyed=0,number='';const away=[]; // [scene, who is crossed out after it]
for(let n=0;n<600;n++){
 const title=await play.locator('.sp-bar b').innerText();
 if(title==='The end')break;
 const text=await play.locator('.gs-text').innerText(),after=title==='After the choice';
 assert(text.trim(),'an empty page');
 if(after)results++;else{scenes++;greyed+=await play.locator('.gs-btn.off').count()}
 if(['Slot machine','Blackjack'].includes(title)){
  scenes--;assert(!await play.getByRole('button',{name:'dies'}).count());games[title]=(games[title]||0)+1;
  // Blackjack goes on for as long as there is money: leave after the first hand.
  const leave=play.locator('.gs-btn',{hasText:'Walk away'});if(title==='Blackjack'&&games[title]>1&&await leave.count()){await leave.click();continue}
 }
 else if(!after)number=title.split(' · ')[1];
 {const now=(await play.locator('.sp-state s').allInnerTexts()).join();if(now!==(away.at(-1)?.[1]||''))away.push([number,now])}
 if(after&&number==='3.1')assert.match(await play.locator('.sp-last').first().innerText(),/Ellen leaves, Rusty leaves, Audrey leaves/);
 // Luck and checks can be looked at both ways, once.
 const flip=play.getByText('See it go the other way');
 if(after&&!flipped&&await flip.count()){
  await flip.click();const other=await play.locator('.gs-text').innerText();assert.notEqual(other,text,'the other result');
  await flip.click();assert.equal(await play.locator('.gs-text').innerText(),text);flipped++;await shot('5-result',play);
 }
 // Back and forward again comes to the same page.
 if(n===6){await play.getByText('← Back').click();assert.notEqual(await play.locator('.gs-text').innerText(),text);await play.getByText('Restart').click();scenes=1;results=0;away.length=0;continue}
 await play.locator('.gs-btn:not(.off)').first().click();
}
assert.equal(await play.locator('.sp-bar b').innerText(),'The end');
assert.match(await play.locator('.gs-note').innerText(),/The lawn needs cutting/);
assert(scenes>20&&results>15&&flipped===1,JSON.stringify({scenes,results,flipped}));
assert(games['Slot machine']>1&&games['Slot machine']<=5&&games.Blackjack>1,JSON.stringify(games));
assert.deepEqual(away,[['3.1','Ellen,Rusty,Audrey'],['4.3','Ellen'],['4.4','']],'all three leave, the children come back first, then Ellen');
await shot('6-end',play);
console.log('played to an ending:',scenes-1,'scenes,',results,'result pages,',away.map(([n,who])=>'after '+n+(who?' without '+who:' together again')).join(', ')+',',greyed,'greyed-out choices seen');

// An edit while playing shows at once.
await play.getByText('Restart').click();
await story.locator('.sb-node').first().locator('.sb-text').click();
await story.locator('.sb-insp').getByLabel('What happens').fill('A new opening line.');
assert.match(await play.locator('.gs-text').innerText(),/A new opening line\./);
await play.getByText('✕ Close').click();assert.equal(await play.count(),0);assert.equal(await story.locator('.sb-node.playing').count(),0);

// A minigame for money: put on the first choice, then played page by page with the money it takes and pays.
{const c=story.locator('.sb-insp .cp').first();if(await c.getAttribute('open')===null)await c.locator('summary').click();
 const old=await c.locator('summary').innerText();
 await c.getByLabel('How it turns out',{exact:true}).selectOption('game');
 await c.getByLabel('What the player reads afterwards (optional)').fill('Ahead of the house.');await c.getByLabel('What the player reads then (optional)').fill('The house thanks you.');
 assert.match(await c.locator('summary').innerText(),/Slot machine, \$5 a pull/);await shot('5-minigame-panel',c);
 await t.evaluate(()=>{let s=11;Math.random=()=>(s=s*16807%2147483647)/2147483647});
 await story.getByText('▶ Play',{exact:true}).click();
 const btn=x=>play.locator('.gs-btn',{hasText:x}),text=()=>play.locator('.gs-text').innerText(),bar=()=>play.locator('.sp-bar b').innerText(),cash=async()=>+(await money()).slice(1),said=()=>play.locator('.sp-last').first().innerText();
 const from=await cash(),first=play.locator('.gs-btn').first();await first.click();
 assert.equal(await bar(),'Slot machine');assert.match(await text(),/Three bells pay \$75\..*\nOne pull costs \$5\./);
 let m;for(let i=1;i<=6;i++){await btn(/Pull/).click();m=(await text()).match(/Paid in so far: \$(\d+)\. Paid out: \$(\d+)\./);assert.equal(+m[1],5*i);assert.equal(await cash(),from-m[1]+ +m[2]);if(i===3)await shot('5-minigame',play)}
 const paid=+m[1],out=+m[2],won=out>paid,results=['The house thanks you.','Ahead of the house.'];
 await btn('Walk away').click();
 assert.equal(await bar(),'After the choice');assert.equal(await text(),results[+won]);
 const end=await said();assert(end.includes(out===paid?'came out even':(won?'won $':'lost $')+Math.abs(out-paid)),end);
 await play.getByText('See it go the other way').click();assert.equal(await text(),results[+!won]);
 await play.getByText('See it go the other way').click();assert.equal(await text(),results[+won]);assert.equal(await said(),end,'and back to what was really won');
 await play.getByText('← Back').click();assert.match(await text(),/A new opening line/);assert.equal(await cash(),from);
 await first.click();await btn(/Pull/).click();await play.getByText('← Back').click();assert.match(await text(),/A new opening line/,'Back leaves the machine');assert.equal(await cash(),from);
 await play.getByText('✕ Close').click();
 // The same choice as a hunt: the play-through asks how it went, and the meat goes into the wagon.
 await c.getByLabel('Minigame',{exact:true}).selectOption('hunt');await c.getByLabel('Animal',{exact:true}).selectOption('Elk');
 await c.getByLabel('Where they hunt').selectOption('Snow');
 assert.match(await c.locator('summary').innerText(),/Hunt, an elk, in the snow/);await c.getByText('Because of what it can cost, it also needs at least 1 Ammunition').waitFor();await shot('5-hunt-panel',c);
 await story.getByText('▶ Play',{exact:true}).click();
 // Without ammunition nobody goes, and this story has none.
 assert.equal(await play.locator('.gs-btn.off').count(),1);assert.match(await play.innerText(),/needs at least 1 Ammunition/);await play.getByText('✕ Close').click();
 await c.getByLabel('Minigame',{exact:true}).selectOption('slots');
 for(let i=0;i<14&&await c.locator('summary').innerText()!==old;i++)await story.getByText('↶ Undo',{exact:true}).click();
 assert.equal(await c.locator('summary').innerText(),old);
 // With some from the first scene they go in the second, once with a catch and once without.
 await c.getByLabel('Add an effect').first().selectOption('item');await c.getByLabel('Item',{exact:true}).first().selectOption('ItemAmmo');
 await story.getByText('▶ Play',{exact:true}).click();await first.click();if(await bar()==='After the choice')await first.click();
 const next=(await bar()).split(' · ')[1];await card(next).locator('.sb-text').click();
 const h=story.locator('.sb-insp .cp').first();if(await h.getAttribute('open')===null)await h.locator('summary').click();
 await h.getByLabel('How it turns out',{exact:true}).selectOption('game');await h.getByLabel('Minigame',{exact:true}).selectOption('hunt');await h.getByLabel('Animal',{exact:true}).selectOption('Elk');
 await h.getByLabel('What the player reads afterwards (optional)').fill('Elk tonight.');await h.getByLabel('What the player reads then (optional)').fill('Beans tonight.');
 const meat=()=>play.locator('.sp-state dt',{hasText:/^Meat$/}).count();
 await first.click();assert.equal(await bar(),'Hunt');assert.match(await text(),/The hunt itself is played in the game: an elk\./);await shot('5-hunt',play);
 await btn('They bring down an elk').click();assert.equal(await text(),'Elk tonight.');assert.equal(await meat(),1);assert.match(await said(),/Hunt, an elk: brought down/);
 await play.getByText('See it go the other way').click();assert.equal(await text(),'Beans tonight.');assert.equal(await meat(),0);
 await play.getByText('← Back').click();await first.click();await btn('come back with nothing').click();assert.equal(await text(),'Beans tonight.');assert.equal(await meat(),0);
 await play.getByText('✕ Close').click();
 // The same choice as a car chase: how hard it is, its own words, and the question how it went.
 await h.getByLabel('Minigame',{exact:true}).selectOption('chase');assert.equal(await h.getByLabel('Animal',{exact:true}).count(),0);await h.getByLabel('How hard it is',{exact:true}).selectOption('Hard');
 assert(await h.getByText('When they get away').isVisible()&&await h.getByText('When they are caught').isVisible());assert.match(await card(next).innerText(),/if they are caught/);await shot('6-chase-panel',h);
 await story.getByText('▶ Play',{exact:true}).click();await play.getByText('Restart').click();for(let i=0;i<4&&await bar()!=='Car chase';i++)await first.click();
 assert.match(await text(),/The chase itself is played in the game: hard\./);await btn('They are caught').click();assert.equal(await text(),'Beans tonight.');assert.match(await said(),/Car chase, hard: caught/);
 await play.getByText('See it go the other way').click();assert.equal(await text(),'Elk tonight.');assert.match(await said(),/Car chase, hard: got away/);await play.getByText('✕ Close').click();
 for(let i=0;i<30&&await story.getByText('↶ Undo',{exact:true}).isEnabled()&&(/Hunt|Car chase/.test(await card(next).innerText())||/Ammunition/.test(await card('1.1').innerText()));i++)await story.getByText('↶ Undo',{exact:true}).click();
 assert(!/Hunt|Car chase/.test(await card(next).innerText())&&!/Ammunition/.test(await card('1.1').innerText()),'undone');
 console.log('a hunt: closed without ammunition, then played with a catch, the other way, and without; a car chase: caught, and the other way');
 console.log('a slot machine for money: 6 pulls, $'+paid+' in, $'+out+' out, left, flipped and taken back');}

// Somebody dies: their scene comes next, the cards say so, and Back undoes it.
const tags=()=>story.locator('.sb-node .sb-tag.death').allInnerTexts();
assert.deepEqual(await tags(),['If Ellen dies','If Rusty dies','If Audrey dies','If Clark dies']);
await story.getByText('▶ Play',{exact:true}).click();
// Nobody dies between two pages of one morning, only on the road: on to the next morning.
for(let i=0;i<30&&(!i||!await play.getByRole('button',{name:'dies'}).count());i++)await play.locator('.gs-btn:not(.off)').first().click();
const due=await play.locator('.gs-text').innerText();
assert.equal(await play.getByRole('button',{name:'dies'}).count(),4);
await play.locator('.sp-state li',{hasText:'Rusty'}).getByRole('button').click();
assert.match(await play.locator('.gs-text').innerText(),/He shrugged at everything/);assert.match(await play.locator('.sp-last').first().innerText(),/Rusty has died\. This scene comes for it\./);
assert.equal(await play.locator('.sp-state li',{hasText:'Rusty'}).innerText(),'Rusty died');assert.equal(await story.locator('.sb-node.playing .sb-num').innerText(),'5.9b');
await shot('6-dies',play);
await play.getByText('← Back').click();assert.equal(await play.locator('.gs-text').innerText(),due);assert.equal(await play.getByRole('button',{name:'dies'}).count(),4);
// Which scene comes is set in the panel of the story itself. Without one the story goes on as written.
await t.keyboard.press('Escape');
const set=story.locator('.sb-insp').getByLabel('If Rusty dies');await set.waitFor();
assert.match(await set.locator('option:checked').innerText(),/^5\.9b /);
await set.selectOption('');
assert.deepEqual(await tags(),['If Ellen dies','If Audrey dies','If Clark dies']);assert.match(await story.locator('.sb-status').innerText(),/1 problem/,'nothing leads to 5.9b');
await play.locator('.sp-state li',{hasText:'Rusty'}).getByRole('button').click();
assert.equal(await play.locator('.gs-text').innerText(),due);assert.match(await play.locator('.sp-last').first().innerText(),/Rusty has died\. No scene is set for it/);
await play.getByText('✕ Close').click();
await story.getByText('↶ Undo',{exact:true}).click();
assert.equal((await tags()).length,4);assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);
// Deleting the scene takes the rule with it, and undo brings both back.
await card('5.9b').locator('.sb-text').click();await t.keyboard.press('Delete');
assert.equal((await tags()).length,3);assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);
await story.getByText('↶ Undo',{exact:true}).click();assert.equal((await tags()).length,4);
// A choice can ask how somebody is.
await story.locator('.sb-node').first().locator('.sb-text').click();
{const c=story.locator('.sb-insp .cp').first();if(await c.getAttribute('open')===null)await c.locator('summary').click();
 await c.getByLabel('Add a requirement').selectOption('person');
 assert.deepEqual(await c.getByLabel('Traveler').locator('option').allInnerTexts(),['Clark','Ellen','Rusty','Audrey']);
 await c.getByLabel('Traveler').selectOption({label:'Rusty'});await c.getByLabel('How they are').selectOption('here');
 assert.match(await c.locator('summary').innerText(),/needs Rusty is with the party/);await shot('6-asks',c)}
await story.getByText('↶ Undo',{exact:true}).click();await story.getByText('↶ Undo',{exact:true}).click();await story.getByText('↶ Undo',{exact:true}).click();
assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);
console.log('somebody dies in the play-through and their scene comes; the rule is set, taken away, deleted and undone');

// Who leaves is picked by name, and a traveler taken out of the party is asked for again.
const party=t.locator('.sheet,section,div').filter({has:t.getByRole('heading',{name:'Party',exact:true})}).last();
await story.locator('.sb-node').first().locator('.sb-text').click();
const does=story.locator('.sb-insp .cp').first();
if(await does.getAttribute('open')===null)await does.locator('summary').click();
await does.getByLabel('Add an effect').first().selectOption('leave');
const leaves=does.getByLabel('Who leaves');
assert.deepEqual(await leaves.locator('option').allInnerTexts(),['anyone but the leader','Ellen','Rusty','Audrey']);
assert.match(await does.locator('summary').innerText(),/someone leaves/);
await leaves.selectOption({label:'Rusty'});
assert.match(await does.locator('summary').innerText(),/Rusty leaves/);assert.match(await card('1.1').innerText(),/Rusty leaves/);
await shot('7-who',does);
await party.getByRole('button',{name:'Remove traveller'}).nth(2).click();
assert.match(await story.locator('.sb-status').innerText(),/4 problems/,'scenes 1.1, 3.1 and 4.3 name him, and nothing leads to his 5.9b');
await card('1.1').locator('.sb-text').click();
assert.match(await story.locator('.sb-insp').innerText(),/no longer in the party/);
assert.equal(await leaves.locator('option:checked').innerText(),'Choose who…');
assert.match(await card('4.4').innerText(),/Ellen comes back/);assert.match(await card('4.3').innerText(),/Audrey comes back/);
await shot('8-gone',story);
// Undo goes back to before Rusty was picked in 1.1, not to the old places in the party.
await story.getByText('↶ Undo',{exact:true}).click();
assert.match(await card('1.1').innerText(),/someone leaves/);assert.match(await card('3.1').innerText(),/Ellen leaves, \? leaves, Audrey leaves/,'undo keeps who is who');
console.log('who leaves is picked by name; a traveler who is taken out is asked for again');
await workshop();await t.getByText('＋ Story from a script',{exact:true}).click();
await page.getByRole('button',{name:'Make a campaign from Vegas Vacation'}).click();await notes.waitFor();

// Saved, reloaded: the campaign and its notes are still there. Hiding them is saved too.
const posted=()=>t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST').then(r=>r.json());
{const r=posted();await t.getByText('Save draft',{exact:true}).click();assert((await r).ok)}
await workshop();
await t.locator('.journey-project',{hasText:'Vegas Vacation'}).click();await notes.waitFor();
assert((await notes.locator('.si-note').count())>1,'the notes survive a save');
await notes.getByText('Hide these notes').click();assert.equal(await notes.count(),0);
// The same script again is another campaign.
await t.getByText('＋ Story from a script',{exact:true}).click();
await page.getByRole('button',{name:'Make a campaign from Vegas Vacation'}).click();await notes.waitFor();
assert((await projects()).some(x=>x.includes('Vegas Vacation (2)')));

// Staged and built: every scene's text is in the pack.
{const r=posted();await t.getByText('Stage campaign',{exact:true}).click();const s=await r;assert(s.ok,s.error);assert(s.project.routes.every(x=>x.scenery),'road scenery is kept');
 assert.deepEqual(s.project.scenes.find(x=>x.number==='3.1').options[0].effects.filter(e=>e.kind==='leave').map(e=>e.person),[2,3,4],'who leaves is kept')}
fs.mkdirSync(path.join(root,'TheOregonTrail/Content/Paks/~mods'),{recursive:true});
const out=await (await t.request.post(home+'/api/build-mod')).json();assert(out.ok,out.error);
assert.equal(out.nativeMap.campaigns[0].scenes,SCENES);assert.equal(out.nativeMap.campaigns[0].legs.length,5);
execFileSync('tools/repak.exe',['unpack','-q','--output',path.join(root,'unpacked'),out.outPak]);
const csv=fs.readFileSync(path.join(root,'unpacked/TheOregonTrail/Content/StringTables/Events/ST_Events.csv'),'utf8').replaceAll('""','"');
const staged=JSON.parse(fs.readFileSync(path.join(root,'workspace/profiles/Default/active-campaigns.json'),'utf8'))[0];
for(const s of staged.scenes)assert(csv.includes(s.setup),s.number);
console.log('saved, reloaded, staged and built with all '+SCENES+' scenes');
console.log('story import browser test passed');
}catch(e){console.error(e);process.exitCode=1}
finally{
 await b?.close();server.kill();
 await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
})();
