import {compileRelationshipsToStaging,DEFAULT_REL_CONFIG,UNIVERSAL_EVENT_TAGS} from '../relationships.mjs';
import {pack,unpack,seed,keys,slots,unit} from '../family-state.mjs';
import {isolateState} from '../save-state.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const stagingDir=fs.mkdtempSync('work/test-family-'),cacheDir='cache/extracted';
const root=stagingDir+'/TheOregonTrail/Content/';
const db=JSON.parse(fs.readFileSync(cacheDir+'/TheOregonTrail/Content/DB/GameDB.json'));
let sd,strings,checks=0,seen=new Set();
function build(overrides={}){
 const config={...structuredClone(DEFAULT_REL_CONFIG),...overrides};
 const r=compileRelationshipsToStaging({config,cacheDir,stagingDir});
 strings=r.stringsMap;
 isolateState(stagingDir,cacheDir);
 sd=JSON.parse(fs.readFileSync(root+'Events/Trigger/E_StartDay.json'));
 assert.deepEqual(sd.Tags,UNIVERSAL_EVENT_TAGS);
 assert(!fs.existsSync(root+'DB/GameDB.json'));
 for(const k of Object.keys(sd.Nodes)){
  const n=sd.Nodes[k];
  for(const p of [n.Next,n.SuccessNext,n.OnFailed,...(n.MenuOptions||[]).map(o=>o.NextNode)])if(p)assert(sd.Nodes[p],k+' -> '+p);
  if(n.QuestVariable)assert(slots.concat('SearchAmt').includes(n.QuestVariable),n.QuestVariable);
  if(n.Items)for(const [id] of n.Items)assert(db.Items[id],id);
 }
 const csv=fs.readFileSync(root+'StringTables/Events/ST_Events.csv','utf8');
 for(const k in strings)assert(csv.includes(k+','),k);
 return r;
}
function run(q,actions,opts={}){
 const locals={FamOGParty:[0,1,2,3],FamLive0:0,FamLive1:1,FamSlot0:0,FamSlot1:1,FamSlot2:2,FamSlot3:3};
 const inventory={ItemGuidebook:1,...opts.inventory},stats=[];
 const evalv=v=>{
  if(typeof v==='string'&&v.startsWith('$'))return locals[v.slice(1)]??0;
  if(typeof v==='string'&&v.startsWith('@'))return q[v.slice(1)]??0;
  if(!Array.isArray(v))return v;
  const [fn,...xs]=v,[a,b]=xs.map(evalv);
  return ({IsRegion:()=>a===opts.region,IsBrokenDown:()=>false,GroupWithStatus:()=>opts.ill||[],GroupSubtract:()=>[a].flat().filter(x=>!b.includes(x)),GetQuestValue:()=>q[b]??0,IsScenarioType:()=>opts.scenario===a,GroupAlive:()=>opts.living||[0,1,2,3],GroupAdd:()=>[a,b].flat(),
   CountGroup:()=>a.length,IsCharacterAlive:()=>!opts.living||opts.living.includes(a),CountItem:()=>inventory[a]??0,
   GetCharacterStat:()=>opts.health??5,RandomInt:()=>a+(((opts.roll??100)-a)%(b-a+1)),Equal:()=>a===b,Less:()=>a<b,Greater:()=>a>b,GreaterOrEqual:()=>a>=b,
   LessOrEqual:()=>a<=b,And:()=>a&&b,Or:()=>a||b,Not:()=>!a,Add:()=>a+b,Sub:()=>a-b,Mul:()=>a*b,Div:()=>Math.trunc(a/b)})[fn]();
 };
 let id='IfElse#4',count=0;
 while(id){
  assert(++count<400,'loop '+id);
  const n=sd.Nodes[id],kind=id.split('#')[0];seen.add(id);id=n.Next;
  if(kind==='IfElse'&&evalv(n.Condition))id=n.SuccessNext;
  if(kind==='SetLocal')locals[n.VariableName]=evalv(n.Value);
  if(kind==='SetQuestVariable')q[n.QuestVariable]=evalv(n.SetDataFunc);
  if(kind==='SetStat')stats.push([evalv(n.Character),n.Stat,n.Value]);
  if(kind==='SetInventory')for(const [k,v] of n.Items)inventory[k]=(inventory[k]||0)+v;
  if(kind==='SkillCheck'&&opts.fail)id=n.OnFailed;
  if(kind==='MenuSelect'){
   const want=actions.shift();
   const labels=n.MenuOptions.map(o=>!o.Condition||evalv(o.Condition)?strings[Array.isArray(o.Text)?o.Text[0]:o.Text]||o.Text[0]:null);
   if(want===undefined&&opts.explore)return {pair:locals.LifeIndex,key:n.Text[0],labels,options:n.MenuOptions};
   if(want===undefined&&opts.peek)return labels;
   const i=typeof want==='number'?want:labels.findIndex(s=>s?.startsWith(want));
   assert(labels[i],n.Text[0]+' lacks '+want+' / '+labels.join('|'));
   id=n.MenuOptions[i].NextNode;
  }
 }
 assert.equal(actions.length,0);
 checks++;
 return {stats,inventory};
}
const pair=(i,...actions)=>[0,i,...actions];
for(let n=unit;n<unit*16;n+=97)assert.equal(pack(unpack(n)),n);
assert.equal(build().hookedWaypoints,12);
let q={};run(q,['Hit']);
for(let i=0;i<6;i++)assert.deepEqual(unpack(q[slots[i]]),seed(DEFAULT_REL_CONFIG,keys[i]));
let winter={};run(winter,[],{scenario:'S01_Winter'});assert.deepEqual(winter,{});
assert(!run({},[0],{living:[0,2],peek:true})[0]);
for(let i=0;i<6;i++){
 const prev={...q};
 run(q,pair(i,'Around','Sketch'));
 for(const k of slots)assert.equal(unpack(q[k]).bond,unpack(prev[k]).bond+(k===slots[i]?8:0));
}
const st=(i=0)=>unpack(q[slots[i]]);
const go=(i,actions,opts)=>run(q,pair(i,...actions),opts);
for(const [i,path] of [[0,['Court','Argue']],[0,['Court','Argue']],[0,['Court','Make','Start']]])go(i,path);
assert.equal(st().tension,0);
for(let i=0;i<3;i++)go(1,['Court','Pick']);
go(1,['Court','Speak','Say']);assert.equal(st(1).stage,2);
go(1,['Court','Trail']);go(1,['Court','Trail'],{fail:true});assert.equal(st(1).stage,3);
go(1,['Court','Trail']);go(1,['Court','Trail']);assert.equal(st(1).stage,5);
go(1,['Court','Too']);go(1,['Court','Too','Trust']);go(1,['Court','Too','Read']);assert.equal(st(1).stage,5);
go(2,['Work','Hunt','No one']);assert.equal(st(2).stage,7);
go(5,['Grud','One-up']);go(5,['Grud','Bury']);go(5,['Grud','Bury']);go(5,['Grud','Bury','Shake']);assert.equal(st(5).stage,8);
for(let [label,item] of [['Warning','ItemAmmo'],['Patch','ItemMedHerbal']]){
 assert(!run(q,pair(4,'Work','Hunt'),{peek:true}).some(s=>s?.startsWith(label)));
 assert.equal(go(4,['Work','Hunt',label],{inventory:{[item]:1}}).inventory[item],0);
}
assert.equal(go(0,['Work','Hunt','Stand']).inventory.Meat,5);
assert(go(0,['Work','Hunt','Stand'],{fail:true}).stats.some(([,s,v])=>s==='Health'&&v===-2));
for(let roll of [5,65,95])go(0,['Court','Spend','Curl'],{roll});
go(4,['Talk',0,0]);
build({pairs:{'0_1':'child_parent','2_3':'siblings'},backstoryHook:'love_triangle'});q={};
for(let i of [0,5])assert(!run(q,[0,i],{peek:true}).includes('Courtship and marriage'));
go(0,['Family','Passing'],{fail:true});assert.equal(st().stage,1);
for(let i=0;i<3;i++)go(0,['Family','Passing']);
assert.equal(st().stage,4);assert.equal(st().spark,0);
go(5,['Family','The missing','Bury']);assert.equal(st(5).stage,2);
build({spendNightMode:'auto'});q={};run(q,['Hit'],{roll:1});assert.equal(st().bond,92);
build({dynamicProgression:false,questsEnabled:false,cheatingEnabled:false,modernHumor:false,spendNightMode:'off',coOpQuests:false});
q={};run(q,['Hit']);let original={...q};go(0,['Around','Sketch']);assert.deepEqual(q,original);
assert(!run(q,pair(0,'Court'),{peek:true}).some(x=>/Spend|Wedding|Flirty/.test(x)));
assert(!run(q,pair(0,'Around'),{peek:true}).some(x=>/Modern/.test(x)));
console.log({checks,nodesVisited:seen.size,stagingDir});

import {installFamilyQuest,dbPath,id as familyId} from '../family-quest.mjs';
build();
assert(installFamilyQuest(stagingDir,cacheDir));
const final=JSON.parse(fs.readFileSync(root+'Events/Trigger/E_StartDay.json'));
assert.equal(final.Quest,familyId);
assert.equal(final.Nodes[final.StartNode].NextEvent,'Trigger/E_StartDay');
const patched=JSON.parse(fs.readFileSync(stagingDir+'/'+dbPath));
for(const [k,table] of Object.entries(db))for(const [name,row] of Object.entries(table))assert.deepEqual(patched[k][name],row);
assert(patched.QuestStartEvents[familyId+'#Trigger/E_StartDay']);
console.log('All original DB rows unchanged and daily quest rearmed');

for(const file of fs.readdirSync(root+'Events',{recursive:true}).filter(x=>x.endsWith('.json'))){
 const event=JSON.parse(fs.readFileSync(root+'Events/'+file));
 if(!event.Locals?.FamRoster)continue;
 const options=Object.values(event.Nodes).find(n=>n.Text==='E_Life_Duo').MenuOptions;
 assert.equal(options.length,6);
 const tail=event.Nodes[options[5].NextNode].MenuOptions;
 assert.equal(tail.length,3);options.splice(5,1,...tail.slice(0,2));
 for(const [i,o] of options.slice(0,6).entries()){
  const a=event.Nodes[o.NextNode],b=event.Nodes[a.Next],team=event.Nodes[b.Next];
  assert.equal(team.Value[1][2],slots[i]);
  assert.equal(team.Value[1][1],familyId);
  assert.equal(event.Nodes[team.Next].MenuOptions.length,4);
 }
}
q={};
for(const path of [['Thermostat','Keep'],['Thermostat','Split'],['Jerky','Accuse'],['Jerky','Confess'],['Ghost'],['Influencer'],['Road'],['Therapy']])go(0,['Around','Modern',...path]);
go(0,['Court','The third','Offer'],{inventory:{ItemCoffee:1}});
go(0,['Court','The third','Sing']);
go(5,['Grud','Investigate','Examine']);
assert.equal(st(5).stage,9);
go(5,['Grud','Bury']);go(5,['Grud','Bury','Swing']);assert.equal(st(5).tension,100);
go(5,['Grud','Issue','Separate']);assert.equal(st(5).tension,70);
build({backstoryHook:'love_triangle'});q={};go(0,['Court','Two suitors','Choose']);assert.equal(st().stage,2);
build({pairs:{'0_1':'parent_child','2_3':'siblings'}});q={};
for(const path of [['The pocket','Keep'],['Are we','Tell'],['Are we','Give'],['Are we','Groan'],['Hunting lesson'],['Fishing lesson'],['Repair lesson'],['Discipline'],['Let','Trust'],['Let','Forbid']])go(0,['Family',...path]);
for(const path of [['Start a mud'],['The last','Trade'],['The last','Tell'],['Flush']])go(5,['Family',...path]);
assert.equal(st().spark,0);assert.equal(st(5).spark,0);
console.log('Total runs',checks,'including additional scenes. All 12 activity pickers wired.');

build();q={};
for(const region of ['Prairies','HillyPrairies','Mountains','Forest','Desert','Water']){
 const path=['Work','Face'];
 go(0,[...path,0],{region});go(0,[...path,1],{region});go(0,[...path,1],{region,fail:true});
 go(2,[...path,2],{region});assert.equal(st(2).stage,7);
 q.Char3Found=pack(seed(DEFAULT_REL_CONFIG,'2_3'));
 go(5,[...path,3],{region});assert.equal(st(5).stage,8);
}
for(const i of [0,1]){
 const opts={ill:[i],inventory:{ItemMedHerbal:1}};
 const path=['Work',i+2];
 go(0,[...path,0],opts);
 assert.equal(go(0,[...path,1],opts).inventory.ItemMedHerbal,0);
 go(0,[...path,1],{...opts,fail:true});
 go(0,[...path,2],opts);
}
for(let i=0;i<6;i++)go(i,['Read','Hit']);
for(const mode of ['Count','Start','Curl','Just'])go(0,['Court','Spend',mode],{roll:60});
console.log('Completed',checks,'event runs and',seen.size,'distinct node IDs across builds');

import {paginate} from '../family-pages.mjs';
const exercised=new Set(),expected=new Set(),pagesSeen=new Set();
const optionId=o=>Array.isArray(o.Text)?o.Text[0]:o.Text;
const counts={};
const territories=['Prairies','Water','Mountains','Desert','Forest','HillyPrairies'];
const resources={ItemCoffee:3,Meat:10,ItemMedHerbal:2,ItemClothes:2,ItemAmmo:3};
let replayed=0;
for(const pairs of [DEFAULT_REL_CONFIG.pairs,{'0_1':'parent_child','0_2':'child_parent','0_3':'siblings','1_2':'siblings','1_3':'parent_child','2_3':'child_parent'}]){
 build({pairs});paginate(sd);
 for(const menu of Object.values(sd.Nodes))if(menu.MenuOptions){
  assert(menu.MenuOptions.length<=6);
  for(const o of menu.MenuOptions)expected.add(optionId(o));
 }
 for(let scenario=0;scenario<32;scenario++){
  const input={SearchAmt:scenario%4};
  for(const [i,key] of keys.entries()){
   const kin=['parent_child','child_parent','siblings'].includes(pairs[key]);
   const stage=kin?(scenario% (pairs[key]==='siblings'?2:4))+1:scenario<14?scenario+1:scenario===31?5:1;
   input[slots[i]]=pack({stage,bond:scenario===31?0:75,tension:scenario>=14&&scenario<20?5:scenario>=20&&scenario<26?85:[5,35,55,85][scenario%4],spark:kin?0:scenario%5===0?0:60});
  }
  const opts={explore:true,inventory:scenario===31?{}:resources,region:territories[scenario%6],roll:[4,59,96][scenario%3],ill:[0,1,2,3],fail:scenario%2===1};
  const queue=[[]],visited=new Set();
  while(queue.length){
   const path=queue.pop(),state={...input};
   const frame=run(state,path.slice(),opts);replayed++;
   for(const k of slots)assert(unpack(state[k]),k);
   if(!frame.options)continue;
   const id=frame.key+':'+(frame.pair??'')+':'+frame.labels.join('|');
   if(visited.has(id))continue;
   visited.add(id);pagesSeen.add(frame.key);
   assert(frame.labels.some(Boolean),id);
   for(const [i,label] of frame.labels.entries())if(label){
    const key=optionId(frame.options[i]);exercised.add(key);
    if(path.length<22)queue.push([...path,i]);
   }
  }
 }
}
const missing=[...expected].filter(k=>!exercised.has(k));
console.log({replayed,menus:pagesSeen.size,covered:exercised.size,missing});

assert.deepEqual(missing,[]);
if(process.argv.includes('--pairs')){
 const types=['none','crush','sweethearts','spouses','strained_spouses','affair_lovers','parent_child','child_parent','siblings','buddies','best_friends','rivals'];
 const combinations=new Set();
 // A prime field gives every ordered pair in each pair of columns.
 for(let a=0;a<13;a++)for(let b=0;b<13;b++){
  const pairs=Object.fromEntries(keys.map((key,i)=>[key,types[((a+i*b)%13)%12]]));
  build({pairs,backstoryHook:'none'});
  const q={};run(q,['Hit']);
  for(const [i,k] of keys.entries()){
   assert.deepEqual(unpack(q[slots[i]]),seed({pairs},k));
   for(let j=i+1;j<6;j++)combinations.add([i,j,pairs[k],pairs[keys[j]]].join(':'));
   const labels=run({...q},[0,i],{peek:true});
   const kin=['parent_child','child_parent','siblings'].includes(pairs[k]);
   assert.equal(labels.includes('Family ties'),kin);
   assert.equal(labels.includes('Courtship and marriage'),!kin);
   const next={...q};run(next,[0,i,'Around','Sketch']);
   for(const name of slots)if(name!==slots[i])assert.equal(q[name],next[name]);
  }
 }
 assert.equal(combinations.size,15*12*12);
 console.log('169 builds,',combinations.size,'ordered pair-slot combinations, 1014 independently selected duos');
}

build({pairs:{'0_1':'siblings','0_2':'parent_child','0_3':'child_parent','1_2':'rivals','1_3':'sweethearts','2_3':'buddies'}});
const familyRun={};
run(familyRun,['Hit']);
for(let i=0;i<6;i++){
 const seenOptions=run({...familyRun},pair(i,'Talk',0),{peek:true});
 assert.equal(!!seenOptions[2],i>=3);
 const before=unpack(familyRun[slots[i]]);
 run(familyRun,pair(i,'Talk',0,i<3?0:2));
 const after=unpack(familyRun[slots[i]]);
 assert.equal(after.spark,i<3?0:before.spark+15);
}
console.log('Conversation eligibility and actual Spark changes verified');
