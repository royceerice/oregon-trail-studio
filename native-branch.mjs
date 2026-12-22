import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {gameTrail} from './game-trail.mjs';

// Keep all native rows intact. Only the isolated lookup fixture may prepend keys.
export function compileBranch(project,stage,cache,ledger,first=false){
gameTrail({...project,mode:'independent'});
const dbfile='TheOregonTrail/Content/DB/GameDB.json',csv='TheOregonTrail/Content/StringTables/Game/ST_Database.csv';
let raw=fs.readFileSync(path.join(cache,dbfile),'utf8');
const original=JSON.parse(raw),added={},strings=[];
let text=fs.readFileSync(path.join(cache,csv),'utf8');
const prefix=first?'AAA':'ZZStudio';
assert(typeof project.id==='string'&&project.id);
const namespace=createHash('sha256').update(project.id).digest('hex').slice(0,12);
const registry=path.join(ledger,'ids-'+namespace+'.json');
const known=fs.existsSync(registry)?JSON.parse(fs.readFileSync(registry)):{Town:[],Road:[]};
const used={Town:new Set(),Road:new Set()};
function number(t,id){
 const group=t==='Shop'?'Town':t;
 const value=JSON.stringify(id);
 const list=known[group];
 if(!list.includes(value))list.push(value);
 used[group].add(value);
 return list.indexOf(value)+1;
}
const key=(t,id)=>prefix+t+namespace+String(number(t,id)).padStart(6,'0');
function put(table,id,row){
 const entries=added[table]??={};
 assert(!(id in original[table])&&!(id in entries),'Conflict '+id);
 entries[id]=row;
}
function label(id,s){
 assert(!text.includes('\n'+id+','));
 strings.push(id+',"'+String(s).replace(/[\r\n]+/g,' ').replaceAll('"','""')+'",,,,,,'+(910001+strings.length));
}
function copy(t,from,to){
 for(const [k,v] of Object.entries(original[t]))if(k.split('#').includes(from))put(t,k.replace(from,to),v);
}
const pairs=new Set();
for(const r of project.routes){
 const pair=JSON.stringify([r.from,r.to]);
 assert(!pairs.has(pair),'Duplicate road between the same two towns.');
 pairs.add(pair);
}
const ids=new Map(project.trail.map(t=>[t.id,key('Town',t.id)]));
const ends=new Set(ids.keys());
for(const r of project.routes)ends.delete(r.from);
assert(ends.size,'Provide an exit town.');
const canExit=new Set(ends);
for(const id of canExit)for(const r of project.routes)if(r.to===id)canExit.add(r.from);
assert.equal(canExit.size,ids.size,'Every branch must lead to an exit.');
let uid=Math.max(...Object.values(original.Locations).map(v=>v.UniqueID));
for(const t of project.trail){
 const id=ids.get(t.id),shop=key('Shop',t.id);
 label(id,t.name);label(shop,t.store?.name?.trim()||t.name+' Store');
 label(id+'Title',t.name.toUpperCase());label(id+'Desc',t.arrival||t.name);
 const store=t.store||{},enabled=store.type!=='none';
 if(enabled){
  const factor=Number(store.percent??110);
  assert(Number.isInteger(factor)&&factor>=1&&factor<=1000,'Set shop prices between 1 and 1000 percent.');
  put('Shops',shop,{...original.Shops.StoreFortKearny,CostMultiply:factor/100});
  if(store.type==='custom'){
   assert(Array.isArray(store.stock)&&store.stock.length,'Add stock to '+t.name+' or choose No shop.');
   for(const row of store.stock){
    const base=original.ShopItems['StoreFortKearny#'+row.item];
    assert(base&&Number.isInteger(+row.count)&&+row.count>0&&+row.count<=99,'Choose valid stock and 1 to 99 stacks.');
    put('ShopItems',shop+'#'+row.item,{...base,StacksAvailable:+row.count});
   }
  }else for(const table of ['ShopItems','ShopWagons'])copy(table,'StoreFortKearny',shop);
 }
 put('Locations',id,{...original.Locations.FortKearny,UniqueID:uid+number('Town',t.id),Shop:enabled?shop:"None"});
 put('LegLocations','Leg1#'+id,{...original.LegLocations['Leg1#FortKearny']});
 for(const table of ['LocationEvents','LocationNPCs'])copy(table,'FortKearny',id);
 for(const year of [0,1848])put('LocationVisuals',id+'#'+year,{...original.LocationVisuals['FortKearny#'+year],DisplayName:id,DisplayTitleName:id+'Title',LocationDescription:id+'Desc'});
}
function road(k,start,end,distance,name){
 const id=key('Road',k);
 assert(Number.isSafeInteger(distance)&&distance>=1&&distance<=9999,'Roads require 1 to 9999 whole miles.');
 put('Routes',id,{...original.Routes.Route04,Start:start,End:end,Distance:distance});
 if(distance<40||project.mode==="branch")put('RouteWaypointMaps',id+'#Map_0_00_Default#None',{});
 else for(const t of ['RouteWaypointGroups','RouteWaypointMaps','RouteWaypoints'])copy(t,'Route04',id);
 label(id,name);
}
for(const r of project.routes)road(['road',r.id,r.from,r.to],ids.get(r.from),ids.get(r.to),+r.miles,r.road||'Trail');
road(['entry',project.trail[0].id],'Independence',ids.get(project.trail[0].id),Number(project.entryMiles??10),project.entryName||'Camp approach');
for(const exit of ends)road(['exit',exit],ids.get(exit),'FortKearny',Number(project.exitMiles??10),project.exitName||'Fort approach');
// Preserve original numeric spellings and match top-level sections only.
for(const [table,entries] of Object.entries(added)){
 const marker='\n  "'+table+'" : {';
 const start=raw.indexOf(marker);
 assert(start>=0&&start===raw.lastIndexOf(marker));
 const end=raw.indexOf('\n  }',start);
 assert(end>start);
 const values=JSON.stringify(entries).slice(1,-1).replace(/"CostMultiply":(\d+)(?=[,}])/g,'"CostMultiply":$1.0').replace(/"Distance":(\d+),/g,'"Distance":$1.0,');
 const split=first?start+marker.length:end;
 raw=raw.slice(0,split)+(first?'\n'+values+',':',\n'+values)+raw.slice(split);
}
for(const t of ['Town','Road'])assert(known[t].every(x=>used[t].has(x)),'Removing or redirecting saved IDs requires a new project ID.');
const out=JSON.parse(raw);
if(!first)for(const t of ['Locations','Routes','Shops']){
 const oldKeys=Object.keys(original[t]).sort();
 assert.deepEqual(Object.keys(out[t]).sort().slice(0,oldKeys.length),oldKeys);
}
for(const [t,rows] of Object.entries(original)){
 const old=Object.keys(rows);
 if(!first)assert.deepEqual(Object.keys(out[t]).slice(0,old.length),old);
 for(const k of old)assert.deepEqual(out[t][k],rows[k]);
 for(const [k,v] of Object.entries(added[t]||{}))assert.deepEqual(out[t][k],v);
}
for(const r of Object.values(added.Routes))assert(out.Locations[r.Start]&&out.Locations[r.End]);
for(const t of Object.values(added.Locations))assert(t.Shop==="None"||out.Shops[t.Shop]);
for(const [f,contents] of [[dbfile,raw],[csv,text+'\r\n'+strings.join('\r\n')+'\r\n']]){
 if(stage){
   const dest=path.join(stage,f);
   assert(!fs.existsSync(dest),'Native branch conflicts with staged '+f);
   fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,contents);
  }
}

function commit(){
 if(first)return;
 fs.mkdirSync(ledger,{recursive:true});
 fs.writeFileSync(registry+'.tmp',JSON.stringify(known,null,2));
 fs.renameSync(registry+'.tmp',registry);
}
return {commit,dbfile,csv,out,added,ids};
}
