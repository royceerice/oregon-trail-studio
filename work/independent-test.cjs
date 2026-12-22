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
await t.getByText(/Story, Trail & Scene Workshop/).first().click();


const click=x=>t.getByText(x,{exact:true}).click();
await click('＋ Independent trail');
for(let i=0;i<3;i++)await click('＋ Town');
await click('＋ Connection');
await t.getByLabel('Road miles').first().fill('7');
await t.getByLabel('Town 2',{exact:true}).fill('Ash Ford');
await t.getByLabel('Arrival text').nth(1).fill('Ring the bell');
const wait=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
await click('Save trail');
const reply=await (await wait).json();assert.equal(reply.project.mode,'independent');
assert.equal(new Set(reply.project.routes.map(r=>r.id)).size,3);
const sent=t.waitForResponse(r=>r.url().endsWith('/api/game-trail'));
await click('Send to game map (experimental)');
assert((await sent).ok());
const text=fs.readFileSync(path.join(root,'workspace/game-trail.txt'),'utf8');
assert(text.includes('R|1|2|7|')&&text.includes('|Ash Ford|Ring the bell'));
await click('Travel');
await click('Depart → Ash Ford · 7 mi');
await click('Travel 1 mi');
await click('Back to editor');await click('Travel');
await t.getByText(/6 mi left/).waitFor();
const meter=x=>fs.writeFileSync(path.join(root,'workspace/meter-output.txt'),x);
await click('Follow game mileage');meter('11 90');
await t.getByText(/Game meter 90 /).waitFor();
meter('11 93');await t.getByText(/3 mi left/).waitFor();
meter('12 200');await t.getByText(/Game meter 200 /).waitFor();
await t.getByText(/3 mi left/).waitFor();
meter('12 210');await t.getByText('Ring the bell').waitFor();
await click('Depart → Town 3 · 10 mi');await click('Finish road');
await t.getByText(/17 mi traveled/).waitFor();await t.getByText('Trail complete').waitFor();
await click('Restart trip');await click('Depart → Town 3 · 10 mi');await click('Finish road');
await t.getByText(/10 mi traveled/).waitFor();
assert(!fs.existsSync(path.join(root,'workspace/profiles/Default/active-journey.json')));
console.log('Independent roads, fork, mileage, resume, session change and arrivals passed');
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
