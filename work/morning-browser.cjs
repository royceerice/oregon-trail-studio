const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=fs.mkdtempSync(path.resolve('work/trial/test-'));
console.log(root);
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'3597',GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
b=await chromium.launch({channel:'chrome',headless:true});
let t=await b.newPage();t.setDefaultTimeout(4500);
t.on('pageerror',e=>console.log('PAGE',e.message));t.on('dialog',d=>d.accept());


await t.goto('http://localhost:3597');
await t.getByText(/Relationships & Story/).first().click();
await t.locator('#familyLedger progress').first().waitFor({timeout:26000});
const values=await t.locator('#familyLedger progress').evaluateAll(list=>list.map(p=>p.value));
assert.deepEqual(values,process.argv.includes("--profile")?[80,5,75,5,55,0,70,0,0,45,30,60,35,0,0,55,15,0]:[80,5,75,0,0,0,70,0,0,45,30,60,35,0,0,5,55,0]);
await t.waitForFunction(()=>document.querySelector('#familyLedger progress')?.value===88,null,{timeout:14000});
console.log('Live 18 readings, Bond 80 -> 88');
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
