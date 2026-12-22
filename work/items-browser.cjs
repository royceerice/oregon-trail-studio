// Browser regression for a story's own items (public/items-editor.js). Runs a disposable server on its own port
// 3598 (GAME_DIR and STUDIO_WORKSPACE in a fresh work/trial folder, never the live install): imports
// work/items-demo.json, makes a new item the way a player of the editor would, gives it a picture, a shop, a use
// and a scene, stages, builds, and checks what was saved and built.
//   node work/items-browser.cjs [--shots folder]
const {chromium}=require('C:/Users/royce/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),assert=require('assert');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('work/trial',{recursive:true});
const root=fs.mkdtempSync(path.resolve('work/trial/items-ui-'));
const shots=process.argv.includes('--shots')?process.argv[process.argv.indexOf('--shots')+1]:null;
const PORT=process.env.STUDIO_TEST_PORT||'3598',URL0='http://localhost:'+PORT;
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT,GAME_DIR:root,STUDIO_WORKSPACE:path.join(root,'workspace')},stdio:['ignore','pipe','inherit']});
(async()=>{
let b;
try{
await new Promise((r,no)=>{server.stdout.once('data',r);server.once('exit',()=>no(Error('The test server did not start. Is its port in use?')))});
const {prepareCampaign}=await import('./lab-expect.mjs');
const post=async(u,body)=>{const r=await fetch(URL0+u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return r.json()};
const project=prepareCampaign({story:[],...JSON.parse(fs.readFileSync('work/items-demo.json','utf8'))});
const saved=await post('/api/studio-projects',{...project,profile:(await (await fetch(URL0+'/api/studio-projects')).json()).profile});assert(!saved.error,saved.error);
const catalog=await (await fetch(URL0+'/api/campaign-catalog')).json();assert(Object.keys(catalog.looks).length>=45);

b=await chromium.launch({channel:'chrome',headless:true});
const t=await b.newPage({viewport:{width:1400,height:1000}});t.setDefaultTimeout(8000);
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());
await t.goto(URL0);await t.getByText(/Story, Trail & Scene Workshop/).first().click();
await t.locator('.journey-project',{hasText:project.title}).click();
await t.getByText(/^Ready to stage\./).waitFor();
const items=t.locator('.sheet[data-section=Items]'),card=n=>items.locator('.it-card').filter({has:t.locator('summary strong',{hasText:new RegExp('^'+n+'$')})});
assert.equal(await items.locator('.it-card').count(),5);
assert.match(await card('Mystery tonic').locator('summary').innerText(),/\$12\.00 each · 2 in a stack · sold in Harbor City · \+3 Morale, −1 Health, remembers Bottles of tonic \+1/);
// an item that scenes need cannot be removed
await card('Lucky coin').locator('summary').click();await card('Lucky coin').getByText('Remove this item').click();
assert.equal(await items.locator('.it-card').count(),5);
// a new one
await items.getByText('＋ Item',{exact:true}).click();
const n=()=>items.locator('.it-card').last(),label=(c,text)=>c.locator('label').filter({hasText:text});
await label(n(),/^Name/).locator('input').fill('Road Flare');await label(n(),/^Name/).locator('input').press('Tab');
assert.match(await n().locator('.it-wrong').innerText(),/another item has the same name/i);
await label(n(),/^Name/).locator('input').fill('Postcard');await label(n(),/^Name/).locator('input').press('Tab');
assert.equal(await n().locator('.it-wrong').isVisible(),false);
await label(n(),/^Description/).locator('textarea').fill('Wish you were here.');
await label(n(),/^Price for one/).locator('input').fill('0.75');await label(n(),/^How many fit/).locator('input').fill('12');
assert.match(await n().locator('summary').innerText(),/\$0\.75 each · 12 in a stack · sold in Harbor City/);
// a picture from the game, then an own one with more room
await n().locator('[data-pick=look]').click();
assert(await t.locator('.looks .look-card').count()>=45);if(shots)await t.screenshot({path:path.join(shots,'item-pictures.png')});
await t.locator('.look-card[data-id=ItemGuidebook]').click();
if(shots){await n().scrollIntoViewIfNeeded();await t.screenshot({path:path.join(shots,'item-stock-picture.png')})}
const png=path.join(root,'card.png');
fs.writeFileSync(png,Buffer.from(await t.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=150;const x=c.getContext('2d');x.fillStyle='#2a7';x.fillRect(0,0,300,150);x.clearRect(0,0,30,30);return c.toDataURL('image/png').split(',')[1]}),'base64'));
await n().locator('input[type=file]').setInputFiles(png);await n().locator('[data-shape]').waitFor();
assert.equal(await n().locator('[data-shape]').inputValue(),'Box1x2','a wide picture gets wide room');
await n().locator('[data-shape]').selectOption('Box1x1');await n().locator('[data-shape]').selectOption('Box1x2');
// sold in the second shop as well, 2 stacks
await n().locator('.it-towns label',{hasText:'Gas Stop'}).locator('input[type=checkbox]').check();
await n().locator('.it-towns label',{hasText:'Gas Stop'}).locator('input[type=number]').fill('2');
assert.equal(await n().locator('.it-towns label').count(),2,'a town without a shop is not offered');
assert.match(await n().locator('.it-towns label',{hasText:'Gas Stop'}).innerText(),/stacks of 12, \$18 each/,'the price with the shop\'s percentage');
// what it does, and what the story remembers
await n().locator('[data-use]').selectOption('party');
await n().getByText('＋ Another change').click();
await n().getByLabel('What it changes').nth(1).selectOption('Loyalty');await n().getByLabel('By how much').nth(1).fill('2');
await n().locator('[data-fact]').selectOption('+');
await label(n(),/^Question when/).locator('input').fill('Send the postcard?');
assert.match(await n().locator('summary').innerText(),/\+1 Morale, \+2 Loyalty, remembers Postcard used \+1 for everyone at once/);
if(shots){await n().scrollIntoViewIfNeeded();await t.screenshot({path:path.join(shots,'item-own.png')})}
// starting supplies and scenes offer it by name
await t.getByText('＋ Supply',{exact:true}).click();
const supply=t.locator('.sheet').filter({has:t.locator(':scope > h3',{hasText:'Starting supplies'})}).locator('select').last();
await supply.selectOption({label:'Postcard · this story'});
await t.locator('.sb-node',{hasText:'A bet'}).locator('.sb-text').click();
const what=t.locator('.sb-insp details.cp').nth(1);await what.locator('summary').click();
await what.getByLabel('Add an effect').first().selectOption('item');
const kind=t.locator('.sb-insp details.cp').nth(1).getByLabel('Item',{exact:true}).first();
assert((await kind.locator('option').allInnerTexts()).includes('Lucky coin · this story'));await kind.selectOption({label:'Postcard · this story'});
assert.match(await t.locator('.sb-node',{hasText:'A bet'}).innerText(),/\+1 Postcard/);
if(shots){await kind.scrollIntoViewIfNeeded();await t.screenshot({path:path.join(shots,'item-in-scene.png')})}

const staged=t.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/api/studio-projects'));
await t.getByText('Stage campaign',{exact:true}).click();
const s=await (await staged).json();assert(s.ok,s.error);
const p=s.project||JSON.parse(fs.readFileSync(fs.readdirSync(root,{recursive:true}).map(f=>path.join(root,f)).find(f=>/studio-projects.*\.json$/.test(f)),'utf8'));
assert.equal(p.items.length,6);const it=p.items.at(-1);
assert.deepEqual({...it,id:0,art:0,use:0},{id:0,name:'Postcard',plural:'',text:'Wish you were here.',kind:'thing',price:.75,stack:12,looks:'ItemGuidebook',shape:'Box1x2',art:0,shops:[{town:'willow',count:3},{town:'cedar',count:2}],use:0});
assert.deepEqual([it.art.width,it.art.height],[168,84]);const px=Buffer.from(it.art.pixels,'base64');for(const [x,y] of [[80,40],[2,80],[165,2]])assert.deepEqual([...px.subarray(4*(168*y+x),4*(168*y+x)+4)],[34,170,119,255],'the picture fills its room at '+x+','+y);assert.equal(px[3],0,'clear corners stay clear');
assert.equal(it.use.who,'party');assert.deepEqual(it.use.stats,[{stat:'Morale',value:1},{stat:'Loyalty',value:2}]);assert.equal(p.facts.find(f=>f.id===it.use.fact.fact).name,'Postcard used');
assert(p.campaign.supplies.some(x=>x.item===it.id));assert(p.scenes.find(x=>x.title==='A bet').options[1].effects.some(e=>e.item===it.id));
// the build
const out=await post('/api/build-mod',{});assert(out.ok,out.error);
const pack=fs.readdirSync(root,{recursive:true}).map(f=>path.join(root,f)).find(f=>/_P\.pak$/.test(f));assert(pack,'a pack was built');
const list=require('child_process').execFileSync('tools/repak.exe',['list',pack],{encoding:'utf8'});
assert(/DataTables\/DT_ItemVisuals\.uasset/.test(list));assert.equal((list.match(/S_StudioItem_ZZStudioItem\w+\.uasset/g)||[]).length,4);assert.equal((list.match(/Events\/E_ZZStudioItem\w+_Use\.json/g)||[]).length,4);
console.log('items browser test passed');
}catch(e){if(shots&&b)try{await b.contexts()[0].pages()[0].screenshot({path:path.join(shots,'failed.png')})}catch{}console.error(e);process.exitCode=1}
finally{await b?.close();server.kill();await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));fs.rmSync(root,{recursive:true,force:true})}
})();
