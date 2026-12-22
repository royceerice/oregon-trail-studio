// Browser regression for the Studio campaign editor (public/campaign-editor.js). Starts a disposable
// server on port 3498 (GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder, never the live
// install), builds a two-leg campaign only through the editor UI, stages and builds it, and checks
// the pack. It then compiles the saved project with work/native-campaign-lab.mjs and requires the
// same files, and leaves StudioCampaign_P.pak + campaign-expect.txt in the trial folder for
//   powershell -File work/test-campaign.ps1 -Pack <trial>\StudioCampaign_P.pak -Expect <trial>\campaign-expect.txt
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/campaign-ui-'));
console.log(root);
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:process.env.STUDIO_TEST_PORT||'3498',GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
b=await chromium.launch({channel:'chrome',headless:true});
const t=await b.newPage({viewport:{width:1400,height:1000}});t.setDefaultTimeout(8000);
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());
await t.goto('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'');
await t.getByText(/Story, Trail & Scene Workshop/).first().click();
const click=x=>t.getByText(x,{exact:true}).click();
const ready=async()=>{await t.getByText(/^Ready to stage\./).waitFor();};
const label=(x,n=0)=>t.getByLabel(x,{exact:true}).nth(n);
// A select label's text runs into its options ("MonthJanuary..."), so match the prefix.
const pick=(x,n=0)=>t.getByLabel(new RegExp('^'+x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![a-z])')).nth(n);
// Text fields redraw the editor when they lose focus, so leave each one with Tab.
const type=async(x,value,n=0)=>{await label(x,n).fill(String(value));await label(x,n).press('Tab');};
const png=async p=>({name:path.basename(p)+'.png',mimeType:'image/png',buffer:await (await t.request.get('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/texture?path='+p)).body()});

await click('＋ Native campaign');
await ready();
await type('Journey title','Hawk Rest Road');
await type('Description','A short journey from the landing to the end of the trail by way of Hawk Rest.');
await type('Objective','Reach Journey End with everyone aboard.');
await pick('Difficulty label').selectOption('Hard');
await pick('Card picture').selectOption('S_Main_Journey_GreatPlains');
await t.getByLabel(/Custom card picture/).setInputFiles(await png('TheOregonTrail/Content/UI/Main/Backgrounds/T_Main_Journey_GreatPlains'));
await t.getByText('Remove custom picture').waitFor();

for(const [k,v] of [['Year (1800–2100)',1850],['Day (1–28)',3],['Hour (0–23)',9],['Money ($)',777],['Oxen (0–9)',5]])await type(k,v);
await pick('Month').selectOption('May');
await pick('Wagon').selectOption('SmallConestogaWagon');
await pick('Pace').selectOption('Strenuous');
await click('＋ Supply');
await type('Count',30,1);
await pick('Travellers').selectOption('fixed');
await type('Traveller 1','Ada');
await pick('Class').selectOption('Banker');
// One to four travellers: down to two, then the others back.
await t.getByText('Remove traveller',{exact:true}).nth(3).click();await t.getByText('Remove traveller',{exact:true}).nth(2).click();
assert.equal(await t.locator('label',{hasText:/^Traveller \d/}).count(),2);
await click('＋ Traveller');await click('＋ Traveller');
assert.equal(await t.getByText('＋ Traveller',{exact:true}).count(),0,'four at most');

await click('＋ Town');
await type('Town 4','Hawk Rest');
// Roads: First → Middle, Middle → Hawk, Hawk → End, Middle → End (the probe takes the first road).
await pick('To',1).selectOption({label:'Hawk Rest'});
await click('＋ Road');
await pick('From',2).selectOption({label:'Hawk Rest'});
await pick('To',2).selectOption({label:'Journey End'});
await type('Miles',9,2);
await type('Road name','Hawk Trail',2);
await click('＋ Road');
await pick('From',3).selectOption({label:'Middle Crossing'});
await pick('To',3).selectOption({label:'Journey End'});
await type('Road name','Long Way Round',3);
await ready();

await click('＋ Leg');
await pick('Ends at').selectOption({label:'Middle Crossing'});
await ready();
await type('Leg name','Landing Country');
await type('Leg name','Hawk Hills',1);
await pick('Map background',1).selectOption('LegS05');
await t.getByLabel(/Custom background/).first().setInputFiles(await png('TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_LegS03_Background'));
await t.getByText(/^Restore Oregon Trail leg 1$/).waitFor();
// Leg 2 markers: Middle Crossing, Hawk Rest, Journey End.
await pick('Map marker',3).selectOption('Leg1_KansasRiverCrossing');
await t.getByLabel(/Custom marker image/).nth(1).setInputFiles(await png('TheOregonTrail/Content/UI/Map/Map_Atlas_01/T_Map_Location_FortKearny'));
await t.getByText('Remove image').waitFor();

const boards=t.locator('#journeyEditor .journey-map');
const drag=async(from,to)=>{await t.mouse.move(from.x,from.y);await t.mouse.down();await t.mouse.move(to.x,to.y,{steps:6});await t.mouse.up();};
const centre=async l=>{const r=await l.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
// Move First Landing to 70% / 30% of the leg-1 map.
await boards.nth(0).scrollIntoViewIfNeeded();
let box=await boards.nth(0).boundingBox();
await drag(await centre(boards.nth(0).locator('.map-point').first()),{x:box.x+box.width*.70,y:box.y+box.height*.30});
// Bend the roads into Journey End on the leg-2 map by 15% of the map height.
await boards.nth(1).scrollIntoViewIfNeeded();
box=await boards.nth(1).boundingBox();
const knob=boards.nth(1).locator('.bend-handle[title*="Journey End"]');
const k0=await centre(knob);
await drag(k0,{x:k0.x,y:k0.y-box.height*.15});
const k1=await centre(knob);
assert(Math.abs(k0.y-k1.y-box.height*.15)<3,'bend handle did not follow the pointer');
await t.getByText('Save draft',{exact:true}).click();
await ready();

const staged=t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST');
await click('Stage campaign');
const reply=await (await staged).json();assert(reply.ok,reply.error);
const p=reply.project,c=p.campaign,id=n=>p.trail.find(x=>x.name===n).id;
assert.equal(p.mode,'campaign');assert.equal(p.title,'Hawk Rest Road');
assert.deepEqual([c.year,c.month,c.day,c.hour,c.money,c.oxen,c.wagon,c.pace,c.difficulty,c.card].map(String),['1850','May','3','9','777','5','SmallConestogaWagon','Strenuous','Hard','S_Main_Journey_GreatPlains']);
assert.deepEqual(c.supplies.map(s=>s.item+':'+s.count),['Flour:100','ItemAmmo:30']);
assert.deepEqual(c.party.map(m=>m.name+'/'+m.class),['Ada/Banker','Silas/Carpenter','Hattie/Physician','Mercy/Farmer']);
assert.deepEqual([c.cardArt.width,c.cardArt.height,Buffer.from(c.cardArt.pixels,'base64').length],[839,839,839*839*4]);
assert.deepEqual(p.legs.map(l=>l.end),[id('Middle Crossing'),id('Journey End')]);
assert.deepEqual(p.legs.map(l=>l.name),['Landing Country','Hawk Hills']);
assert.deepEqual(p.legs.map(l=>l.map.base),['LegS01','LegS05']);
assert.equal(Buffer.from(p.legs[0].map.pixels,'base64').length,1024*668*4);
const first=p.legs[0].map.towns[id('First Landing')];
assert(Math.abs(first.x-70)<1.5&&Math.abs(first.y-30)<1.5,'pin position not saved '+JSON.stringify(first));
assert(p.legs[1].map.towns[id('Journey End')].bend,'bend not saved');
assert.equal(p.legs[1].map.towns[id('Hawk Rest')].marker,'Leg1_KansasRiverCrossing');
assert.equal(p.legs[0].map.towns[id('Middle Crossing')].art.width,256);
// Numbers are stored as numbers, not text.
assert.deepEqual([c.year,c.day,c.hour,c.money,c.oxen,c.supplies[1].count,p.routes.find(r=>r.road==='Hawk Trail').miles].map(x=>typeof x),Array(7).fill('number'));
// Pins nobody dragged follow their leg's towns, so editing roads and leg ends never stacks two towns:
// leg 2 (Middle Crossing, Hawk Rest, Journey End) uses the default spread; the dragged First Landing pin
// and the bent Journey End pin are no longer automatic.
const pin2=p.legs[1].map.towns;
assert.deepEqual([pin2[id('Middle Crossing')],pin2[id('Hawk Rest')]].map(q=>[q.x,q.y,q.auto]),[[85,36,true],[50,64,true]]);
assert(!pin2[id('Journey End')].auto&&!first.auto,'placed pins must stay where they were put');
assert(!p.legs[0].map.towns[id('Hawk Rest')],'leg 1 keeps no automatic pin for a town outside it');
console.log('editor staged',p.title,'with',p.trail.length,'towns,',p.routes.length,'roads,',p.legs.length,'legs');

const mods=path.join(root,'TheOregonTrail/Content/Paks/~mods');fs.mkdirSync(mods,{recursive:true});
const out=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();
assert(out.ok,out.error);
const unpacked=path.join(root,'unpacked');
execFileSync('tools/repak.exe',['unpack','-q','--output',unpacked,out.outPak]);
const db=require(path.join(unpacked,'TheOregonTrail/Content/DB/GameDB.json'));
const orig=require('../cache/extracted/TheOregonTrail/Content/DB/GameDB.json');
for(const [k,rows] of Object.entries(orig)){
 assert.deepStrictEqual(Object.keys(db[k]).slice(0,Object.keys(rows).length),Object.keys(rows));
 for(const [rid,row] of Object.entries(rows))assert.deepStrictEqual(db[k][rid],row);
}
const scn=db.Scenarios[out.nativeMap.campaigns[0].scenario];
assert.deepEqual([scn.StartYear,scn.StartMonth,scn.StartDay,scn.StartHour,scn.OxenCount,scn.Wagon,scn.Pace,scn.Difficulty],[1850,'May',3,9,5,'SmallConestogaWagon','Strenuous','Hard']);
assert.equal(db.ScenarioInventoryItems[scn.Inventory+'#Money'].Count,777);
const files=fs.readdirSync(path.join(unpacked,'TheOregonTrail/Content/Studio/Map'));
for(const re of [/^T_StudioCard_/,/^S_StudioCard_/,/^S_StudioMarker_/,/^WBP_Studio.*000001\.uasset$/,/^WBP_Studio.*000002\.uasset$/])assert(files.some(f=>re.test(f)),'missing '+re);
assert(fs.existsSync(path.join(unpacked,'TheOregonTrail/Content/UI/Map/WBP_Map_Base_Layout.uasset')),'curved roads need the patched base layout');
console.log('built',out.size,'bytes; stock rows preserved; scenario',out.nativeMap.campaigns[0].scenario);

// The lab compiler must produce the same files for the saved project.
fs.writeFileSync(path.join(root,'project.json'),JSON.stringify(p));
const lab=execFileSync(process.execPath,['work/native-campaign-lab.mjs',path.join(root,'project.json')]).toString();
const trial=JSON.parse(lab.slice(lab.indexOf('{'))).trial,stage=path.join(trial,'stage');
const built=fs.readdirSync(stage,{recursive:true}).filter(f=>fs.statSync(path.join(stage,f)).isFile());
for(const f of built)assert(fs.readFileSync(path.join(stage,f)).equals(fs.readFileSync(path.join(unpacked,f))),'editor build differs from lab build: '+f);
fs.copyFileSync(out.outPak,path.join(root,'StudioCampaign_P.pak'));
fs.copyFileSync(path.join(trial,'campaign-expect.txt'),path.join(root,'campaign-expect.txt'));
fs.rmSync(trial,{recursive:true,force:true});
console.log('editor build matches the lab compiler for',built.length,'files');

// Combined pack: stage a native branch next to the campaign. The editor shows they are built together,
// restaging the campaign keeps the branch staged, and one build holds both.
const {demoMapOptions}=await import('./lab-expect.mjs');
const branch={...JSON.parse(fs.readFileSync('workspace/profiles/Default/studio-projects/ash-ford-independent.json','utf8')),id:'ui-branch-test',title:'Ash Ford Branch',mode:'branch',nativeMap:demoMapOptions(),story:[],scenes:[],profile:'Default',action:'stage'};
const api=async(u,body)=>{const r=await fetch('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+''+u,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const j=await r.json();assert(r.ok,j.error);return j};
const both=await api('/api/studio-projects',branch);
assert.deepEqual([both.staged,both.campaigns],['ui-branch-test',[p.id]]);
await t.reload();await t.getByText(/Story, Trail & Scene Workshop/).first().click();
await t.getByText('◆ Ash Ford Branch',{exact:true}).waitFor();
await t.getByText('◆ Hawk Rest Road',{exact:true}).click();
await t.getByText('Staged · built together with journey Ash Ford Branch.',{exact:true}).waitFor();
const restaged=t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST');
await click('Restage campaign');
const again=await (await restaged).json();
assert.deepEqual([again.staged,again.campaigns],['ui-branch-test',[p.id]],'restaging the campaign must keep the branch staged');
const combined=await api('/api/build-mod',{});
assert.equal(combined.nativeMap.campaigns[0].scenario,out.nativeMap.campaigns[0].scenario);
assert(combined.nativeMap.order?.some(o=>o.label==='Ash Ford'),'branch map missing from the combined build');
const unpacked2=path.join(root,'unpacked-combined');execFileSync('tools/repak.exe',['unpack','-q','--output',unpacked2,combined.outPak]);
const db2=JSON.parse(fs.readFileSync(path.join(unpacked2,'TheOregonTrail/Content/DB/GameDB.json'),'utf8'));
assert(db2.Scenarios[combined.nativeMap.campaigns[0].scenario]&&Object.keys(db2.LegLocations).some(k=>/^Leg1#ZZStudioTown/.test(k)),'combined database');
// The campaign's own generated files are the same as in its solo build.
for(const f of fs.readdirSync(path.join(unpacked,'TheOregonTrail/Content/Studio/Map')).filter(f=>/^(WBP_Studio|T_Studio|S_StudioCard|T_StudioCard)/.test(f)))
 assert(fs.readFileSync(path.join(unpacked,'TheOregonTrail/Content/Studio/Map',f)).equals(fs.readFileSync(path.join(unpacked2,'TheOregonTrail/Content/Studio/Map',f))),'campaign file changed in the combined build: '+f);
console.log('combined with a branch:',combined.size,'bytes,',combined.nativeMap.files.length,'native files');
console.log('campaign browser test passed');
}catch(e){console.error(e);process.exitCode=1;try{const page=(await b.contexts()[0]?.pages())?.[0];console.error('EDITOR TEXT:\n'+(await page.locator('#journeyEditor').innerText()).slice(0,1500))}catch{}}
finally{await b?.close();server.kill()}
})();
