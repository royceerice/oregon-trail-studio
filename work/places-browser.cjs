// Browser regression for the looks of a campaign's roads and towns, and the weather of its scenes.
// Runs a disposable server on its own port 3599 (GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder,
// never the live install): imports the project work/places-demo.json, changes a town's and a road's look
// and a scene's weather in the editor, stages, and checks the staged database and events.
//   node work/places-browser.cjs [--shots folder]
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/places-ui-'));
const shots=process.argv.includes('--shots')?process.argv[process.argv.indexOf('--shots')+1]:null;
const PORT=process.env.STUDIO_TEST_PORT||'3599',URL0='http://localhost:'+PORT;
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT,GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
const post=async(u,body)=>{const r=await fetch(URL0+u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return r.json()};
const project={story:[],...JSON.parse(fs.readFileSync('work/places-demo.json','utf8'))};
project.scenes.find(s=>s.title==='A familiar hat').weather='heat'; // an old choice, no longer in the menu
delete project.campaign.cardArt;for(const l of project.legs)for(const pin of Object.values(l.map?.towns||{}))delete pin.art;
const saved=await post('/api/studio-projects',{...project,profile:(await (await fetch(URL0+'/api/studio-projects')).json()).profile});assert(!saved.error,saved.error);
// Pictures come from the lab; without any the pickers must still work.
const catalog=await (await fetch(URL0+'/api/campaign-catalog')).json();
assert.equal(catalog.scenery.roads.length,37);assert.equal(catalog.scenery.towns.length,61);
for(const [q,want] of [['kind=road&id=..%2F..%2Fserver',404],['kind=town&id=constructor',404],['kind=x&id=Desert',404]])assert.equal((await fetch(URL0+'/api/scenery?'+q)).status,want,q);
for(const p of catalog.pictures){const [k,...id]=p.split('-');assert.equal((await fetch(URL0+'/api/scenery?kind='+k+'&id='+encodeURIComponent(id.join('-')))).status,200,p)}

b=await chromium.launch({channel:'chrome',headless:true});
const t=await b.newPage({viewport:{width:1400,height:1000}});t.setDefaultTimeout(8000);
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());
await t.goto(URL0);await t.getByText(/Story, Trail & Scene Workshop/).first().click();
await t.locator('.journey-project',{hasText:project.title}).click();
await t.getByText(/^Ready to stage\./).waitFor();
const looks=k=>t.locator('.look[data-look='+k+']');
assert.equal(await looks('town').count(),6);assert.equal(await looks('road').count(),6);
assert.match(await looks('town').first().innerText(),/Lake Tahoe/);assert.match(await looks('road').first().innerText(),/California forest/);
// another look for the first town, and the first road back to the usual one
await looks('town').first().click();
assert.equal(await t.locator('.looks .look-card').count(),61);assert.equal(await t.locator('.look-card.on').getAttribute('data-id'),'CT_LakeTahoe');
if(shots)await t.screenshot({path:path.join(shots,'town-looks.png')});
await t.locator('.look-card[data-id=ChimneyRock]').click();
assert.match(await looks('town').first().innerText(),/Chimney Rock/);await t.locator('.looks').waitFor({state:'detached'});
await looks('road').first().click();
if(shots)await t.screenshot({path:path.join(shots,'road-looks.png')});
await t.locator('.look-card[data-id=PrairiesFlat]').click();
// Escape changes nothing
await looks('road').nth(1).click();await t.keyboard.press('Escape');assert.match(await looks('road').nth(1).innerText(),/Prairie hills/);
if(shots){await looks('town').first().scrollIntoViewIfNeeded();await t.screenshot({path:path.join(shots,'editor-towns.png')});await looks('road').first().scrollIntoViewIfNeeded();await t.screenshot({path:path.join(shots,'editor-roads.png')})}
// weather of the opening scene
await t.locator('.sb-node',{hasText:'The rental counter'}).locator('.sb-text').click();
const weather=t.locator('.sb-insp label',{hasText:'Sky and weather'}).locator('select');
const offered=()=>weather.locator('option').allInnerTexts();
assert.equal(await weather.inputValue(),'rain');
// weather that does not show in the game is not offered, but a story that has it keeps it
for(const name of ['Dust in the air','Shimmering heat','Rainbow','Shooting stars','Northern lights'])assert(!(await offered()).some(o=>o.startsWith(name)),name+' is offered');
await t.locator('.sb-node',{hasText:'A familiar hat'}).locator('.sb-text').click();
assert.equal(await weather.inputValue(),'heat');assert((await offered()).includes('Shimmering heat (does not show)'));
await t.locator('.sb-node',{hasText:'The rental counter'}).locator('.sb-text').click();await weather.selectOption('mist');
if(shots){await weather.scrollIntoViewIfNeeded();await t.screenshot({path:path.join(shots,'scene-weather.png')})}
const staged=t.waitForResponse(r=>r.request().method()==='POST'&&r.url().includes('/api/studio-projects'));
await t.getByText('Stage campaign',{exact:true}).click();
const s=await (await staged).json();assert(s.ok,s.error);
const p=s.project||JSON.parse(fs.readFileSync(fs.readdirSync(root,{recursive:true}).map(f=>path.join(root,f)).find(f=>/studio-projects.*\.json$/.test(f)),'utf8'));
assert.equal(p.trail[0].scenery,'ChimneyRock');assert(!('scenery' in p.routes[0]),'the usual look is stored as none');assert.equal(p.routes[1].scenery,'PrairiesHills');assert.equal(p.scenes[0].weather,'mist');assert(p.scenes.some(s=>s.weather==='heat'),'the old choice is kept');
// what the build makes of it
const out=await post('/api/build-mod',{});assert(out.ok,out.error);
const {compileCampaign}=await import('../native-campaign.mjs');
const stage=path.join(root,'check'),camp=compileCampaign(p,stage,'cache/extracted',path.join(root,'ledger'));
const db=JSON.parse(fs.readFileSync(path.join(stage,camp.dbfile),'utf8')),town=camp.ids.get(p.trail[0].id);
assert.equal(db.LocationVisuals[town+'#0'].VisualLink,'ChimneyRock');
assert.equal(db.Routes[camp.routeIds.get(p.routes[1].id)].Region,'HillyPrairies');
const people=Object.entries(db.LocationNPCs).filter(([k])=>k.split('#')[1]===town);
assert(people.length&&people.every(([,v])=>v.TalkEvent==='E_NULL'),'nobody from Fort Kearny talks here');
assert(Object.keys(db.LocationEvents).filter(k=>k.startsWith(town+'#')).every(k=>!/FortKearny/.test(k)),'no Fort Kearny pages');
console.log('places browser test passed; '+catalog.pictures.length+' pictures');
}catch(e){if(shots)try{await b.contexts()[0].pages()[0].screenshot({path:path.join(shots,'failed.png')})}catch{}console.error(e);process.exitCode=1}
finally{await b?.close();server.kill();await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));fs.rmSync(root,{recursive:true,force:true})}
})();
