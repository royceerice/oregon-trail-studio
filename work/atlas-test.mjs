import fs from 'node:fs';
import assert from 'node:assert/strict';
import {plan,buildAtlas} from '../atlas.mjs';
import {parseLocres} from '../locres.mjs';
import {layout} from '../native.mjs';
const cache='cache/extracted',root=fs.mkdtempSync('work/atlas-');
const names=['Cedar Camp','Ash Ford','Lantern Mill','Willow Springs','Pine Fort','Slate Crossing','Granite Bluff','Copper Spire'];
const trail=names.map((name,i)=>({id:'custom-'+i,name,x:88-i*11,y:i===5?28:53}));
const routes=[[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[5,6],[6,7]].map(([i,j])=>({from:trail[i].id,to:trail[j].id}));
const p={title:'The Lantern Road',id:'lantern-road',mode:'atlas',trail,routes,geometry:{Map_2_05_Default:{Node1b:{x:55,y:78}}},map:{},scenes:[],story:[]};
const r=buildAtlas(p,root,cache);
assert.equal(r.legs.length,8);
const loc=parseLocres(fs.readFileSync(root+'/TheOregonTrail/Content/Localization/Game/en/Game.locres'));
for(const t of r.towns)assert.equal(loc.entries.find(e=>e.key===t.gameId)?.text,t.name);
for(const leg of r.legs){
 const points=layout(root,'WBP_Waypoints_'+leg.layout).points;
 for(const l of leg.trail)assert(Math.abs(l.x-points[l.id].x)<.01&&Math.abs(l.y-points[l.id].y)<.01);
}
assert.throws(()=>plan({...p,routes:[...routes,{from:'custom-0',to:'custom-2'}]},cache));
assert.throws(()=>plan({...p,routes:routes.slice(1)},cache));
console.log(root,r.legs.map(l=>l.road),r.warnings);
fs.writeFileSync(root+'/../lantern-road.json',JSON.stringify(p,null,2))
