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
await t.getByText('Places along the road').waitFor();
assert.equal(await t.getByLabel('Place name').inputValue(),'Lantern Mill');
const wait=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
await t.getByText('Save & stage for build').click();const reply=await (await wait).json();assert(reply.ok,reply.error);
const out=await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();assert(out.ok,out.error);
execFileSync('tools/repak.exe',['unpack','--output',path.join(root,'unpacked'),out.outPak]);
const file='/TheOregonTrail/Content/Events/Waypoint/E_Way_Fishing.json';
const orig=JSON.parse(fs.readFileSync('workspace/profiles/Default/staging'+file));
const ev=JSON.parse(fs.readFileSync(root+'/unpacked'+file)),nodes=ev.Nodes,g=nodes[ev.StartNode],opts=nodes[g.SuccessNext].MenuOptions;
assert.equal(g.Next,orig.StartNode);assert.equal(nodes[opts[0].NextNode].Next,orig.StartNode);assert.equal(opts[1].NextNode,orig.StartNode);
console.log('Native editor, staging, repack, both choices and fallback passed');
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
