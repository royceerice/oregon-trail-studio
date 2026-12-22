// Run from the repository root with node work/replay-report-test.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

fs.mkdirSync('work/trial',{recursive:true});
const folder=fs.mkdtempSync('work/trial/report-test-');
const put=(name,data)=>fs.writeFileSync(folder+'/'+name,data);
const item=(x,Item='ItemTrailMap',Count=1)=>({Item,Count,Position:[x,0]});
const save=(Inventory,id='Custom')=>JSON.stringify({TrailRun:{[id]:{Inventory,Location:'Harbor'}}});
const before=save([item(0),item(1),item(-1),item(-2,'ItemAmmo',39)]);
const after=save([item(0),item(1),item(2),item(3,'ItemAmmo',39)]);
function check(saves,status,pattern){
 put('saves.txt',saves.join('\n'));
 const result=spawnSync(process.execPath,['work/replay-report.mjs',folder],{encoding:'utf8'});
 assert.equal(result.status,status,result.stderr+result.stdout);
 assert.match(result.stdout,pattern);
}
put('campaign.txt','scenario=Custom\n');
put('report.txt','1 saved\n2 REPACK\n3 saved\nPASS advanced 10 miles\nend');
check([before,after],0,/Verified ItemAmmo/);
check([before,save([item(0),item(1),item(3,'ItemAmmo',39)])],1,/FAIL ItemTrailMap/);
check([before,before],1,/FAIL ItemAmmo/);
check([before],1,/FAIL ItemTrailMap/);
check([before,save([],'Wrong'),after],1,/FAIL ItemTrailMap/);
check([save([],'Wrong')],1,/FAIL Campaign/);
put('report.txt','1 REPACK\n2 saved\nPASS advanced 10 miles\nend');
put('input.save',before);
check([after],0,/Verified ItemTrailMap/);
console.log('Replay report checks passed');
