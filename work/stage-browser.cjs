// Browser regression for the stage editor (public/stage-editor.js). Runs a disposable server on its own port
// (GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder, never the live install), opens work/stage-demo.json,
// drags people, adds and changes steps, undoes, plays, and checks what is saved. Needs the people's pictures in
// cache/stage or the lab's game files.
//   node work/stage-browser.cjs [--shots folder]
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/stage-ui-'));
const shots=process.argv.includes('--shots')?process.argv[process.argv.indexOf('--shots')+1]:null;
const PORT=process.env.STUDIO_TEST_PORT||'3598',URL0='http://localhost:'+PORT;
// The test copy's game file, linked and not copied: only for reading people out of it.
const pak=['work','../oregon-trail-modder/work'].map(d=>d+'/native-lab/TheOregonTrail/Content/Paks/pakchunk0-WindowsNoEditor.pak').find(f=>fs.existsSync(f));
if(pak){const d=path.join(root,'TheOregonTrail/Content/Paks');fs.mkdirSync(d,{recursive:true});fs.linkSync(pak,path.join(d,path.basename(pak)))}
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT,GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
const {prepareCampaign}=await import('./lab-expect.mjs');
const get=async u=>(await fetch(URL0+u)).json(),post=async(u,body)=>(await fetch(URL0+u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
const project=prepareCampaign({story:[],...JSON.parse(fs.readFileSync('work/stage-demo.json','utf8'))});
const saved=await post('/api/studio-projects',{...project,profile:(await get('/api/studio-projects')).profile});assert(!saved.error,saved.error);
const looks=(await get('/api/stage-looks')).looks;assert(looks.length>90&&looks.find(l=>l.id==='Farmer_F').poses.includes('Celebrate'));assert(!looks.some(l=>/^(Can|Bottle|Wagon)/.test(l.id)));
assert((await get('/api/stage-picture?look=Farmer_F&pose=Walk')).frames.length>=6);
assert.equal((await fetch(URL0+'/api/stage-sheet?look=Farmer_F&pose=Walk&n=0')).headers.get('content-type'),'image/png');
for(const q of ['look=..%2F..&pose=Idle','look=Farmer_F&pose=constructor','look=constructor&pose=name','prop=constructor','look=Farmer_F&pose=Walk&n=9'])assert.equal((await fetch(URL0+'/api/stage-sheet?'+q)).status,404,q);

b=await chromium.launch({channel:'chrome',headless:true});
const t=await b.newPage({viewport:{width:1500,height:950}});t.setDefaultTimeout(8000);
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());
await t.goto(URL0);await t.getByText(/Story, Trail & Scene Workshop/).first().click();
await t.locator('.journey-project',{hasText:project.title}).click();
await t.getByText(/^Ready to stage\./).waitFor();
const card=n=>t.locator('.sb-node',{hasText:n}).last();
await card('Somebody at the fire').locator('.sb-text').click();
assert.match(await t.locator('.sb-insp',{hasText:'Scene title'}).innerText(),/Stage \(10 steps before the text\)[\s\S]*Mae walks in from the left/i);
await t.getByText('🎬 Open the stage').click();
const se=t.locator('dialog.se'),steps=se.locator('.se-steps>li'),step=x=>se.locator('.se-pick',{hasText:x}).first(),pic=se.locator('.se-pic canvas'),texts=()=>se.locator('.se-pick').allInnerTexts();
await steps.nth(10).waitFor();assert.equal(await steps.count(),11);
const shot=async n=>{if(shots){await t.waitForTimeout(400);await t.screenshot({path:path.join(shots,n+'.png')})}};
// where somebody is on the page, by the same math as the picture
const at=async(x,y,view)=>{const r=await pic.boundingBox(),q=await t.evaluate(([x,y,v])=>stageRules.project(stageRules.lens(stageRules.VIEWS[v]),x,y,100),[x,y,view]);return [r.x+q.x*r.width,r.y+q.y*r.width]};
const drag=async(from,to)=>{await t.mouse.move(...from);await t.mouse.down();await t.mouse.move((from[0]+to[0])/2,(from[1]+to[1])/2,{steps:4});await t.mouse.move(...to,{steps:4});await t.mouse.up()};
// the chosen step's own place moves
await step('Mae walks in').click();await t.waitForTimeout(900);await shot('stage-open');
await drag(await at(700,-120,'near'),await at(900,-200,'near'));
const project1=()=>t.evaluate(()=>null).then(async()=>{await se.getByText('Done',{exact:true}).click();const saved=t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST');await t.getByText('Save draft',{exact:true}).click();assert((await saved).ok());const list=await get('/api/studio-projects');return (list.projects||list).find(p=>p.id===project.id)});
assert.equal(await steps.count(),11);
// dragging somebody else adds a walk after the chosen step; a click offers what they can do
await drag(await at(275,-10,'near'),await at(420,-200,'near'));
assert.equal(await steps.count(),12);assert.match((await texts())[4],/Ray walks over/);
await t.mouse.click(...await at(900,-200,'near'));await se.locator('.se-say').getByText('Speak').click();
await se.locator('.se-form textarea').fill('Well, well, well.');
assert.match((await texts())[5],/Mae: “Well, well, well\.”/);assert.equal(await steps.count(),13);await shot('stage-say');
// what is wrong is said at its step
await se.locator('.se-form textarea').fill('');assert.match(await se.locator('.se-form .bad').innerText(),/write what is said/);
await se.locator('.se-form textarea').fill('Well, well, well.');assert.equal(await se.locator('.se-form .bad').isVisible(),false);
// every kind of step can be added
for(const n of ['Come in','Walk','Speak','Pose','Leave','Camera','Wait','Fade','Effect','Object','Sound','Shake'])await se.locator('.se-add button',{hasText:n}).click();
assert.equal(await steps.count(),25);
assert.match(await se.innerText(),/The stage is left black/);
for(let i=0;i<12;i++)await se.getByText('↶ Undo').click();
assert.equal(await steps.count(),13);assert.doesNotMatch(await se.innerText(),/left black/);
// somebody new comes in, with another look
await step('Then the scene').click();await se.getByText('＋ New person').click();
const last=se.locator('.se-cast').last();await last.locator('input').fill('Officer Pete');await last.locator('input').press('Tab');
await se.locator('.se-cast').last().locator('select').selectOption('Dragoon_Male_01');
// order, the same time, a longer bubble with the grip on the timeline
await step('Well, well').click();await se.locator('.se-form .check input').check();assert(await steps.nth(6).evaluate(e=>e.classList.contains('with')));
await se.getByText('↓ Later').click();assert.match((await texts())[6],/Well, well/);await se.getByText('↑ Earlier').click();
const grip=await se.locator('.se-block.on i').boundingBox();await drag([grip.x+3,grip.y+9],[grip.x+90,grip.y+9]);
assert(+await se.locator('.se-form input[type=number]').inputValue()>2);
// play it to the end: the scene's text comes
await se.getByText('⏮ From the start').click();await t.waitForTimeout(2500);await shot('stage-play');
assert.match(await se.locator('output').innerText(),/^[2-5]\.\d of/);await se.getByText('❚❚ Pause').click();
const p2=await project1(),s2=p2.scenes[0];
assert.equal(p2.cast.at(-1).name,'Officer Pete');assert.equal(p2.cast.at(-1).look,'Dragoon_Male_01');
const mae=s2.stage[3];assert(Math.abs(mae.at.x-900)<=20&&Math.abs(mae.at.y+200)<=20,JSON.stringify(mae));
assert.equal(s2.stage[4].who,'p1');assert(Math.abs(s2.stage[4].to.x-420)<=20,JSON.stringify(s2.stage[4]));
assert.equal(s2.stage[5].text,'Well, well, well.');assert.equal(s2.stage[5].wait,false);
const check=await post('/api/campaign-check',p2);assert(check.ok,check.error);
// the play-through plays the stage first, then shows the page
await t.getByText('▶ Play from the start').first().click().catch(()=>t.getByText(/▶ Play/).first().click());
await t.locator('.se-play canvas').waitFor();await shot('stage-through');await t.getByText('Skip ▸').click();
await t.locator('.sp .gs-frame').waitFor();assert.match(await t.locator('.sp').innerText(),/▶ Stage/);
// the example file itself, imported the way a person does it, keeps its stage and its people
await t.goto(URL0);await t.getByText(/Story, Trail & Scene Workshop/).first().click();await t.locator('.journey-project').first().waitFor();
await t.locator('#importJourneyInput').setInputFiles(path.resolve('work/stage-demo.json'));
await t.locator('.journey-project',{hasText:'(copy)'}).waitFor();await card('Somebody at the fire').locator('.sb-text').click();
await t.getByText('🎬 Open the stage').click();await steps.nth(10).waitFor();assert.equal(await steps.count(),11);
assert.deepEqual(await se.locator('.se-cast input').evaluateAll(l=>l.map(x=>x.value)),JSON.parse(fs.readFileSync('work/stage-demo.json','utf8')).cast.map(c=>c.name));
console.log('stage editor: all checks passed');
}finally{await b?.close();server.kill();await new Promise(r=>setTimeout(r,300));fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
