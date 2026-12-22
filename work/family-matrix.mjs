// Lab only. Dispatch the actual compiled options through the repeatable rest service.
// Production checks and writes are retained. Presentation nodes are bypassed.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {compileRelationshipsToStaging,DEFAULT_REL_CONFIG} from '../relationships.mjs';
import {installFamilyQuest,dbPath,id} from '../family-quest.mjs';
import {isolateState} from '../save-state.mjs';
import {unit,slots} from '../family-state.mjs';
const mode=process.argv[2]||'quests',region=process.argv[3];

const root='work/family-lab',stagingDir=fs.mkdtempSync('work/matrix-'),cacheDir='cache/extracted';
const config=structuredClone(DEFAULT_REL_CONFIG);
config.pairs={'0_1':'sweethearts','0_2':'parent_child','0_3':'best_friends','1_2':'sweethearts','1_3':'siblings','2_3':'rivals'};
if(mode==='affair'){config.pairs['0_1']='spouses';config.pairs['1_2']='affair_lovers'}
if(mode==='death')config.pairs['0_1']='spouses';
if(mode==='ill')config.pairs['0_1']='spouses';
config.walkingBanterEnabled=false;
config.personalities[2].flirtiness=9;
config.backstoryHook='none';
compileRelationshipsToStaging({config,cacheDir,stagingDir});
isolateState(stagingDir,cacheDir); installFamilyQuest(stagingDir,cacheDir,{pages:false});
const file=stagingDir+'/TheOregonTrail/Content/Events/Trigger/E_StartDay.json';
const sd=JSON.parse(fs.readFileSync(file)),nodes=sd.Nodes;
if(mode!=='terrain')delete sd.Tags;
const db=stagingDir+'/'+dbPath;
if(mode!=='terrain')fs.writeFileSync(db,fs.readFileSync(db,'utf8').replace('ZZStudioFamily#Trigger/E_StartDay','ZZStudioFamily#E_Service_Rest'));
if(mode!=='terrain')nodes[sd.StartNode].NextEvent='E_Service_Rest';
let i=20100;
const node=(type,props)=>{const key=type+'#'+i++;nodes[key]={EditorPosition:[0,0],...props};return key};
const end=node('DevRerouteNode',{});
const gate=(Condition,SuccessNext,Next=end)=>node('IfElse',{Condition,SuccessNext,Next});
const step=['GetQuestValue',id,'SearchCount'],eq=(a,b)=>['Equal',a,b];
const tick=()=>node('SetQuestVariable',{QuestVariable:'SearchCount',SetDataFunc:['Add','@SearchCount',1]});
const menus=Object.fromEntries(Object.entries(nodes).filter(([k])=>k.startsWith('MenuSelect')).map(([k,n])=>[n.Text[0],[k,n]]));
const redirects={};
const route=(name,indexes)=>{
 const [key,menu]=menus[name];
 redirects[key]=indexes.reduceRight((next,x)=>{
  const [index,when]=Array.isArray(x)?x:[x];
  const opt=menu.MenuOptions[index];
  const dest=opt.Condition?gate(opt.Condition,opt.NextNode,next):opt.NextNode;
  return when?gate(when,dest,next):dest;
 },end);
};
const stage=n=>['Div',['GetQuestValue',id,slots[n]],unit];
route('E_Fam_MasterHub',[0]);
route('E_Life_Pick',[[0,['Less',stage(0),5]],[1,['Less',stage(1),4]],[3,['Not',eq(stage(3),1)]],5]);
route('E_Life_Main',[[1,eq('$LifeIndex',0)],[2,eq('$LifeIndex',1)],[1,eq('$LifeIndex',3)],3]);
route('E_Life_Love',[[0,eq('$LifeIndex',0)],1,2,3,4,5]);
route('E_Life_Jealous2',[1]);
route('E_Life_Test2',[1]);
route('E_Life_Blood',[0,1,2]);
route('E_Life_Feud',[0,1,2]);
route('E_Life_Truce',[0]);
if(mode==='six'){
 if(!process.argv.includes('--normal'))throw Error('Six-pair regression requires --normal');
 route('E_Life_Pick',slots.map((_,i)=>[i,['Or',eq(step,i+1),eq(step,i+7)]]));
 route('E_Life_Main',[[5,['Less',step,7]],0]);route('E_Life_Camp',[3]);
 route('E_Fam_Talk_Root',[0]);route('E_Fam_Talk_Past_T2',[2,0]);
}
if(mode==='fail'){
 route('E_Life_Pick',[[0,eq(step,1)],[1,['Less',step,5]],5]);
 route('E_Life_Main',[[1,eq('$LifeIndex',0)],[2,eq('$LifeIndex',1)],3]);
}
if(mode==='affair'){
 route('E_Fam_MasterHub',[2]);
 for(const key of ['Af1_Prompt','Af2_Prompt','Af2_Noise','Af3_Prompt','Af4_Prompt'])route('E_Fam_'+key,[key==='Af4_Prompt'?1:0]);
}
if(mode==='ill'){
 route('E_Life_Pick',[0]);route('E_Life_Main',[4]);route('E_Life_Work',[2]);route('E_Life_NurseFirst',[0]);
}
if(mode==='terrain'){
 const types=['Prairies','HillyPrairies','Mountains','Forest','Desert','Water'];
 if(!types.includes(region))throw Error('region');
 let raw=fs.readFileSync(db,'utf8');
 const offset=raw.indexOf('"Route01" : {',raw.indexOf('\n  "Routes" : {'));
 if(offset<0)throw Error('route');
 raw=raw.slice(0,offset)+raw.slice(offset).replace('"Region" : "Prairies"','"Region" : "'+region+'"');
 if(JSON.parse(raw).Routes.Route01.Region!==region)throw Error('region change failed');
 fs.writeFileSync(db,raw);
 route('E_Life_Pick',[0]);route('E_Life_Main',[4]);route('E_Life_Work',[1]);
 for(const [i,t] of types.entries()){
  route('E_Life_'+t,[0]);
  const k=menus['E_Life_'+t][0];
  redirects[k]=node('SetQuestVariable',{QuestVariable:'SearchCount',SetDataFunc:i+1,Next:redirects[k]});
 }
}
for(const [k,n] of Object.entries(nodes)){
 if(/^(DisplayPage|DisplaySpeechBubble|SetVisualState)#/.test(k))redirects[k]=n.Next||end;
}
for(const n of Object.values(nodes))for(const key of ['Next','SuccessNext','OnFailed']){
 let count=0;
 while(redirects[n[key]]){n[key]=redirects[n[key]];if(++count>20)throw Error('cycle')}
}
const head=nodes[sd.StartNode];
if(mode==='six'){
 const start=head.Next;
 head.Next=slots.concat(slots).reduceRight((no,k,i)=>gate(eq(step,i),node('SetQuestVariable',{QuestVariable:'SearchCount',SetDataFunc:i+1,Next:start}),no),end);
}
if(!process.argv.includes('--normal'))for(const [actor,stat] of [[0,'Wit'],[2,'Medical'],[2,'Wayfinding'],[2,'Composure'],[2,'Carpentry']])
 head.Next=node('SetStat',{Character:'$FamSlot'+actor,Stat:stat,Type:'Add',Value:mode==='fail'?-6:6,Next:head.Next});
if(mode==='ill'){
 const ailments=[region||'Cholera'];
 const patient='$FamSlot0';
 const change=(Status,IsStart,Next)=>node('SetStatus',{Character:patient,Status,IsStart,Next});
 head.Next=ailments.reduceRight((next,status,i)=>{
 let add=change(status,true,node('SetQuestVariable',{QuestVariable:'SearchCount',SetDataFunc:i+1,Next:head.Next}));

 return gate(eq(step,i),add,next);
 },end);
}
if(mode==='fail'){
 const steps=[[0,3],[1,1],[1,2],[1,3],[5,9]];
 head.Next=steps.reduceRight((next,[pair,stage],i)=>gate(eq(step,i),node('SetQuestVariable',{QuestVariable:slots[pair],SetDataFunc:stage*unit+50,Next:node('SetQuestVariable',{QuestVariable:'SearchCount',SetDataFunc:i+1,Next:head.Next})}),next),end);
}
if(mode==='death'){
 const who='$FamSlot'+(region||0);
 const fatal=node('SetStat',{Character:who,Stat:'Health',Type:'Add',Value:-100,Next:end});
 const ready=node('SetQuestVariable',{QuestVariable:'SearchCount',SetDataFunc:1,Next:end});
 let seed=node('SetQuestVariable',{QuestVariable:'Char3',SetDataFunc:7*unit+95,Next:ready});
 seed=node('SetQuestVariable',{QuestVariable:'Char1',SetDataFunc:5*unit+80,Next:seed});
 for(let a=0;a<4;a++)for(const stat of ['Health','Stamina','Morale'])seed=node('SetStat',{Character:'$FamSlot'+a,Stat:stat,Type:'Add',Value:6,Next:seed});
 head.Next=gate(eq(step,0),seed,gate(eq(step,1),node('SetQuestVariable',{QuestVariable:'SearchCount',SetDataFunc:2,Next:fatal}),end));
}
fs.writeFileSync(mode==='terrain'?file:file.replace('Trigger/E_StartDay','E_Service_Rest'),JSON.stringify(sd));
execFileSync('tools/repak.exe',['pack','--version','V11',stagingDir,root+'/TheOregonTrail/Content/Paks/StudioProbe_P.pak']);
console.log(stagingDir);
