import {installFamilyQuest,dbPath} from '../family-quest.mjs';
import {compileRelationshipsToStaging,DEFAULT_REL_CONFIG} from '../relationships.mjs';
import {isolateState} from '../save-state.mjs';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const stagingDir=process.argv.includes('--direct')?fs.mkdtempSync('work/family-dispatch-'):'work/family-real',cacheDir='cache/extracted';
const selection=process.argv.includes('--profile')?JSON.parse(fs.readFileSync('workspace/profiles/Default/relationships.json')):{};
const config={...DEFAULT_REL_CONFIG,...selection,sideActivities:{...DEFAULT_REL_CONFIG.sideActivities,...selection.sideActivities}};
console.log(compileRelationshipsToStaging({config,cacheDir,stagingDir}).generatedStrings);
isolateState(stagingDir,cacheDir);
installFamilyQuest(stagingDir,cacheDir,{pages:!process.argv.includes('--direct')});
const file=stagingDir+'/TheOregonTrail/Content/Events/Trigger/E_StartDay.json';
let sd=JSON.parse(fs.readFileSync(file));
if(process.argv.includes('--direct')){
for(const [i,n] of Object.entries(sd.Nodes))if(i.startsWith("SetVisualState#")){for(let x of Object.values(sd.Nodes))for(let k of ["Next","SuccessNext"])if(x[k]===i)x[k]=n.Next}
// Lab only. Route the same graph through the repeatable rest service.
delete sd.Tags;
const db=stagingDir+'/'+dbPath;
fs.writeFileSync(db,fs.readFileSync(db,'utf8').replace('ZZStudioFamily#Trigger/E_StartDay','ZZStudioFamily#E_Service_Rest'));
sd.Nodes[sd.StartNode].NextEvent='E_Service_Rest';
if(process.argv.includes('--portrait')){
 const choices={E_Fam_MasterHub:0,E_Life_Pick:0,E_Life_Main:5,E_Life_Camp:3};
 const edges={};
 for(const [k,v] of Object.entries(sd.Nodes)){
 if(k.startsWith('MenuSelect')&&v.Text[0] in choices)edges[k]=v.MenuOptions[choices[v.Text[0]]].NextNode;
 if(k.startsWith('DisplayPage')&&v.Text[0]==='E_Life_Portrait')edges[k]=v.Next;
 }
 for(const n of Object.values(sd.Nodes))for(const key of ['Next','SuccessNext'])while(edges[n[key]])n[key]=edges[n[key]];
}
fs.writeFileSync(file.replace('Trigger/E_StartDay','E_Service_Rest'),JSON.stringify(sd))}
execFileSync('tools/repak.exe',['pack','--version','V11',stagingDir,'work/family-lab/TheOregonTrail/Content/Paks/StudioProbe_P.pak']);
