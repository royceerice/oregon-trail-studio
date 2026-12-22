import routeScenes from './public/routes.js';
import fs from 'node:fs';
import path from 'node:path';

export const targets=['Global','LegS01','LegS02','LegS03','LegS04','LegS05'];
export function mapPath(slot){
 if(!targets.includes(slot))throw Error('Choose an Oregon map slot');
 return 'TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_'+slot+'_Background';
}
export function writeMap(p,root,cache,parse){
 if(!p.map.slot)return;
 const rel=mapPath(p.map.slot), src=path.join(cache,rel), dest=path.join(root,rel);
 const bytes=Buffer.from(p.pixels||'','base64');
 const data=fs.readFileSync(src+'.uexp');
 const {width,height,mips,format}=parse(data), mip=mips[0];
 if(width!==1024||height!==668||format!=='PF_B8G8R8A8'||mips.length!==1||!mip.isInline||bytes.length!==mip.elemCount||bytes.length!==width*height*4)throw Error('Map texture layout changed. Restage the map.');
 for(let i=0;i<bytes.length;i+=4)[bytes[i],bytes[i+2]]=[bytes[i+2],bytes[i]];
 bytes.copy(data,mip.dataOffset);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.copyFileSync(src+'.uasset',dest+'.uasset');
 fs.writeFileSync(dest+'.uexp',data);
}
export function campaign(p){
 if(p.mode==='routes'){
  const ids=new Set(p.trail.map(t=>t.id)),links=new Set();
  for(const e of p.routes){
   const pair=e.from+'#'+e.to;
   if(!ids.has(e.from)||!ids.has(e.to)||links.has(pair)||e.from===e.to||!Number.isSafeInteger(Number(e.miles))||Number(e.miles)<=0)throw Error('Check road endpoints, duplicates and miles.');
   links.add(pair);
  }
  if(!links.size)throw Error('Connect at least two stops.');
  return {...p,scenes:routeScenes(p)};
 }
 if(p.mode!=='trail')return p;
 if(!p.trail.length)throw Error('Add a stop to the trail first.');
 const scenes=p.trail.map((l,i)=>({
  id:l.id,stop:l.id,title:l.terrain||'On the trail',setup:l.choice||'You reach '+l.name+'.',
  options:p.trail[i+1]?[{label:'Continue toward '+p.trail[i+1].name,to:p.trail[i+1].id,morale:0}]:[]
 }));
 return {...p,scenes};
}
export function distances(p){
 const miles=new Map();
 let sum=0;
 for(const leg of p.trail){
  const n=Number(leg.distance||0);
  if(!leg.name?.trim()||!Number.isInteger(n)||n<0)throw Error('Each stop needs a name and whole, nonnegative miles.');
  sum+=n;
  miles.set(leg.id,sum);
 }
 return miles;
}
// At a merge, use the shortest incoming distance so either fork can unlock the next stop.
export function routeConditions(cache){
 const db=JSON.parse(fs.readFileSync(path.join(cache,'TheOregonTrail/Content/DB/GameDB.json'),'utf8'));
 const routes=Object.entries(db.Routes).filter(([k])=>/^Route(?!00)\d\d[a-z0-9]*$/.test(k));
 const start={Independence:0};
 for(let i=0;i<routes.length;i++)for(const [,r] of routes)
  if(start[r.Start]!=null)start[r.End]=Math.min(start[r.End]??Infinity,start[r.Start]+r.Distance);
 function any(list){
  if(list.length===1)return list[0];
  const mid=list.length>>1;
  return ['Or',any(list.slice(0,mid)),any(list.slice(mid))];
 }
 return miles=>{
  if(miles===0)return ['IsScenarioType','S_OregonTrail'];
  const checks=[];
  for(const [id,r] of routes){
   const offset=miles-start[r.Start], active=['IsRoute',id];
   if(offset<=0)checks.push(active);
   else if(offset<r.Distance)checks.push(['And',active,['Greater',['GetLocationPreviousDistance'],offset-1]]);
  }
  if(!checks.length||miles>=start.OregonCity)throw Error('Trail exceeds playable distance. Keep stops below '+start.OregonCity+' miles.');
  return ['And',['IsScenarioType','S_OregonTrail'],any(checks)];
 }
}
