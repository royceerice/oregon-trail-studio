import fs from 'node:fs';
import assert from 'node:assert/strict';
import {slots,unpack} from '../family-state.mjs';
const read=name=>JSON.parse(fs.readFileSync('work/family-lab/'+name+'.json')).TrailRun.S_OregonTrail;
const vars=r=>r.Quests.ZZStudioFamily.Variables;
const stages=name=>slots.map(k=>unpack(vars(read(name))[k])?.stage);
const results={};
assert.deepEqual(stages('quests'),[5,4,1,1,1,8]);
results.quests={stages:stages('quests'),successes:read('quests').SkillChecksSucceeded};
assert.equal(read('fail').SkillChecksPerformed,5);
assert.equal(read('fail').SkillChecksSucceeded,0);
assert.deepEqual(stages('fail'),[3,3,1,2,1,9]);
results.failedChecks=5;
assert.equal(stages('affair')[0],6);
assert.equal(vars(read('affair')).SearchAmt,4);
results.affair='estranged';
results.illness={};
for(const name of ['Cholera','Dysentery','Typhoid','Measles','Fever','Infection']){
 const r=read(name);
 assert(r.Characters[0].StatusEffects[name].DaysRemaining>0,name);
 const state=unpack(vars(r).Char1);
 assert.deepEqual(state,{stage:5,bond:92,tension:0,spark:75});
 results.illness[name]=state.bond;
}
results.terrain={};
for(const [index,name] of ['Prairies','HillyPrairies','Mountains','Forest','Desert','Water'].entries()){
 const v=vars(read(name));
 assert.equal(v.SearchCount,index+1);
 assert.deepEqual(unpack(v.Char1),{stage:2,bond:67,tension:0,spark:60});
 results.terrain[name]=v.SearchCount;
}
results.deaths=[];
for(let i=0;i<4;i++){
 const r=read('death'+i);
 const stats=r.Characters.map(c=>['Health','Morale','Stamina'].map(k=>c.Stats[k][0]));
 assert.equal(stats[i][0],0);
 assert(stats.every(([hp,m],j)=>i===j||hp>0&&m<6));
 assert.equal(stats[i===0?3:i===3?0:i===2?3:0][1],i===0||i===3?4:i===2?5:3);
 results.deaths.push(stats);
}
fs.writeFileSync('work/family-native-results.json',JSON.stringify(results,null,2));
console.log('Native saves verified for quests, failures, affair, six illnesses, six regions and four deaths.');
