import fs from 'node:fs';
import path from 'node:path';

// E_StartDay can write only one registered quest. Reserve separate keys on
// non-winter runs. Never execute the custom branch in the owning scenario.
export const storageQuest='S01_Winter';
export const journeySlot='SearchCount';
const slots=new Map([
 ['RecruitMusician1','Char1'],['RecruitMusician2','Char2'],
 ['RecruitMusician3','Char3'],['RecruitMusician4','Char4'],
 ['RecruitMusician5','Char2Found'],['FiddleCost','Char3Found'],
 ['FiddleIOU','Char4Found'],['KnowFiddleValue','SearchAmt'],
 ['MetLewis','LostCharacters'],['AcceptQuest','TradedHerb']
]);
export function isolateState(root,cache,trail=false){
 const file=path.join(root,'TheOregonTrail/Content/Events/Trigger/E_StartDay.json');
 if(!fs.existsSync(file))return;
 const sd=JSON.parse(fs.readFileSync(file,'utf8'));
 if(sd.Quest!=='TheBand'&&sd.Quest!==storageQuest)throw Error('Unrecognized daily event quest. Cannot safely merge progress.');
 const db=JSON.parse(fs.readFileSync(path.join(cache,'TheOregonTrail/Content/DB/GameDB.json'),'utf8'));
 const keys=new Set([...slots.values(),journeySlot]);
 if(keys.size!==slots.size+1)throw Error('Duplicate progress slots');
 for(const name of keys)if(!db.QuestVariables[storageQuest+'#'+name])throw Error('Unsupported game version. Missing '+name);
 const slot=k=>{
   if(!slots.has(k))throw Error('Unmapped relationship variable '+k);
   return slots.get(k);
 };
 function rewrite(v){
   if(typeof v==='string'&&v.startsWith('@')&&slots.has(v.slice(1)))return '@'+slot(v.slice(1));
   if(!v||typeof v!=='object')return v;
   if(Array.isArray(v)&&v[0]==='GetQuestValue'&&v[1]==='TheBand')return [v[0],storageQuest,slot(v[2])];
   if(Object.hasOwn(v,'QuestVariable')&&v.QuestVariable!==journeySlot&&!v.QuestVariable.startsWith('StudioFact')&&!(trail&&v.QuestVariable==='PlayIntro'))v.QuestVariable=slot(v.QuestVariable);
   for(const k of Object.keys(v))v[k]=rewrite(v[k]);
   return v;
 }
 rewrite(sd.Nodes);
 sd.Quest=storageQuest;
 const gate=sd.Nodes['IfElse#4'];
 if(!gate?.SuccessNext||sd.Nodes['IfElse#19999'])throw Error('Unexpected daily event layout.');
 sd.Nodes['IfElse#19999']={EditorPosition:[0,0],Condition:['Not',['IsScenarioType',storageQuest]],SuccessNext:gate.SuccessNext};
 gate.SuccessNext='IfElse#19999';
 fs.writeFileSync(file,JSON.stringify(sd,null,2));
}
