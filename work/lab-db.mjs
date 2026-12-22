import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const dbdir='TheOregonTrail/Content/DB/',dir='work/native-lab/',stage='work/probe-data/';
const db=JSON.parse(fs.readFileSync('cache/extracted/'+dbdir+'GameDB.json'));
const add=(t,k,r)=>{if(k in db[t])throw Error(k);db[t]={[k]:r,...db[t]}};
add('Shops','AAStoreAsh',{...db.Shops.StoreFortKearny,CostMultiply:1.23});
add('Locations','AAAshFord',{...db.Locations.FortKearny,Shop:'AAStoreAsh',UniqueID:74});
add('Routes','AARoad',{...db.Routes.Route04,Start:'Independence',End:'AAAshFord',Distance:7});
for(const [names,old,key] of [[['ShopItems','ShopWagons'],'StoreFortKearny','AAStoreAsh'],[['LegLocations','LocationVisuals','LocationNPCs','LocationEvents'],'FortKearny','AAAshFord'],[['RouteWaypointGroups','RouteWaypointMaps','RouteWaypoints'],'Route04','AARoad']])
 for(const t of names)for(const [k,v] of Object.entries(db[t]))if(k.split('#').includes(old))add(t,k.replace(old,key),v);
fs.mkdirSync(stage+dbdir,{recursive:true});
let raw=fs.readFileSync('cache/extracted/'+dbdir+'GameDB.json','utf8');
const orig=JSON.parse(raw);
for(const t in db){
 if(process.argv[2]&&!process.argv.slice(2).includes(t))continue;
 const added=Object.entries(db[t]).filter(([k])=>!(k in orig[t]));
 if(!added.length)continue;
 const key='\n  "'+t+'" : {';
 if(!raw.includes(key))throw Error(t);
 raw=raw.replace(key,key+'\n'+JSON.stringify(Object.fromEntries(added)).slice(1,-1).replace('"Distance":7,','"Distance":7.0,')+',');
}
fs.writeFileSync(stage+dbdir+'GameDB.json',raw);
const csv='TheOregonTrail/Content/StringTables/Game/ST_Database.csv';
fs.mkdirSync(stage+csv.slice(0,csv.lastIndexOf('/')),{recursive:true});
fs.writeFileSync(stage+csv,fs.readFileSync('cache/extracted/'+csv,'utf8')+'\r\nAAAshFord,Ash Ford,,,,,,910001\r\nAAStoreAsh,Ash Ford Store,,,,,,910002\r\nAARoad,New Road,,,,,,910003\r\n');
execFileSync('tools/repak.exe',['pack','--version','V11',stage,dir+'TheOregonTrail/Content/Paks/StudioProbe_P.pak']);
