const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=fs.mkdtempSync(path.resolve('work/trial/test-'));
console.log(root);
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:process.env.STUDIO_TEST_PORT||'3498',GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
b=await chromium.launch({channel:'chrome',headless:true});
let t=await b.newPage();t.setDefaultTimeout(4500);
t.on('pageerror',e=>console.log('PAGE',e.message));t.on('dialog',d=>d.accept());
await t.goto('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'');
const click=x=>t.getByText(x,{exact:true}).first().click();
await t.getByText(/Story, Trail & Scene Workshop/).first().click();
await click('＋ Playable example');await click('Preview');await click('Unhitch the team and take the skiff');await t.getByText('The ferryman',{exact:true}).waitFor();await click('Back');await click('Climb the ridge to scout');await click('Restart');
await click('Story');await click('＋ Add beat');await click('Scenes');await click('Branch outline · jump to a scene');
await click('Trail');await t.getByLabel('Replace map background in game').selectOption('Global');
await click('Preview game artwork');await t.locator('canvas').first().waitFor();
const pin=t.locator('.map-point').first();await pin.scrollIntoViewIfNeeded();let box=await pin.boundingBox();await t.mouse.move(box.x+10,box.y+10);await t.mouse.down();await t.mouse.move(box.x+55,box.y+22);await t.mouse.up();
await click('Overview');
for(const mode of ['daily','trail','miles']){
 await t.getByLabel('In-game playback').selectOption(mode);
 const response=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
 await click('Save & stage for build');let result=await (await response).json();assert(result.ok,result.error);
 assert(result.project.trail[0].x!==74);
 if(mode==='miles')fs.cpSync('workspace/profiles/Default/staging',path.join(root,'workspace/profiles/Default/staging'),{recursive:true});
 let out=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();assert(out.ok,out.error);
 const files=execFileSync('tools/repak.exe',['list',out.outPak],{encoding:'utf8'});assert(/GameDB/i.test(files));assert(files.includes('T_Map_Global_Background.uexp'));
 const unpack=path.join(root,mode);execFileSync('tools/repak.exe',['unpack','--output',unpack,out.outPak]);
 const base=path.join(unpack,'TheOregonTrail/Content/');
 const sd=JSON.parse(fs.readFileSync(base+'Events/Trigger/E_StartDay.json'));assert.equal(sd.Tags.length,20);
 assert.equal(sd.Quest,'ZZStudioStory');assert(!JSON.stringify(sd).includes('TheBand'));assert(JSON.stringify(sd).includes('SearchCount'));
 assert.deepEqual(sd.Nodes['IfElse#19999'].Condition,['Not',['IsScenarioType','S01_Winter']]);
 const csv=fs.readFileSync(base+'StringTables/Events/ST_Events.csv','utf8');assert(csv.includes('Ash Ford'));
 assert.equal(JSON.stringify(sd).includes('GetLocationPreviousDistance'),mode!=='daily');
 assert(!fs.readFileSync(base+'UI/Map/Backgrounds/T_Map_Global_Background.uexp').equals(fs.readFileSync('cache/extracted/TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_Global_Background.uexp')));
 console.log(mode,out.size,'passed');
}
await t.reload();await t.getByText(/Story, Trail & Scene Workshop/).first().click();await click('Unstage journey');const dl=t.waitForEvent('download');await click('Export JSON');const filename=await (await dl).path();
await t.locator('#importJourneyInput').setInputFiles(filename);
await t.getByRole('heading',{name:'The Bell at Ash Ford (copy)'}).waitFor();
await click('Trail');await click('＋ Add stop');await t.getByLabel('Stop',{exact:true}).last().fill('Pine Creek');
await click('Scenes');await click('＋ Add scene');await click('＋ Choice');
await click('Overview');await click('Make a copy');await click('＋ New Journey');
await click('Roads');
await t.locator('#journeyEditor select').first().selectOption('Map_2_05_Default');
await click('Create new journey from layout');await click('Preview');await click('Stop 1 · 10 mi');
await click('Overview');
const staged=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
await click('Save & stage for build');const report=await (await staged).json();assert(report.ok,report.error);assert.equal(report.project.routes.length,10);
const packed=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();assert(packed.ok,packed.error);
console.log('UI and forked route build passed')
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
