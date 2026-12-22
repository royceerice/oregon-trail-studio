import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate} from '../journeys.mjs';
import {routeConditions,distances,mapPath,targets} from '../trail.mjs';
const cache='cache/extracted', check=routeConditions(cache);
// The pack's own database: it registers the quest that holds the progress.
const db=JSON.parse(fs.readFileSync(process.argv[2]+'/miles/TheOregonTrail/Content/DB/GameDB.json'));
const sd=JSON.parse(fs.readFileSync(process.argv[2]+'/miles/TheOregonTrail/Content/Events/Trigger/E_StartDay.json'));
const nodes=sd.Nodes, entry=nodes['IfElse#4'].SuccessNext;
let progress=0, distance=0;
function run([op,a,b]){
 switch(op){
 case 'Not':return !run(a);
 case 'Equal':return run(a)===b;
 case 'And':return run(a)&&run(b);
 case 'Or':return run(a)||run(b);
 case 'IsScenarioType':return a==='S_OregonTrail';
 case 'IsRoute':return a==='Route01';
 case 'GetLocationPreviousDistance':return distance;
 case 'Greater':return run(a)>b;
 case 'GetQuestValue':assert(db.QuestVariables[a+'#'+b]);return progress;
 default:throw Error(op)
 }
}
function play(){
 let id=entry;
 while(/^(IfElse|SetLocal)#/.test(id)&&+id.split('#')[1]>=19999){
 const n=nodes[id];id=n.Condition&&run(n.Condition)?n.SuccessNext:n.Next;
 }
 return id
}
for(const i of [0,1]){
 progress=0;distance=13;assert(!/^MenuSelect#2\d{4}$/.test(play()||''));
 distance=14;const menu=nodes[play()];let id=menu.MenuOptions[i].NextNode;
 if(i===0){assert.equal(nodes[id].Value,1);id=nodes[id].Next}
 progress=nodes[id].SetDataFunc;
 distance=22;const ending=nodes[play()];assert(ending.Text);assert.equal(ending.MenuOptions.length,1);progress=nodes[ending.MenuOptions[0].NextNode].SetDataFunc;
 assert(!/^MenuSelect#2\d{4}$/.test(play()||''));
}
for(const slot of targets)assert(fs.existsSync(cache+'/'+mapPath(slot)+'.uexp'));
assert.throws(()=>check(99999));assert.throws(()=>distances({trail:[{name:'a',distance:-1}]}));
const a={id:'a',title:'a',setup:'x',options:[]};
assert.throws(()=>validate({scenes:[a,{...a,id:'b'}]}),/No path/);
assert.throws(()=>validate({scenes:[{...a,options:[{to:'a',label:'x',morale:0}]}]}),/exit/);
console.log('Both compiled branches, mileage, registered quest state, endings, map sources and invalid inputs passed');
