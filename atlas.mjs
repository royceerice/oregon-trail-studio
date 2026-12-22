import fs from 'node:fs';
import path from 'node:path';
import {layout,nativeBuild} from './native.mjs';

export function plan(p,cache){
 const db=JSON.parse(fs.readFileSync(path.join(cache,'TheOregonTrail/Content/DB/GameDB.json')));
 const towns=new Map(p.trail.map(t=>[t.id,t]));
 if(towns.size<2||!p.routes.length)throw Error('Add two towns and connect them.');
 if(towns.size!==p.trail.length||p.trail.some(t=>!t.name?.trim()||typeof t.id!=='string'||!t.id))throw Error('Give every town a unique ID and a name.');
 const roads=Object.keys(db.RouteWaypointMaps).map(k=>k.split('#')).filter(([r,,s])=>/^Route(?!00)\d\d[a-z0-9]*$/.test(r)&&s==='None').map(([road,map])=>({road,map,...db.Routes[road]}));
 const edges=new Set();
 for(const e of p.routes){
  const pair=JSON.stringify([e.from,e.to]);
  if(!towns.has(e.from)||!towns.has(e.to)||e.from===e.to||edges.has(pair))throw Error('Check for duplicate, missing or self-linked towns.');
  edges.add(pair);
 }
 const bound=new Map([[p.trail[0].id,'Independence']]),used=new Set(['Independence']);
 const picked=new Map();
 let attempts=0;
 function search(){
  if(++attempts>10000)throw Error('Too many possible mappings. Pin a road at a fork.');
  const e=p.routes.find(e=>bound.has(e.from)&&!picked.has(e));
  if(!e)return bound.size===towns.size&&picked.size===p.routes.length;
  for(const r of roads){
   if(r.Start!==bound.get(e.from)||e.road&&e.road!==r.road)continue;
   const fresh=!bound.has(e.to);
   if(fresh?used.has(r.End):bound.get(e.to)!==r.End)continue;
   bound.set(e.to,r.End);used.add(r.End);picked.set(e,r);
   if(search())return true;
   picked.delete(e);
   if(fresh){bound.delete(e.to);used.delete(r.End)}
  }
  return false;
 }
 if(!search())throw Error('No matching native path from Independence. Connect all towns. The first fork is after four roads. Check any pinned routes.');
 const layouts=new Map(),warnings=[],legs=[];
 for(const [e,r] of picked){
  const visual=db.WaypointMaps[r.map].VisualLink;
  const {points}=layout(cache,visual);
  const routes=Object.keys(db.WaypointConnections).filter(k=>k.startsWith(r.map+'#')).map(k=>{const [,from,to]=k.split('#');return {from,to}});
  const trail=Object.entries(points).map(([k,v])=>{
   const pos=p.geometry?.[r.map]?.[k]||v;
   return {id:k,nativeNode:k,name:k==='Node_LocStart'?towns.get(e.from).name:k==='Node_LocEnd'?towns.get(e.to).name:k,x:pos.x,y:pos.y,fixedX:!v.Left,fixedY:!v.Top};
  });
  const shared=Object.keys(db.RouteWaypointMaps).filter(k=>k.split('#')[1]===r.map).map(k=>k.split('#')[0]);
  const leg={from:e.from,to:e.to,road:r.road,layout:r.map,miles:r.Distance,shared,trail,routes};
  nativeBuild(leg,null,cache);
  legs.push(leg);
  if(layouts.has(r.map))warnings.push(r.road+' shares stop positions with '+layouts.get(r.map));
  layouts.set(r.map,r.road);
 }
 for(const [id,key] of bound){
  const other=roads.filter(r=>r.Start===key&&!legs.some(l=>l.road===r.road));
  if(other.length)warnings.push(towns.get(id).name+' also connects to '+other.map(x=>x.End).join(', '));
 }
 return {legs,warnings,towns:p.trail.map(t=>({id:t.id,name:t.name,gameId:bound.get(t.id)}))};
}
export function buildAtlas(p,root,cache){
 const result=plan(p,cache);
 for(const leg of result.legs)nativeBuild(leg,root,cache);
 return result;
}
