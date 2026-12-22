import fs from 'node:fs';
import path from 'node:path';
const base='TheOregonTrail/Content/';
export function activities(db,road,cache){
 const result={};
 for(const entry of Object.keys(db.RouteWaypoints)){
  const [id,k]=entry.split('#');
  const ev=db.Waypoints[k]?.Event;
  if(id===road&&/^Waypoint\/E_Way_\w+$/.test(ev)&&fs.existsSync(path.join(cache,base+'Events/'+ev+'.json')))result[k]=ev;
 }
 return result;
}
export function addPlaces(p,db,root,cache){
 if(!p.places?.length)return;
 const available=activities(db,p.road,cache), seen=new Set(), scripts=new Map(),rows=[];
 const read=file=>fs.readFileSync(path.join(root&&fs.existsSync(path.join(root,file))?root:cache,file),'utf8');
 const write=(file,data)=>{
  const dest=path.join(root,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);
 };
 const table=base+'StringTables/Events/ST_Events.csv',csv=read(table);
 function text(t){
  if(typeof t!=='string'||!t.trim()||t.length>500)throw Error('Fill in each place field using up to 500 characters.');
  const key='E_StudioPlace_'+p.road+'_'+rows.length;
  if(csv.includes(key+','))throw Error('Location string already exists.');
  rows.push(key+',"'+t.trim().replace(/"/g,'""')+'",,,,,,'+(192000+rows.length)+',BASE,');
  return [key]
 }
 for(const [i,l] of p.places.entries()){
  if(!Object.hasOwn(available,l.activity)||seen.has(l.activity))throw Error('Choose a distinct supported activity for each place.');
  seen.add(l.activity);
  const file=base+'Events/'+available[l.activity]+'.json';
  if(!scripts.has(file))scripts.set(file,JSON.parse(read(file)));
  const ev=scripts.get(file),next=ev.StartNode;
  if(!ev.Nodes[next])throw Error('No entry point for '+l.activity);
  function node(type,body){
   const id=type+'#'+(24000+i);
   if(ev.Nodes[id])throw Error('Place node conflict in '+file);
   ev.Nodes[id]={EditorPosition:[0,0],...body};return id;
  }
  const visit=node('DisplayPage',{Text:text(l.visit),Next:next});
  const menu=node('MenuSelect',{Text:text(l.title+'\n'+l.arrival),MenuOptions:[
   {EditorPosition:[0,0],Text:text(l.action),NextNode:visit},
   {EditorPosition:[0,0],Text:text('Continue to activity'),NextNode:next}
  ]});
  ev.StartNode=node('IfElse',{Condition:['And',['IsRoute',p.road],['IsWaypointType',l.activity]],SuccessNext:menu,Next:next});
 }
 if(!root)return;
 for(const [file,ev] of scripts)write(file,JSON.stringify(ev,null,2));
 write(table,csv+'\r\n'+rows.join('\r\n')+'\r\n');
}
