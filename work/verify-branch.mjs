import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const demo='workspace/profiles/Default/studio-projects/ash-ford-independent.json';
const p=JSON.parse(fs.readFileSync(demo));
const dir=fs.mkdtempSync('work/branch-test-');
const file=dir+'/test.json';
function run(input){
 execFileSync(process.execPath,['work/native-branch.mjs',input],{stdio:'pipe'});
 return JSON.parse(fs.readFileSync('work/native-lab/branch.json')).added;
}
const ref=run(demo);
try{
 p.trail.splice(1,3,...p.trail.slice(1).reverse());
 p.routes.reverse();
 fs.writeFileSync(file,JSON.stringify(p));
 assert.deepEqual(run(file),ref);
 p.routes.pop();
 fs.writeFileSync(file,JSON.stringify(p));
 assert.throws(()=>run(file));
 console.log('Stable IDs after reordering, removal rejected');
}finally{run(demo)}
