import {installFamilyQuest,dbPath} from '../family-quest.mjs';
import {compileRelationshipsToStaging,DEFAULT_REL_CONFIG} from '../relationships.mjs';
import {isolateState} from '../save-state.mjs';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const stagingDir=fs.mkdtempSync('work/screens-'),cacheDir='cache/extracted';
const selection=JSON.parse(fs.readFileSync('workspace/profiles/Default/relationships.json'));
const config={...DEFAULT_REL_CONFIG,...selection,sideActivities:{...DEFAULT_REL_CONFIG.sideActivities,...selection.sideActivities}};
const file=stagingDir+'/TheOregonTrail/Content/Events/Trigger/E_StartDay.json';
let sd;
// Isolated rendering stress test. Retain all native Text bindings and present
// every choice together, even mutually exclusive ones. No outcomes executed.
config.pairs={'0_1':'spouses','0_2':'parent_child','0_3':'best_friends','1_2':'sweethearts','1_3':'siblings','2_3':'rivals'};
compileRelationshipsToStaging({config,cacheDir,stagingDir});
isolateState(stagingDir,cacheDir);installFamilyQuest(stagingDir,cacheDir);
sd=JSON.parse(fs.readFileSync(file));
const selected=Object.entries(sd.Nodes).filter(([k,n])=>k.startsWith('MenuSelect')||k.startsWith('DisplayPage')&&/^E_Life_(Ring|Feast|Burn|Vows|Glance2|Fight2|Promise2|Lie2|Lesson[123]|Practice[123]|Blame|Axle|Brace|Allies|Brawl)$/.test(n.Text[0]));
if(process.argv.includes('--retry')){
 const retry=JSON.parse(fs.readFileSync('work/recapture.json'));
 const filtered=selected.filter((item,i)=>retry.includes(i+1));
 selected.splice(0,selected.length,...filtered);
 const dir=stagingDir+'/TheOregonTrail/Content/Events/';
 let duo=false;
 for(const p of fs.readdirSync(dir,{recursive:true}).filter(x=>x.endsWith('.json'))){
  const e=JSON.parse(fs.readFileSync(dir+p));
  if(!e.Locals?.FamRoster)continue;
  for(const [k,n] of Object.entries(e.Nodes)){
   const key=Array.isArray(n.Text)?n.Text[0]:n.Text;
   if(!n.MenuOptions||!(key?.startsWith('E_Fam_WP_')||(!duo&&key==='E_Life_Duo')))continue;
   const copy=JSON.parse(JSON.stringify(n).replaceAll('$FamWpA','$FamSlot0').replaceAll('$FamWpB','$FamSlot1').replaceAll('$FamMate','$FamSlot'));
   selected.push([p+'/'+k,copy]);
  }
  duo=true;
 }
}
let serial=26000;
function add(kind,props){const k=kind+'#'+serial++;sd.Nodes[k]={EditorPosition:[0,0],...props};return k}
let next=add('DevRerouteNode',{});
const list=[];
sd.Locals.Review=0;
for(const [i,[k,original]] of [...selected.entries()].reverse()){
 const obj=structuredClone(original), menu=!!obj.MenuOptions;
 if(menu)for(const o of obj.MenuOptions){delete o.Condition;o.NextNode=next}
 else obj.Next=next;
 const page=add(menu?'MenuSelect':'DisplayPage',obj);
 next=add('SetLocal',{VariableName:'Review',Value:i+1,Next:page});
 list.unshift({name:Array.isArray(obj.Text)?obj.Text[0]:obj.Text,menu,buttons:obj.MenuOptions?.length||0,source:k});
}
for(const [VariableName,Value] of Object.entries({LifeA:'$FamSlot0',LifeB:'$FamSlot1',LifeBond:80,LifeTension:5,LifeSpark:75}))next=add('SetLocal',{VariableName,Value,Next:next});
const hub=Object.entries(sd.Nodes).find(([,n])=>n.Text?.[0]==='E_Fam_MasterHub')[0];
for(const n of Object.values(sd.Nodes))if(n.Next===hub)n.Next=next;
fs.writeFileSync(file,JSON.stringify(sd));
fs.writeFileSync(process.argv.includes('--retry')?'work/retry-list.json':'work/screen-list.json',JSON.stringify(list,null,2));
console.log(list.length);
execFileSync('tools/repak.exe',['pack','--version','V11',stagingDir,'work/family-lab/TheOregonTrail/Content/Paks/StudioProbe_P.pak']);