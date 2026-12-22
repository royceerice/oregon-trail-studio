const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=fs.mkdtempSync(path.resolve('work/trial/test-'));
console.log(root);
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'3596',GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
b=await chromium.launch({channel:'chrome',headless:true});
let t=await b.newPage();t.setDefaultTimeout(4500);
t.on('pageerror',e=>console.log('PAGE',e.message));t.on('dialog',d=>d.accept());


await t.goto('http://localhost:3596');
await t.getByText(/Relationships & Story/).first().click();
const sliders=t.locator('#familyLedger input');
await sliders.first().waitFor();
assert.equal(await sliders.count(),18);
await sliders.first().evaluate(x=>{x.value=89;x.dispatchEvent(new Event('input'))});
const response=t.waitForResponse(r=>r.url().endsWith('/api/relationships')&&r.request().method()==='POST');
await t.locator('#saveRelBtn').click();
const result=await (await response).json();assert(result.ok,JSON.stringify(result));
assert.equal((await (await t.request.get('http://localhost:3596/api/relationships')).json()).config.startMeters['0_1'].bond,89);
await t.route('**/api/relationships/readings',r=>r.fulfill({json:{time:Date.now(),values:Array(6).fill(1030301+32)}}));
await t.locator('#familyLedger progress').first().waitFor();
assert.equal(await t.locator('#familyLedger progress').count(),18);
console.log('18 sliders, profile save, live reading fixture passed');
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
