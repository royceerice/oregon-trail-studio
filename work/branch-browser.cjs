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
t.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1});t.on('dialog',d=>d.accept());


if(process.argv.includes('--default'))fs.cpSync('workspace/profiles/Default',path.join(root,'workspace/profiles/Default'),{recursive:true});
await t.goto('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'');
await t.getByText(/Story, Trail & Scene Workshop/).first().click();


const click=x=>t.getByText(x,{exact:true}).click();

await click('＋ Native branch');
await t.getByLabel('Trail name',{exact:true}).fill('Native branch test');
for(let i=0;i<3;i++)await click('＋ Town');
for(const [i,name] of ['Cedar Camp','Ash Ford','Mill Landing'].entries()){
 await t.getByLabel(i?'Town '+(i+1):'1 · Departure',{exact:true}).fill(name);
}
await t.getByLabel('Road miles').first().fill('7');
await t.getByLabel('Road miles').last().fill('13');
await t.getByLabel('Shop selection').first().selectOption('none');
await t.getByLabel('Shop selection').nth(1).selectOption('custom');
await t.getByLabel('Store name').first().fill('Ash Ford Provisions');
await click('＋ Stock item');
await click('＋ Stock item');
await t.getByLabel('Stock item').last().selectOption('ItemCoffee');
await t.getByLabel('Stacks available').first().fill('5');
const board=t.locator('#journeyEditor .journey-map');
await board.scrollIntoViewIfNeeded();
const pin=board.locator('.map-point').nth(1);
const rect=await board.boundingBox(),start=await pin.boundingBox();
await t.mouse.move(start.x+start.width/2,start.y+start.height/2);
await t.mouse.down();await t.mouse.move(rect.x+rect.width*.54,rect.y+rect.height*.22,{steps:5});await t.mouse.up();
await t.locator('select[data-pin]').nth(1).selectOption('Leg1_KansasRiverCrossing');
// Bend the road into Ash Ford: drag its handle 12% of the map height upwards.
const knob=board.locator('.bend-handle[title*="Ash Ford"]');
await knob.waitFor();
const k0=await knob.boundingBox(),r1=await board.boundingBox();
await t.mouse.move(k0.x+k0.width/2,k0.y+k0.height/2);await t.mouse.down();
await t.mouse.move(k0.x+k0.width/2,k0.y+k0.height/2-r1.height*.12,{steps:5});await t.mouse.up();
const k1=await knob.boundingBox();
assert(Math.abs(k0.y-k1.y-r1.height*.12)<3,'Bend handle lost pointer capture');
const texture=await t.request.get('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/texture?path=TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_LegS01_Background');
assert(texture.ok(),String(texture.status()));
await t.getByLabel(/Leg 1 background/).setInputFiles({name:'test.png',mimeType:'image/png',buffer:await texture.body()});
await t.getByText('Restore game background').waitFor();
const pinArt=await t.request.get('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/texture?path=TheOregonTrail/Content/UI/Map/Map_Atlas_01/T_Map_Location_FortKearny');
assert(pinArt.ok(),String(pinArt.status()));
await t.getByLabel(/Custom marker image/).first().setInputFiles({name:'pin.png',mimeType:'image/png',buffer:await pinArt.body()});
await t.getByText('Remove image').waitFor();
const wait=t.waitForResponse(r=>r.url().endsWith('studio-projects')&&r.request().method()==='POST');
await click('Stage native branch');
const reply=await (await wait).json();assert(reply.ok,reply.error);assert.equal(reply.project.mode,'branch');
const native=reply.project.nativeMap,ash=native.towns[reply.project.trail[1].id];
assert(Math.abs(ash.x-54)<1&&Math.abs(ash.y-22)<1);
assert.equal(ash.marker,'Leg1_KansasRiverCrossing');
assert(ash.bend&&ash.bend.y>0&&ash.bend.y<100,'Ash Ford road bend not saved');
assert.equal(Buffer.from(native.pixels,'base64').length,1024*668*4);
const cedarArt=native.towns[reply.project.trail[0].id].art;
assert.deepEqual([cedarArt.width,cedarArt.height],[256,174]);
assert.equal(Buffer.from(cedarArt.pixels,'base64').length,256*174*4);
const mods=path.join(root,'TheOregonTrail/Content/Paks/~mods');fs.mkdirSync(mods,{recursive:true});
const build=async()=>await (await t.request.post('http://localhost:'+(process.env.STUDIO_TEST_PORT||3498)+'/api/build-mod')).json();
const out=await build();assert(out.ok,out.error);
execFileSync('tools/repak.exe',['unpack','--output',path.join(root,'unpacked'),out.outPak]);
const db=require(root+'/unpacked/TheOregonTrail/Content/DB/GameDB.json');
const orig=require('../cache/extracted/TheOregonTrail/Content/DB/GameDB.json');
for(const [k,rows] of Object.entries(orig)){
 assert.deepStrictEqual(Object.keys(db[k]).slice(0,Object.keys(rows).length),Object.keys(rows));
 for(const [id,row] of Object.entries(rows))assert.deepStrictEqual(db[k][id],row)
}
const towns=Object.keys(db.Locations).slice(-3);
assert.equal(db.Locations[towns[0]].Shop,'None');
const shop=db.Locations[towns[1]].Shop;
assert.equal(db.ShopItems[shop+'#Flour'].StacksAvailable,5);
assert.equal(Object.keys(db.ShopItems).filter(k=>k.startsWith(shop+'#')).length,2);
assert.equal(Object.keys(db.Shops).length,18);
assert.equal(Object.keys(db.Routes).length,81);
const find=(a,b)=>Object.keys(db.Routes).find(k=>db.Routes[k].Start===a&&db.Routes[k].End===b);
const roads=[find('Independence',towns[0]),find(towns[0],towns[1])];
assert.equal(db.Routes[roads[1]].Distance,7);
assert.equal(db.Routes[find(towns[2],'FortKearny')].Distance,10);
assert.equal(db.LegLocations['Leg1#'+towns[1]].VisualLink,ash.marker);
assert.equal(db.LegLocations['Leg1#'+towns[0]].VisualLink,'Studio'+towns[0]);
for(const ext of ['.uasset','.uexp'])assert(fs.existsSync(path.join(root,'unpacked/TheOregonTrail/Content/UI/Map/WBP_Map_Base_Layout'+ext)),'missing curved-road layout');
assert(out.nativeMap.roads.some(r=>r.end===towns[1]&&r.bend),'road into Ash Ford is not curved');
for(const kind of ['T','S'])for(const ext of ['.uasset','.uexp'])assert(fs.existsSync(path.join(root,'unpacked/TheOregonTrail/Content/Studio/Map/'+kind+'_StudioMarker_'+towns[0]+ext)),'missing marker '+kind+ext);
const {roads:segments,order}=out.nativeMap;
assert.equal(segments.length,4);
const idx=loc=>order.find(o=>o.loc===loc).index;
const patterns=order.filter(o=>o.label).map(o=>'node '+o.index+' '+o.node+' .*label='+o.label+'[|] pos='+o.pos.x.toFixed(1)+','+o.pos.y.toFixed(1));
for(const [miles,loc] of [[0,'Independence'],[10,towns[0]],[17,towns[1]]]){
 const o=order.find(x=>x.loc===loc);
 patterns.push('wagon arrive@'+miles+' '+(o.pos.x+o.depart.x).toFixed(1)+','+(o.pos.y+o.depart.y).toFixed(1)+' ');
}
patterns.push('pin '+idx(towns[0])+' size 256.0,174.0 tex=T_StudioMarker_'+towns[0]+'$','pin '+idx(towns[1])+' size .* tex=T_Map_Location_KansasRiverCrossing$');
fs.writeFileSync('work/editor-map-expect.json',JSON.stringify({patterns,order,roads:segments,wagonHalf:{x:50,y:15},departs:{0:[idx('KansasRiverCrossing'),idx(towns[0])].sort((a,b)=>a-b),10:[idx(towns[1])]}}));
fs.copyFileSync(out.outPak,path.join(mods,'Conflict_P.pak'));
const reject=await build();assert(!reject.ok&&/conflict/i.test(reject.error),JSON.stringify(reject));
fs.writeFileSync('work/branch-result.json',JSON.stringify({pack:out.outPak,towns,roads,shop}));
console.log('Editor, stage, pack, original rows, custom stock, route IDs and conflict checks passed');
}finally{await b?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1})
