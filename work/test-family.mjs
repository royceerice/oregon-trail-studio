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
// Travelers as the game counts them: 1, 2, 4 and 8, a group is their sum and 0 is nobody. The event's own Locals say
// who is in which place. opts.living, dead and away are lists of places from 0. Whoever is in none of them does not exist.
const group=l=>l.reduce((n,i)=>n|1<<i,0), members=n=>[1,2,4,8].filter(b=>n&b);
function run(q,actions,opts={}){
 const {Locals,Nodes}=opts.event||sd,locals={...opts.locals};
 const living=group(opts.living||[0,1,2,3]),dead=group(opts.dead||[]),away=group(opts.away||[]);
 const inventory={ItemGuidebook:1,...opts.inventory},stats=[],pages=[];
 const ask={IsRegion:(a,b)=>a===opts.region,IsBrokenDown:(a,b)=>false,GroupWithStatus:(a,b)=>group(opts.ill||[]),GroupSubtract:(a,b)=>a&~b,GroupIntersect:(a,b)=>a&b,GetQuestValue:(a,b)=>q[b]??0,IsScenarioType:(a,b)=>opts.scenario===a,GroupAdd:(a,b)=>a|b,
   // As the lab showed (docs/FINDINGS.md): somebody who is away is in GroupAbandoned, and not alive for IsCharacterAlive.
   GroupAlive:(a,b)=>living,GroupDead:(a,b)=>dead,GroupAbandoned:(a,b)=>away,IsCharacterAlive:(a,b)=>!!(a&living),GroupTargeted:(a,b)=>group([opts.target]),
   SelectCharacterIndexFromGroup:(a,b)=>members(b)[a]||0,CountGroup:(a,b)=>members(a).length,CountItem:(a,b)=>inventory[a]??0,
   GetCharacterStat:(a,b)=>opts.health??5,RandomInt:(a,b)=>a+(((opts.roll??100)-a)%(b-a+1)),Equal:(a,b)=>a===b,Less:(a,b)=>a<b,Greater:(a,b)=>a>b,GreaterOrEqual:(a,b)=>a>=b,
   LessOrEqual:(a,b)=>a<=b,And:(a,b)=>a&&b,Or:(a,b)=>a||b,Not:(a,b)=>!a,Add:(a,b)=>a+b,Sub:(a,b)=>a-b,Mul:(a,b)=>a*b,Div:(a,b)=>Math.trunc(a/b)};
 const evalv=v=>{
  if(typeof v==='string'&&v.startsWith('$'))return locals[v.slice(1)]??=evalv(Locals[v.slice(1)]??0);
  if(typeof v==='string'&&v.startsWith('@'))return q[v.slice(1)]??0;
  if(!Array.isArray(v))return v;
  const [fn,x,y]=v;
  return ask[fn](evalv(x),evalv(y));
 };
 const people=text=>Array.isArray(text)?text.slice(1).map(x=>evalv(x[1])):[];
 let id=opts.start||'IfElse#4',count=0;
 while(id){
  assert(++count<600,'loop '+id);
  const n=Nodes[id],kind=id.split('#')[0];seen.add(id);id=n.Next;
  if(kind==='IfElse'&&evalv(n.Condition))id=n.SuccessNext;
  if(kind==='SetLocal')locals[n.VariableName]=evalv(n.Value);
  if(kind==='SetQuestVariable')q[n.QuestVariable]=evalv(n.SetDataFunc);
  if(kind==='SetStat')stats.push([evalv(n.Character),n.Stat,n.Value]);
  if(kind==='SetInventory')for(const [k,v] of n.Items)inventory[k]=(inventory[k]||0)+v;
  if(kind==='SkillCheck'&&opts.fail)id=n.OnFailed;
  if(kind==='DisplayPage'||kind==='DisplaySpeechBubble')pages.push([n.Text[0],...people(n.Text)]);
  if(kind==='MenuSelect'){
   const want=actions.shift();
   const labels=n.MenuOptions.map(o=>!o.Condition||evalv(o.Condition)?strings[Array.isArray(o.Text)?o.Text[0]:o.Text]||o.Text[0]:null);
   if(want===undefined&&opts.explore)return {pair:locals.LifeIndex,key:n.Text[0],labels,options:n.MenuOptions,people:n.MenuOptions.map(o=>people(o.Text))};
   if(want===undefined&&opts.peek)return labels;
   const i=typeof want==='number'?want:labels.findIndex(s=>s?.startsWith(want));
   assert(labels[i],n.Text[0]+' lacks '+want+' / '+labels.join('|'));
   id=n.MenuOptions[i].NextNode;
  }
 }
 assert.equal(actions.length,0);
 checks++;
 return {stats,inventory,pages};
}
const pair=(i,...actions)=>[0,i,...actions];
for(let n=unit;n<unit*16;n+=97)assert.equal(pack(unpack(n)),n);
assert.equal(build().hookedWaypoints,12);
let q={};run(q,['Hit']);
for(let i=0;i<6;i++)assert.deepEqual(unpack(q[slots[i]]),seed(DEFAULT_REL_CONFIG,keys[i]));
let winter={};run(winter,[],{scenario:'S01_Winter'});assert.deepEqual(winter,{});
assert(!run({},[0],{living:[0,2],dead:[1,3],peek:true})[0]);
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

// Somebody who is away, for a story or for the game's own breakdown event, is not dead. But they are not here either:
// nobody talks to them, and they earn, pay and mourn nothing. And everybody else stays who they are: the places are
// counted off, so whoever is away has to be counted too (GroupAbandoned), or all behind them get the wrong family.
// Every party of two to four is asked, with each one here, away or dead, as long as two are here.
{
 const types=['spouses','parent_child','rivals','affair_lovers','best_friends','siblings'],pairs=Object.fromEntries(keys.map((k,i)=>[k,types[i]]));
 build({pairs,backstoryHook:'none'});
 const event=f=>JSON.parse(fs.readFileSync(root+'Events/'+f)), camp=event('Waypoint/E_Way_Camp_Rest.json'), death=event('Trigger/E_Character_Death.json'), book=event('Item/E_Item_Guidebook_Wayfinding.json');
 const ends=keys.map(k=>k.split('_').map(Number)), faults=new Map();let parties=0;
 const same=(what,who,a,b)=>{try{assert.deepEqual(a,b)}catch{const l=faults.get(what)||[];l.push(who+': '+JSON.stringify(a)+' instead of '+JSON.stringify(b));faults.set(what,l)}};
 for(let size=2;size<=4;size++)for(let n=0;n<3**size;n++){
  const state=Array.from({length:size},(_,i)=>['here','away','dead'][Math.trunc(n/3**i)%3]), of=s=>[0,1,2,3].filter(i=>state[i]===s);
  const living=of('here'),dead=of('dead'),away=of('away'),who=state.join(' ');
  if(living.length<2)continue;
  parties++;
  const both=ends.map(([a,b])=>living.includes(a)&&living.includes(b)), couple=i=>ends[i].map(j=>1<<j), pick=l=>l.filter((_,i)=>both[i]);
  // The morning: who can be chosen, who is written down, who walks and talks together.
  const menu=run({},[0],{living,dead,away,explore:true});
  same('pairs to choose',who,menu.labels.slice(0,6).map(Boolean),both);
  same('names of the pairs',who,pick(menu.people.slice(0,6)),pick(keys.map((_,i)=>couple(i))));
  const tree=run({},['Family tree'],{living,dead,away,explore:true});
  same('people in the family tree',who,tree.labels.slice(0,4).map((l,i)=>l&&tree.people[i][0]),[0,1,2,3].map(i=>living.includes(i)?1<<i:null));
  const q={},walk=run(q,['Hit'],{living,dead,away,roll:1});
  for(const [i,k] of keys.entries())same('pairs written down',who+' '+k,q[slots[i]]!==undefined,both[i]);
  same('talk on the way',who,walk.pages.map(([k,,a,b])=>[k.slice(-3),a,b]),pick(keys.map((k,i)=>[k,...couple(i)])));
  // One pair at the fire: only their own number changes, and both feel it.
  for(const [i,k] of keys.entries())if(both[i]&&menu.labels[i]){
   const after={...q},fire=run(after,pair(i,'Grud','Heart'),{living,dead,away,roll:100});
   for(const [j,s] of slots.entries())same('evening of one pair',who+' '+k,after[s]!==q[s],j===i);
   same('evening of one pair',who+' '+k,fire.stats.some(([g,s,v])=>g===group(ends[i])&&s==='Morale'&&v===1),true);
  }
  // Affair: all three have to be here.
  const {cheater,lover,betrayed}={cheater:1,lover:2,betrayed:0};
  same('affair',who,!!run({...q},[],{living,dead,away,peek:true}).find(l=>l?.startsWith('Secret affair')),[cheater,lover,betrayed].every(i=>living.includes(i)));
  // Two for an activity.
  const duo=run({},[],{event:camp,start:camp.StartNode,living,dead,away,explore:true});
  same('pairs for an activity',who,duo.labels.slice(0,6).map(Boolean),both);
  same('names for an activity',who,pick(duo.people.slice(0,6)),pick(keys.map((_,i)=>couple(i))));
  // The guidebook opens the page of whoever reads it.
  for(const i of living)same('page in the guidebook',who+' '+i,run({},[],{event:book,start:book.StartNode,living,dead,away,target:i,explore:true}).key,'E_Fam_Dossier_Slot'+i);
  // A grave: everybody who is here mourns their own husband, mother or rival.
  for(const d of dead){
   const wake=run({},[],{event:death,start:death.Nodes['IfElse#3'].Next,living,dead,away,target:d});
   same('mourning',who+' '+d,wake.pages.map(([k,,s,x])=>[k,s,x]).sort(),living.map(i=>{const t=pairs[[i,d].sort().join('_')];return ['E_Fam_Death_'+t+'_'+d+'_'+i,1<<i,1<<d]}).sort());
  }
 }
 // A third person who matters to the first two: only the third one is calm enough to make peace, and courts the first.
 const calm=structuredClone(DEFAULT_REL_CONFIG.personalities).map((p,i)=>({...p,temper:i===2?1:9}));
 build({pairs:{},backstoryHook:'none',personalities:calm});
 const hearts=Object.fromEntries(slots.map((s,i)=>[s,pack({stage:1,bond:40,tension:10,spark:i<2?60:0})]));
 for(const [living,away] of [[[0,1,2,3],[]],[[0,1,2],[3]],[[0,1,3],[2]]]){
  const who=living.length===4?'all here':'number '+(away[0]+1)+' away',there=living.includes(2),after={...hearts};
  run(after,pair(0,'Grud','Ask'),{living,away,roll:100});
  same('peacemaker',who,unpack(after[slots[0]]).bond-40,there?12:-4);
  same('two suitors',who,run({...hearts},pair(0,'Court'),{living,away,peek:true}).some(l=>l?.startsWith('Two suitors')),there);
 }
 for(const [what,l] of faults)console.log(what+': wrong in '+l.length+' cases, first '+l[0]);
 assert.equal(faults.size,0,'somebody who is away changes who the others are');
 console.log(parties+' parties with people here, away or dead: everybody stays who they are');
}
