import {addPlaces} from './places.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {parseLocres,patchLocres} from './locres.mjs';

const content='TheOregonTrail/Content/';
export function layout(cache,visual){
 if(!/^WBP_Waypoints_Map_\w+$/.test(visual))throw Error('Unknown layout');
 const rel=content+'UI/Waypoints/Maps/'+visual;
 const b=fs.readFileSync(path.join(cache,rel+'.uasset')),u=fs.readFileSync(path.join(cache,rel+'.uexp'));
 if(b.readUInt32LE(0)!==0x9e2a83c1||b.readInt32LE(24)!==b.length)throw Error('Unexpected Unreal package');
 const names=[],objects=[],points={};
 let pos=b.readInt32LE(45);
 for(let j=0;j<b.readInt32LE(41);j++){
  const len=b.readInt32LE(pos);
  if(len<=0||len>1024)throw Error('Unknown name table');
  names.push(b.toString('latin1',pos+4,pos+3+len));pos+=8+len;
 }
 for(let j=0;j<b.readInt32LE(57);j++){
  const o=b.readInt32LE(61)+104*j;
  objects.push({name:names[b.readInt32LE(o+16)],size:b.readInt32LE(o+28),pos:b.readInt32LE(o+36)-b.length});
 }
 for(const obj of objects.filter(x=>x.name==='CanvasPanelSlot')){
  const fields={};
  for(let o=obj.pos;o<=obj.pos+obj.size-29;o++){
   const key=names[u.readInt32LE(o)],type=names[u.readInt32LE(o+8)];
   if(u.readInt32LE(o+16)!==4||u.readInt32LE(o+4)!==0||u.readInt32LE(o+12)!==0)continue;
   if(type==='FloatProperty'&&(key==='Left'||key==='Top'))fields[key]=o+25;
   if(type==='ObjectProperty'&&key==='Content')fields.node=objects[u.readInt32LE(o+25)-1]?.name;
  }
  if(!fields.node?.startsWith('Node'))continue;
  const {Left,Top,node}=fields;
  points[node]={Left,Top,x:50+(Left?u.readFloatLE(Left):0)/19.2,y:50+(Top?u.readFloatLE(Top):0)/7.2};
 }
 return {b,u,rel,points};
}
export function nativeBuild(p,root,cache){
 const db=JSON.parse(fs.readFileSync(path.join(cache,content+'DB/GameDB.json')));
 const route=db.Routes[p.road];
 if(!route||!Object.keys(db.RouteWaypointMaps).some(k=>k.startsWith(p.road+'#'+p.layout+'#')))throw Error('Choose a matching road and layout.');
 const {b,u,rel,points}=layout(cache,db.WaypointMaps[p.layout].VisualLink);
 const nodes=new Map(p.trail.map(l=>[l.id,l.nativeNode]));
 const links=new Set(Object.keys(db.WaypointConnections).filter(k=>k.startsWith(p.layout+'#')));
 if(p.routes.length!==links.size||p.routes.some(e=>!links.delete([p.layout,nodes.get(e.from),nodes.get(e.to)].join('#'))))throw Error('Native layouts require the original connections. Use Roads mode for other forks.');
 if(new Set(nodes.values()).size!==Object.keys(points).length||nodes.size!==p.trail.length)throw Error('Restore the original stops.');
 const labels={};
 for(const l of p.trail){
  const pt=points[l.nativeNode];
  if(!pt||!l.name?.trim()||!Number.isFinite(l.x)||!Number.isFinite(l.y)||l.x<4||l.x>96||l.y<4||l.y>96)throw Error('Check stop positions and names.');
  for(const [key,value] of [['Left',(l.x-50)*19.2],['Top',(l.y-50)*7.2]]){
   if(pt[key])u.writeFloatLE(value,pt[key]);
   else if(Math.abs(value)>.01)throw Error(l.name+' has a fixed '+key+' coordinate.');
  }
  if(l.nativeNode==='Node_LocStart')labels[route.Start]=l.name.trim();
  if(l.nativeNode==='Node_LocEnd')labels[route.End]=l.name.trim();
 }
 addPlaces(p,db,root,cache);
 if(!root)return;
 function write(file,data){
  const out=path.join(root,file);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,data);
 }
 write(rel+'.uasset',b);write(rel+'.uexp',u);
 const loc=content+'Localization/Game/en/Game.locres';
 const data=fs.readFileSync(path.join(fs.existsSync(path.join(root,loc))?root:cache,loc));
 const edits={};
 for(const e of parseLocres(data).entries){
  if(Object.hasOwn(labels,e.key))edits[e.index]=labels[e.key];
  if(e.key.endsWith('_LocationCapital')&&labels[e.key.slice(0,-16)])edits[e.index]=labels[e.key.slice(0,-16)].toUpperCase();
 }
 write(loc,patchLocres(data,edits));
}
