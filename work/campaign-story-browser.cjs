// Browser regression for story scenes in a native campaign (the campaign editor's Story section:
// public/story-board.js with legs as acts, compiled by campaign-story.mjs). Starts a disposable server on
// port 3498 (GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder, never the live install), makes a
// starter campaign, starts a story, builds a second scene with the mouse, holds it at a town, splits the
// campaign into two legs (the story gets a second act), stages and builds, and checks the pack's morning
// event and strings against the lab compiler (work/native-campaign-lab.mjs).
//   node work/campaign-story-browser.cjs
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/campstory-ui-'));
console.log(root);
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:process.env.STUDIO_TEST_PORT||'3498',GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
b=await chromium.launch({channel:'chrome',headless:true});
const t=await b.newPage({viewport:{width:1700,height:1000}});t.setDefaultTimeout(8000);
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());
await t.goto('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'');
await t.getByText(/Story, Trail & Scene Workshop/).first().click();
await t.getByText('＋ Native campaign',{exact:true}).click();
const story=t.locator('[data-section="Story"]');
await story.waitFor();
const check=async ok=>{const c=t.locator('p[data-ok]');await c.waitFor();await t.waitForFunction(()=>!/Checking/.test(document.querySelector('p[data-ok]')?.textContent||'Checking'));const text=await c.innerText();assert.equal(await c.getAttribute('data-ok'),ok?'yes':'no',text);return text};
const box=async l=>{await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();assert(r,'not visible');return r};
const center=r=>[r.x+r.width/2,r.y+r.height/2];
async function dragTo(from,[x,y]){await t.mouse.move(...from);await t.mouse.down();for(let i=1;i<=12;i++)await t.mouse.move(from[0]+(x-from[0])*i/12,from[1]+(y-from[1])*i/12);await t.mouse.up()}
const node=title=>story.locator('.sb-node',{has:t.locator('.sb-head span',{hasText:new RegExp('^'+title+'$')})});
const insp=story.locator('.sb-insp');

// A new campaign has no story; starting one adds an opening scene in leg 1.
await story.getByText('＋ Start a story',{exact:true}).click();
await node('Breaking camp').waitFor();
assert.deepEqual((await story.locator('.sb-lane-head small').allInnerTexts()).map(s=>s.toUpperCase()),['LEG 1 · 1 SCENE','NOT IN A LEG']);
assert.equal(await story.getByText('＋ Act',{exact:true}).count(),0,'campaign acts are its legs');
const chips=await story.locator('.sb-place').evaluateAll(es=>es.map(e=>e.firstChild.textContent));
assert.deepEqual(chips,['Any town','Right away','1 · First Landing','2 · Middle Crossing','3 · Journey End']);
assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);
await check(true);
console.log('story started: lanes',(await story.locator('.sb-lane-head b').allInnerTexts()).join(' | '));

// Drag the choice's dot to empty board: a scene named after the choice, then write its narration.
await story.getByText('⤢ Wide').click();
{const view=await box(story.locator('.sb-scroll')),from=center(await box(node('Breaking camp').locator('.sb-dot').first()));
 await dragTo(from,[from[0]+300,Math.min(from[1]+40,view.y+view.height-60)]);}
await node('Set out').waitFor();
await insp.getByLabel('Narration').fill('The ford at Middle Crossing runs high. A trader offers a raft.');
await insp.getByLabel('Narration').press('Tab');
// Dropped on "Right away" it follows the choice on the same morning, and the list in the panel says so too.
await dragTo(center(await box(node('Set out').locator('.sb-head'))),center(await box(story.locator('.sb-place',{hasText:'Right away'}))));
await node('Set out').locator('.sb-where',{hasText:'Right away, same morning'}).waitFor();
{const when=insp.getByLabel('When (a town waits until the party gets there)');await node('Set out').locator('.sb-head').click();
 assert.equal(await when.locator('option:checked').innerText(),'Right after the choice, on the same morning');
 assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);
 await when.selectOption('');await node('Set out').locator('.sb-where',{hasText:'Any place'}).waitFor();
 // The opening scene has no choice before it, so it does not get the option.
 await node('Breaking camp').locator('.sb-head').click();assert.equal(await when.locator('option',{hasText:'same morning'}).count(),0);}
// Hold it at Middle Crossing by dropping its title bar on the town chip.
await dragTo(center(await box(node('Set out').locator('.sb-head'))),center(await box(story.locator('.sb-place',{hasText:'Middle Crossing'}))));
await node('Set out').locator('.sb-where',{hasText:'At or after Middle Crossing'}).waitFor();
// The morning screen preview shows the town line first.
await node('Set out').locator('.sb-head').click();
await insp.locator('.gs-place',{hasText:'Middle Crossing'}).first().waitFor();
assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);
await check(true);
console.log('second scene held at Middle Crossing');

// Split the campaign at Middle Crossing in Journey flow: the story gets leg 2 as a second act.
const flow=t.locator('.rb-wrap');
await flow.locator('.rb-town',{has:t.locator('.sb-head span',{hasText:/^Middle Crossing$/})}).locator('.sb-text').click();
await flow.locator('.sb-insp').getByText('End leg 1 here').click();
await story.locator('.sb-lane-head b',{hasText:'Leg 2'}).waitFor();
// Move "Set out" into leg 2 (an act move) with the inspector's Leg select.
await node('Set out').locator('.sb-head').click();
await insp.locator('label').filter({hasText:/^Leg/}).locator('select').selectOption({label:'Leg 2 · Leg 2'});
await t.waitForFunction(()=>[...document.querySelectorAll('[data-section="Story"] .sb-lane-head small')].map(e=>e.textContent).join('|').toUpperCase().includes('LEG 2 · 1 SCENE'));
// Rename leg 2 from its act inspector.
await story.locator('.sb-lane-head',{hasText:/Leg 2/}).first().click();
await insp.getByLabel('Leg name').fill('The high country');await insp.getByLabel('Leg name').press('Tab');
await story.locator('.sb-lane-head b',{hasText:'The high country'}).waitFor();
await check(true);
console.log('legs as acts:',(await story.locator('.sb-lane-head b').allInnerTexts()).join(' | '));

// A broken story blocks staging: an unlabelled choice shows as a problem and in the campaign check.
await node('Set out').locator('.sb-head').click();
await insp.getByText('＋ Choice',{exact:true}).click();
await insp.getByLabel('Choice 1').fill('');await insp.getByLabel('Choice 1').press('Tab');
assert.match(await story.locator('.sb-status').innerText(),/1 problem/);
{const tried=t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST');
 await t.getByText('Stage campaign',{exact:true}).click();
 const refused=await (await tried).json();assert(!refused.ok,'a broken story must not stage');assert.match(refused.error,/Check choices in Set out/);
 console.log('staging refused:',refused.error);}
await node('Set out').locator('.sb-head').click();
await insp.locator('.sb-choice').last().getByText('✕').click();
assert.match(await story.locator('.sb-status').innerText(),/Ready to stage/);

const staged=t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST');
await t.getByText('Stage campaign',{exact:true}).click();
const reply=await (await staged).json();assert(reply.ok,reply.error);
const p=JSON.parse(fs.readFileSync(path.join(root,'workspace/profiles/Default/active-campaigns.json'),'utf8'))[0];
const id=name=>p.trail.find(x=>x.name===name).id;
assert.deepEqual(p.scenes.map(s=>[s.title,s.stop,s.beat]),[['Breaking camp','',p.legs[0].id],['Set out',id('Middle Crossing'),p.legs[1].id]]);
assert.equal(p.legs[1].name,'The high country');
console.log('staged with',p.scenes.length,'scenes');

// Build: the morning event and strings carry both scenes, and equal the lab compiler's.
fs.mkdirSync(path.join(root,'TheOregonTrail/Content/Paks/~mods'),{recursive:true});
const out=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();
assert(out.ok,out.error);
assert.equal(out.nativeMap.campaigns[0].scenes,2);
const unpacked=path.join(root,'unpacked');
execFileSync('tools/repak.exe',['unpack','-q','--output',unpacked,out.outPak]);
const csv=fs.readFileSync(path.join(unpacked,'TheOregonTrail/Content/StringTables/Events/ST_Events.csv'),'utf8');
assert(csv.includes('"Middle Crossing\nSet out\nThe ford at Middle Crossing runs high. A trader offers a raft."'),'scene text in ST_Events.csv');
const sd=JSON.parse(fs.readFileSync(path.join(unpacked,'TheOregonTrail/Content/Events/Trigger/E_StartDay.json'),'utf8'));
const sw=Object.values(sd.Nodes).find(n=>JSON.stringify(n.Condition)===JSON.stringify(['IsScenarioType',out.nativeMap.campaigns[0].scenario]));
assert(sw,'campaign switch on the morning event');
// The morning event runs as a quest of its own, started and re-armed by itself (campaign-story.mjs).
assert.equal(sd.Quest,'ZZStudioStory');
assert.deepEqual(sd.Nodes[sd.StartNode],{EditorPosition:[0,0],NextEvent:'Trigger/E_StartDay',Next:'SetLocal#2'});
assert(!JSON.stringify(sd).includes('"GetQuestValue","S01_Winter"'),'progress reads moved to the story quest');
const gdb=JSON.parse(fs.readFileSync(path.join(unpacked,'TheOregonTrail/Content/DB/GameDB.json'),'utf8'));
assert(gdb.Quests.ZZStudioStory&&gdb.QuestStartEvents['ZZStudioStory#Trigger/E_StartDay']&&gdb.QuestVariables['ZZStudioStory#SearchCount'],'story quest registered');
assert(gdb.QuestStartEvents['S01_Winter#Scenario/E_S1_Winter_Scenario'],'stock quest rows kept');
console.log('morning event runs as quest ZZStudioStory');
fs.writeFileSync(path.join(root,'project.json'),JSON.stringify(p));
const lab=execFileSync(process.execPath,['work/native-campaign-lab.mjs',path.join(root,'project.json')]).toString();
const trial=JSON.parse(lab.slice(lab.indexOf('{'))).trial,stage=path.join(trial,'stage');
const built=fs.readdirSync(stage,{recursive:true}).filter(f=>fs.statSync(path.join(stage,f)).isFile());
assert(built.some(f=>f.endsWith('E_StartDay.json')));
for(const f of built)assert(fs.readFileSync(path.join(stage,f)).equals(fs.readFileSync(path.join(unpacked,f))),'editor build differs from lab build: '+f);
fs.rmSync(trial,{recursive:true,force:true});
console.log('editor build matches the lab compiler for',built.length,'files');
console.log('campaign story browser test passed');
}catch(e){console.error(e);process.exitCode=1}
finally{
 await b?.close();server.kill();
 await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
})();
