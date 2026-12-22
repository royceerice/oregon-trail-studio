import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gameTrail} from './game-trail.mjs';
import {journeySlot,storageQuest} from './save-state.mjs';
import {UNIVERSAL_EVENT_TAGS} from './relationships.mjs';

const meter='PlayIntro', band=100000;
const goods={Flour:'flour',ItemCoffee:'coffee',ItemAmmo:'ammunition',ItemToolbox:'toolbox',ItemClothes:'clothes'};
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,7);
export function validateTrailEvents(p){
 gameTrail(p);
 for(const t of p.trail){
  if(t.shopItem&&(!Object.hasOwn(goods,t.shopItem)||!Number.isInteger(+t.price)||+t.price<1||+t.price>9999))throw Error('Choose shop goods and a price from $1 to $9999.');
  if(p.routes.filter(r=>r.from===t.id).length>4)throw Error('Use at most four exits at a town.');
 }
 if(p.routes.some(r=>+r.miles>9999))throw Error('Maximum 9999 miles per road.');
}

// As for scene journeys (journeys.mjs): installStoryQuest must follow, text is a plain key, and the
// event local StudioCampaignScene names the page for the lab probe: 1000 = the invitation, a town's
// number (1 = first) = its arrival, 500 + that number = its choice of roads.
export function compileTrailEvents(p,root,cache){
 validateTrailEvents(p);
 const dir='TheOregonTrail/Content/',event=dir+'Events/Trigger/E_StartDay.json',table=dir+'StringTables/Events/ST_Events.csv';
 const read=f=>fs.readFileSync(path.join(fs.existsSync(path.join(root,f))?root:cache,f),'utf8');
 const db=JSON.parse(fs.readFileSync(path.join(cache,dir+'DB/GameDB.json')));
 const sd=JSON.parse(read(event)),csv=read(table),rows=[];
 if(!db.QuestVariables[storageQuest+'#'+meter]||!db.QuestVariables[storageQuest+'#'+journeySlot])throw Error('Missing trail save variables.');
 if(JSON.stringify(sd.Nodes).includes('"'+meter+'"')||JSON.stringify(sd.Nodes).includes('"'+journeySlot+'"')||'StudioBase' in sd.Locals)throw Error('Trail progress conflicts with another event.');
 sd.Quest ||= storageQuest;
 sd.Tags=UNIVERSAL_EVENT_TAGS;
 sd.DefaultStringTablePrefix='';
 sd.Locals.StudioBase=0;
 sd.Locals.StudioCampaignScene=0;
 const gate=sd.Nodes['IfElse#4'],resume=gate.SuccessNext;
 let seq=30000;
 const node=(type,data)=>{
  const id=type+'#'+seq++;
  if(sd.Nodes[id])throw Error('Trail node conflict '+id);
  sd.Nodes[id]={EditorPosition:[0,0],...data};return id;
 };
 const text=value=>{
  const key='Trail'+hash(p.id)+'_'+rows.length;
  rows.push(key+',"'+value.replace(/[\r\n]+/g,' ').replace(/"/g,'""')+'",,,,,,'+(200000+rows.length)+',BASE,');
  return key;
 };
 const page=(number,data)=>node('SetLocal',{VariableName:'StudioCampaignScene',Value:number,Next:node('MenuSelect',data)});
 const choice=(label,NextNode)=>({EditorPosition:[0,0],Text:text(label),NextNode});
 const write=(QuestVariable,SetDataFunc,Next=resume)=>node('SetQuestVariable',{QuestVariable,SetDataFunc,Next});
 const branch=(Condition,SuccessNext,Next=resume)=>node('IfElse',{Condition,SuccessNext,Next});
 const state=['GetQuestValue',storageQuest,journeySlot],target=['GetQuestValue',storageQuest,meter];
 const base='$StudioBase',distance=['GetLocationPreviousDistance'],now=['Add',base,distance];
 const ids=new Set();
 const code=id=>{
  const n=parseInt(hash(JSON.stringify([p.id,id])),16)+100;
  if(ids.has(n))throw Error('Duplicate trail state. Change a road ID.');
  ids.add(n);return n;
 };
 const finished=code('done'),finish=write(journeySlot,finished,write(meter,0));
 const roads=p.routes.map(r=>({...r,code:code([r.id,r.from,r.to,+r.miles])}));
 const towns=new Map(p.trail.map(t=>[t.id,t]));
 const pages=new Map();
 for(const t of p.trail){
  const exits=roads.filter(r=>r.from===t.id);
  const options=exits.map(r=>choice((r.road||'Travel')+' to '+towns.get(r.to).name+' ('+r.miles+' mi)',write(meter,['Add',now,+r.miles],write(journeySlot,r.code))));
  options.push(choice(exits.length?'Leave this trail':'Finish trail',finish));
  const number=p.trail.indexOf(t)+1;
  const depart=page(500+number,{Text:text(t.name+' — '+(exits.length?'Choose a road.':'End of trail.')),MenuOptions:options});
  const actions=[choice('Continue',depart)];
  if(t.shopItem){
   if(!db.Items[t.shopItem])throw Error('Missing inventory item.');
   const cost=+t.price*100;
   const buy=node('SetInventory',{Items:[['Money',['Sub',0,cost]],[t.shopItem,1]],Next:depart});
   actions.unshift({...choice('Buy 1 '+goods[t.shopItem]+' for $'+t.price,buy),Condition:['Greater',['CountItem','Money'],cost-1],DisplayIfDisabled:true});
  }
  pages.set(t.id,page(number,{Text:text(t.name+' — '+(t.arrival||'You have arrived.')),MenuOptions:actions}));
 }
 // Encode the current native route and target mile together. Rebase once
 // at a route transition, keeping the outstanding miles across native forks.
 const routes=Object.entries(db.Routes).filter(([id])=>/^Route(?!00)\d\d[a-z0-9]*$/.test(id))
  .sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,r],i)=>({id,start:band*(i+1),length:r.Distance}));
 if(!routes.length||routes.some(r=>!Number.isInteger(r.length)||r.length<1||r.length+9999>=band))throw Error('Unsupported native mileage data.');
 let arrival=resume;
 for(const r of roads)arrival=branch(['Equal',state,r.code],pages.get(r.to),arrival);
 const check=branch(['LessOrEqual',target,now],arrival);
 let convert=resume;
 for(const r of routes){
  // Positive remainder is carried forward. A negative one means arrival is due.
  const adjusted=['Add',base,['Sub',target,r.start+r.length]];
  convert=branch(['Greater',target,r.start-1],write(meter,adjusted,check),convert);
 }
 const active=branch(['And',['Greater',target,['Sub',base,1]],['Greater',['Add',base,band],target]],check,convert);
 let dispatch=resume;
 for(const r of roads)dispatch=branch(['Equal',state,r.code],active,dispatch);
 const intro=page(1000,{Text:text('Join '+p.title+'?'),MenuOptions:[choice('Start trail',pages.get(p.trail[0].id)),choice('Skip this trail',finish)]});
 dispatch=branch(['Equal',state,0],intro,dispatch);
 let select=resume;
 for(const r of routes)select=branch(['IsRoute',r.id],node('SetLocal',{VariableName:'StudioBase',Value:r.start,Next:dispatch}),select);
 gate.SuccessNext=branch(['IsScenarioType','S_OregonTrail'],select);
 for(const [f,data] of [[event,JSON.stringify(sd,null,2)],[table,csv+'\r\n'+rows.join('\r\n')+'\r\n']]){
  const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);
 }
}
