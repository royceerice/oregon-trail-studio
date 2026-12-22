// Isolated startup lab only. The regular profile packer still rejects DB files.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compileBranch} from '../native-branch.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const project=JSON.parse(fs.readFileSync(process.argv[2]||'workspace/profiles/Default/studio-projects/ash-ford-independent.json'));

const first=process.argv.includes('--lookup-test');
const lab='work/native-lab/',stage=fs.mkdtempSync('work/branch-')+'/';
const {commit,dbfile,csv,out,added,ids}=compileBranch(project,stage,'cache/extracted',lab,first);
const pack=lab+'TheOregonTrail/Content/Paks/StudioProbe_P.pak';
execFileSync('tools/repak.exe',['pack','--version','V11',stage,pack]);
const unpack=fs.mkdtempSync('work/branch-check-');
execFileSync('tools/repak.exe',['unpack','--output',unpack,pack]);
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(unpack,dbfile))),out);
assert.deepEqual(fs.readFileSync(path.join(unpack,csv)),fs.readFileSync(stage+csv));
commit();
fs.writeFileSync(lab+'branch.json',JSON.stringify({first,project:project.id,ids:[...ids],added},null,2));
console.log(stage,first?'lookup test':'append only',Object.keys(out.Locations).length,'locations',Object.keys(out.Routes).length,'roads',Object.keys(out.Shops).length,'shops');
