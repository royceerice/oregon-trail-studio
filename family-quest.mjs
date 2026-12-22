import {paginate} from './family-pages.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {slots} from './family-state.mjs';
export const id='ZZStudioFamily';
export const dbPath='TheOregonTrail/Content/DB/GameDB.json';
export function registerFamily(root,cache,start='Trigger/E_StartDay'){
 const file=path.join(root,dbPath);
 let raw=fs.readFileSync(fs.existsSync(file)?file:path.join(cache,dbPath),'utf8');
 const original=JSON.parse(raw);
 const added={Quests:{[id]:{DisplayAsQuest:0}},QuestStartEvents:{[id+'#'+start]:{}},
  QuestVariables:Object.fromEntries([...slots,'Char4Found','LostCharacters','SearchAmt','TradedHerb','SearchCount','PlayIntro'].map(k=>[id+'#'+k,{}]))};
 for(const [table,rows] of Object.entries(added)){
  const head='\n  "'+table+'" : {', i=raw.indexOf(head), end=raw.indexOf('\n  }',i);
  assert(i>=0&&i===raw.lastIndexOf(head)&&end>i);
  for(const key in rows)assert(!Object.hasOwn(original[table],key));
  raw=raw.slice(0,end)+',\n'+JSON.stringify(rows).slice(1,-1)+raw.slice(end);
 }
 const check=JSON.parse(raw);
 for(const [table,rows] of Object.entries(added)){
  assert.deepEqual(check[table],{...original[table],...rows});
  const old=Object.keys(original[table]);
  assert.deepEqual(Object.keys(check[table]).slice(0,old.length),old);
  assert.deepEqual(Object.keys(check[table]).sort().slice(0,old.length),old.sort());
 }
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,raw);
}

export function installFamilyQuest(root,cache,{pages=true}={}){
 const events=path.join(root,'TheOregonTrail/Content/Events');
 const daily=path.join(events,'Trigger/E_StartDay.json');
 if(!fs.existsSync(daily))return false;
 const sd=JSON.parse(fs.readFileSync(daily,'utf8'));
 if(!Object.hasOwn(sd.Locals||{},'LifePair0'))return false;
 assert.equal(sd.Quest,'S01_Winter');
 registerFamily(root,cache);
 sd.Quest=id;
 const start='EnableQuestEvent#18000';
 assert(!sd.Nodes[start]);
 sd.Nodes[start]={EditorPosition:[0,0],NextEvent:'Trigger/E_StartDay',Next:sd.StartNode};
 sd.StartNode=start;
 function rewrite(k,v){
  if(Array.isArray(v)&&v[0]==='GetQuestValue'&&v[1]==='S01_Winter')return [v[0],id,v[2]];
  return v;
 }
 if(pages){
  paginate(sd);
  for(const name of fs.readdirSync(events,{recursive:true})){
   if(!name.endsWith('.json'))continue;
   const file=path.join(events,name),raw=fs.readFileSync(file,'utf8');
   if(raw.includes('"E_Life_Duo"'))fs.writeFileSync(file,JSON.stringify(paginate(JSON.parse(raw))));
  }
 }
 fs.writeFileSync(daily,JSON.stringify(sd,rewrite));
 const death=path.join(events,'Trigger/E_Character_Death.json');
 if(fs.existsSync(death))fs.writeFileSync(death,JSON.stringify(JSON.parse(fs.readFileSync(death,'utf8')),rewrite));
 return true;
}
