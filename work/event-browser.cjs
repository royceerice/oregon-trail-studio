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


fs.cpSync('workspace/profiles/Default',path.join(root,'workspace/profiles/Default'),{recursive:true});
await t.goto('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'');
await t.getByText(/Story, Trail & Scene Workshop/).first().click();


const click=x=>t.getByText(x,{exact:true}).click();
await click('＋ Independent trail');
for(let i=0;i<3;i++)await click('＋ Town');
await click('＋ Connection');
await t.getByLabel('Road miles').first().fill('7');
await t.getByLabel('Town 2',{exact:true}).fill('Ash Ford');
await t.getByLabel('Arrival text').nth(1).fill('Ring the bell');

await t.getByLabel('Shop goods').nth(1).selectOption('ItemCoffee');
await t.getByLabel('Price in dollars').nth(1).fill('3');
const wait=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
await click('Stage in-game events');
const reply=await (await wait).json();assert(reply.ok,reply.error);
const mods=path.join(root,'TheOregonTrail/Content/Paks/~mods');fs.mkdirSync(mods,{recursive:true});
const out=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();assert(out.ok,out.error);
execFileSync('tools/repak.exe',['unpack','--output',path.join(root,'unpacked'),out.outPak]);
execFileSync(process.execPath,['work/verify-events.mjs',path.join(root,'unpacked')],{stdio:'inherit'});
await click('Ash Ford · Two Ways West');
const staged=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
await click('Stage in-game events');assert((await (await staged).json()).ok);
const example=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();assert(example.ok,example.error);
execFileSync('tools/repak.exe',['unpack','--output',path.join(root,'example'),example.outPak]);
const csv=fs.readFileSync(path.join(root,'example/TheOregonTrail/Content/StringTables/Events/ST_Events.csv'),'utf8');
assert(csv.includes('Buy 1 coffee for $3')&&csv.includes('Buy 1 flour for $2'));
console.log('Ash Ford sample build and both shop strings passed');
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
