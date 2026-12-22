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

await t.getByText('＋ Build a trail').click();
for(let i=0;i<3;i++)await t.getByText('＋ Town',{exact:true}).click();
await t.getByText('Playable roads',{exact:true}).waitFor();
const pin=t.locator('.journey-map').last().locator('.map-point').nth(2);await pin.scrollIntoViewIfNeeded();
const box=await pin.boundingBox();await t.mouse.move(box.x+12,box.y+10);await t.mouse.down();await t.mouse.move(box.x+32,box.y+14);await t.mouse.up();
const wait=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
await t.getByText('Save & stage for build').click();const reply=await (await wait).json();assert(reply.ok,reply.error);
const mods=path.join(root,'TheOregonTrail/Content/Paks/~mods');fs.mkdirSync(mods,{recursive:true});fs.copyFileSync('work/NativeRoad_P.pak',path.join(mods,'NativeRoad_P.pak'));
const out=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();assert(out.ok,out.error);
execFileSync('tools/repak.exe',['unpack','--output',path.join(root,'unpacked'),out.outPak]);

assert(fs.readdirSync(mods).some(x=>x.endsWith('.disabled')));
assert(Object.keys(reply.project.geometry).length);
assert.equal(fs.readdirSync(root+'/unpacked/TheOregonTrail/Content/UI/Waypoints/Maps').length,4);
assert(!fs.existsSync(root+'/unpacked/TheOregonTrail/Content/DB/GameDB.json'));
console.log('Blank trail, 3 towns, native drag, stage, build and unpack passed');
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
