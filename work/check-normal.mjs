import assert from 'node:assert/strict';
import fs from 'node:fs';
import {slots,unpack} from '../family-state.mjs';
const load=name=>JSON.parse(fs.readFileSync('work/family-lab/normal-'+name+'.json')).TrailRun.S_OregonTrail;
const vars=s=>s.Quests.ZZStudioFamily.Variables;
const summary={};
for(const name of ['quests','affair','Cholera','Dysentery','Fever','Measles','Typhoid','Infection']){
 const s=load(name),v=vars(s),stages=slots.map(k=>unpack(v[k]).stage);
 if(name==='quests')assert.deepEqual(stages,[5,4,1,1,1,8]);
 else if(name==='affair'){assert.equal(stages[0],6);assert.equal(v.SearchAmt,4)}
 else {assert(s.Characters[0].StatusEffects[name].DaysRemaining>0);assert.equal(unpack(v.Char1).bond,92)}
 summary[name]={stages,checks:s.SkillChecksPerformed,successes:s.SkillChecksSucceeded};
}
fs.writeFileSync('work/normal-results.json',JSON.stringify(summary,null,2));
console.log(summary);
