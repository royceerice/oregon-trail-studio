import {layout} from '../native.mjs';
import {parseLocres} from '../locres.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const p=JSON.parse(fs.readFileSync('work/native-test.json'));
const db=JSON.parse(fs.readFileSync('cache/extracted/TheOregonTrail/Content/DB/GameDB.json'));
const v=db.WaypointMaps[p.layout].VisualLink;
const {points,u}=layout('work/road-audit',v);
const orig=layout('cache/extracted',v);
for(const l of p.trail){
 const pt=points[l.nativeNode];
 assert(Math.abs(pt.x-l.x)<.001&&Math.abs(pt.y-l.y)<.001);
 for(const k of ['Top','Left'])u.writeFloatLE(orig.u.readFloatLE(pt[k]),pt[k]);
}
assert(u.equals(orig.u));
const loc=parseLocres(fs.readFileSync('work/road-audit/TheOregonTrail/Content/Localization/Game/en/Game.locres'));
const route=db.Routes[p.road];
for(const [key,name] of [[route.Start,p.start],[route.End,p.destination]])assert.equal(loc.entries.find(e=>e.key===key).text,name);
const edges=Object.keys(db.WaypointConnections).filter(x=>x.startsWith(p.layout+'#')).map(x=>x.split('#').slice(1));
function visit(n,path=[]){
 assert(!path.includes(n));assert(points[n]);
 const next=edges.filter(([a])=>a===n);
 if(!next.length){assert.equal(n,'Node_LocEnd');console.log(path.join(' > '),' > ',p.destination);return 1}
 return next.reduce((s,[,b])=>s+visit(b,[...path,n]),0)
}
assert.equal(visit('Node_LocStart'),4);
console.log('Eight native positions verified, four paths, both names, only coordinate bytes changed in widget.');
