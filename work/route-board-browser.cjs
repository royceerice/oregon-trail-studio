// Browser regression for the campaign Journey flow (public/route-board.js). Starts a disposable
// server on port 3498 (GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder, never the live
// install), makes a starter campaign and edits its structure only with the mouse on the board:
// drag a town's dot to empty space (new town + road), drag it onto a town (new road), edit a road,
// split and join legs, reverse a road, remove a town with its roads, then stages it. After each
// change the editor's server check (/api/campaign-check) must agree.
//   node work/route-board-browser.cjs
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/route-ui-'));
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
const flow=t.locator('.rb-wrap');
await flow.waitFor();
const town=name=>flow.locator('.rb-town',{has:t.locator('.sb-head span',{hasText:new RegExp('^'+name+'$')})});
const labels=()=>flow.locator('.rb-label').allInnerTexts();
const heads=async()=>(await flow.locator('.sb-lane-head b').allInnerTexts());
// The server check after each render: "Ready to stage." or "Not ready: …".
const check=async ok=>{const c=t.locator('p[data-ok]');await c.waitFor();const text=await c.innerText();assert.equal(await c.getAttribute('data-ok'),ok?'yes':'no',text);return text};
const box=async l=>{await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();assert(r,'not visible');return r};
const center=r=>[r.x+r.width/2,r.y+r.height/2];
async function dragTo(from,[x,y]){await t.mouse.move(...from);await t.mouse.down();for(let i=1;i<=12;i++)await t.mouse.move(from[0]+(x-from[0])*i/12,from[1]+(y-from[1])*i/12);await t.mouse.up()}

assert.equal(await flow.locator('.rb-town').count(),3);
assert.deepEqual((await labels()).sort(),['12 mi · River Road','15 mi · Ridge Road']);
assert.deepEqual(await heads(),['Leg 1','Drop here for a new town']);
assert.equal(await town('First Landing').locator('.sb-tag.start').count(),1);
assert.equal(await town('Journey End').locator('.rb-tag-finish').count(),1);
await check(true);
console.log('starter campaign: 3 towns, 2 roads, 1 leg');

// Drag Middle Crossing's dot to empty space: a new town with a road to it, a dead end for now.
{const view=await box(flow.locator('.sb-scroll')),from=center(await box(town('Middle Crossing').locator('.rb-port')));
 await dragTo(from,[from[0]+40,view.y+view.height-50]);}
await town('Town 4').waitFor();
await flow.locator('.sb-insp').getByLabel('Town name').fill('Hawk Rest');
await flow.locator('.sb-insp').getByLabel('Town name').press('Tab');
await town('Hawk Rest').waitFor();
console.log('new town:',await check(false));
// Then drag Hawk Rest's dot onto Journey End: the campaign is valid again.
await dragTo(center(await box(town('Hawk Rest').locator('.rb-port'))),center(await box(town('Journey End').locator('.sb-text'))));
await flow.locator('.rb-label.sel').waitFor();
await check(true);
assert.equal(await flow.locator('.rb-label').count(),4);
// Edit the selected road's miles.
await flow.locator('.sb-insp').getByLabel('Miles').fill('7');await flow.locator('.sb-insp').getByLabel('Miles').press('Tab');
await flow.locator('.rb-label',{hasText:'7 mi · Trail'}).waitFor();
console.log('roads:',(await labels()).sort().join(', '));

// Split the leg at Middle Crossing, then join it again.
await town('Middle Crossing').locator('.sb-text').click();
await flow.locator('.sb-insp').getByText('End leg 1 here').click();
await flow.locator('.sb-lane-head b',{hasText:'Leg 2'}).waitFor();
assert.deepEqual((await heads()).slice(0,2),['Leg 1','Leg 2']);
assert.equal(await town('Middle Crossing').locator('.rb-tag-end').count(),1);
const split=await check(true);
assert.match(split,/Leg 1: First Landing · Middle Crossing/);assert.match(split,/Leg 2: Middle Crossing · .*Journey End/);
console.log('split:',split.replace(/\n/g,' | '));
await town('Middle Crossing').locator('.sb-text').click();
await flow.locator('.sb-insp').getByText('Join legs 1 and 2').click();
await t.waitForFunction(()=>document.querySelectorAll('.rb-wrap .sb-lane-head b').length===2);
await check(true);

// Reversing River Road cuts the start off; reversing it back fixes it.
await flow.locator('.rb-label',{hasText:'River Road'}).click();
await flow.locator('.sb-insp').getByText('Reverse',{exact:true}).click();
console.log('reversed:',await check(false));
await flow.locator('.rb-label',{hasText:'River Road'}).click();
await flow.locator('.sb-insp').getByText('Reverse',{exact:true}).click();
await check(true);

// Remove Hawk Rest with its two roads.
await town('Hawk Rest').locator('.sb-text').click();
await flow.locator('.sb-insp').getByText('Remove town').click();
await t.waitForFunction(()=>document.querySelectorAll('.rb-wrap .rb-town').length===3);
assert.deepEqual((await labels()).sort(),['12 mi · River Road','15 mi · Ridge Road']);
await check(true);

// Add it back and stage: the staged campaign carries the board's edits.
{const view=await box(flow.locator('.sb-scroll')),from=center(await box(town('First Landing').locator('.rb-port')));
 await dragTo(from,[from[0]+60,view.y+view.height-50]);}
await flow.locator('.sb-insp').getByLabel('Town name').fill('Cold Spring');await flow.locator('.sb-insp').getByLabel('Town name').press('Tab');
await dragTo(center(await box(town('Cold Spring').locator('.rb-port'))),center(await box(town('Middle Crossing').locator('.sb-text'))));
await check(true);
const staged=t.waitForResponse(r=>r.url().endsWith('/api/studio-projects')&&r.request().method()==='POST');
await t.getByText('Stage campaign',{exact:true}).click();
const reply=await (await staged).json();assert(reply.ok,reply.error);
const list=JSON.parse(fs.readFileSync(path.join(root,'workspace/profiles/Default/active-campaigns.json'),'utf8'));
const p=list[0],name=id=>p.trail.find(x=>x.id===id).name;
assert.deepEqual(p.trail.map(x=>x.name),['First Landing','Middle Crossing','Journey End','Cold Spring']);
assert.deepEqual(p.routes.map(r=>name(r.from)+'>'+name(r.to)).sort(),['Cold Spring>Middle Crossing','First Landing>Cold Spring','First Landing>Middle Crossing','Middle Crossing>Journey End']);
console.log('staged with',p.trail.length,'towns and',p.routes.length,'roads');
console.log('journey flow browser test passed');
}catch(e){console.error(e);process.exitCode=1}
finally{
 await b?.close();server.kill();
 await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
})();
