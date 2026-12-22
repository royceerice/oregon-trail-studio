import fs from 'node:fs';
import assert from 'node:assert/strict';
import {seed,slots,keys,unpack} from '../family-state.mjs';
const pairs={'0_1':'sweethearts','0_2':'parent_child','0_3':'best_friends','1_2':'sweethearts','1_3':'siblings','2_3':'rivals'};
const rows=[];
for(let step=1;step<=12;step++){
 const run=JSON.parse(fs.readFileSync('work/family-lab/report.txt.pair'+step)).TrailRun.S_OregonTrail;
 const v=run.Quests.ZZStudioFamily.Variables;
 assert.equal(v.SearchCount,step);
 const states=slots.map((k,i)=>{
  const expected=seed({pairs},keys[i]);
  if(i<step){expected.bond+=8;expected.tension=Math.max(0,expected.tension-6)}
  if(i+6<step){
   const family=[1,4].includes(i);
   expected.bond=Math.min(100,expected.bond+(family?15:18));
   if(!family)expected.spark=Math.min(100,expected.spark+15);
  }
  const actual=unpack(v[k]);
  assert.deepEqual(actual,expected,'step '+step+' slot '+k+' '+JSON.stringify(actual));
  return actual;
 });
 rows.push({step,states});
}
console.table(rows.map(r=>r.states.map(s=>s.bond)));
fs.writeFileSync('work/six-pair-results.json',JSON.stringify(rows,null,2))
