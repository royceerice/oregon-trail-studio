import {journeySlot,storageQuest} from './save-state.mjs';
import {routeConditions,distances} from './trail.mjs';
import fs from 'fs';
import path from 'path';
import {createHash} from 'crypto';
import {UNIVERSAL_EVENT_TAGS} from './relationships.mjs';

export function selected(base){
  const file=path.join(base,'active-journey.json');
  return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
}
export function validate(p){
  const scenes=p.scenes;
  if(!scenes.length || scenes.length>300) throw Error('Add between 1 and 300 scenes.');
  const ids=new Set(scenes.map(s=>s.id));
  if(ids.size!==scenes.length) throw Error('Duplicate scene IDs.');
  for(const s of scenes){
    if(!/^[a-z0-9-]{1,64}$/i.test(s.id||'') || !s.setup?.trim() || !Array.isArray(s.options)) throw Error('Check scene text and ID in '+s.title);
    if(s.options.length>4) throw Error('Use at most four choices per scene.');
    for(const o of s.options){
      if(!o.label?.trim() || (o.to!==''&&!ids.has(o.to)) || !Number.isInteger(o.morale) || Math.abs(o.morale)>2) throw Error('Check choices in '+s.title);
    }
  }
  const seen=new Set(), done=new Set();
  function visit(s){
    if(seen.has(s.id)) return;
    seen.add(s.id);
    for(const o of s.options) if(o.to) visit(scenes.find(t=>t.id===o.to));
  }
  visit(scenes[0]);
  for(const s of scenes) if(!seen.has(s.id)) throw Error('No path from opening to '+s.title);
  for(let i=0;i<scenes.length;i++) for(const s of scenes)
    if(!s.options.length||s.options.some(o=>!o.to||done.has(o.to))) done.add(s.id);
  if(done.size!==seen.size) throw Error('Add an exit to the loop at '+scenes.find(s=>!done.has(s.id)).title);
}

// Apply to a disposable copy so rebuilding never accumulates nodes or CSV rows.
// The morning event only runs with a quest of its own: installStoryQuest (campaign-story.mjs) must
// follow, after isolateState and installFamilyQuest. Pages have the form seen drawn in game for
// campaign scenes: plain text keys, and a one-option "Continue" menu for a scene without choices.
// The event local StudioCampaignScene holds the scene's number (1 = first), for the lab probe only.
export function compileJourney(p,root,cache){
  validate(p);
  const content='TheOregonTrail/Content/';
  const event=content+'Events/Trigger/E_StartDay.json', table=content+'StringTables/Events/ST_Events.csv';
  function read(file){return fs.readFileSync(path.join(fs.existsSync(path.join(root,file))?root:cache,file),'utf8')}
  function write(file,data){
    const dest=path.join(root,file);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,data);
  }
  const sd=JSON.parse(read(event)), csv=read(table), rows=[];
  sd.Tags=UNIVERSAL_EVENT_TAGS;
  sd.Quest ||= storageQuest;
  sd.DefaultStringTablePrefix='';
  sd.Locals={...sd.Locals,StudioCampaignScene:0};
  const hash=x=>createHash('sha256').update(x).digest('hex').slice(0,12);
  const key='Journey'+hash(p.id);
  const variable=journeySlot;
  const stateFor=id=>parseInt(hash(key+'_'+id).slice(0,7),16)+100;
  const states=new Map(p.scenes.map((s,i)=>[s.id,i?stateFor(s.id):0]));
  if(new Set(states.values()).size!==states.size) throw Error('Conflicting scene keys.');
  function str(t){
    const k=key+'_'+rows.length;
    rows.push(k+',"'+t.replace(/"/g,'""')+'",,,,,,'+(180000+rows.length)+',BASE,');
    return k;
  }
  let n=20000;
  function node(type,data){
    const id=type+'#'+n++;
    if(sd.Nodes[id]) throw Error('Event node conflict '+id);
    sd.Nodes[id]={EditorPosition:[0,0],...data};
    return id;
  }
  const timed=['trail','miles'].includes(p.mode);
  const miles=timed?distances(p):null, trigger=timed?routeConditions(cache):null;
  const gate=sd.Nodes['IfElse#4'];
  const resume=gate.SuccessNext?{Next:gate.SuccessNext}:{};
  let next=resume;
  for(const s of [...p.scenes].reverse()){
    const advance=to=>node('SetQuestVariable',{QuestVariable:variable,SetDataFunc:to?states.get(to):stateFor('finished'),...resume});
    const leg=p.trail.find(l=>l.id===s.stop);
    const Text=str([leg?.name||s.location,s.title,s.setup].filter(Boolean).join('\n'));
    const page=s.options.length?node('MenuSelect',{Text,MenuOptions:s.options.map(o=>{
      let NextNode=advance(o.to);
      if(o.morale) NextNode=node('SetStat',{Character:'$Char1',Stat:'Morale',Value:o.morale,Type:'Add',Next:NextNode});
      return {EditorPosition:[0,0],Text:str(o.label),NextNode};
    })}):node('MenuSelect',{Text,MenuOptions:[{EditorPosition:[0,0],Text:str('Continue'),NextNode:advance('')}]});
    const mark=node('SetLocal',{VariableName:'StudioCampaignScene',Value:p.scenes.indexOf(s)+1,Next:page});
    const state=['Equal',['GetQuestValue',storageQuest,variable],states.get(s.id)];
    const Condition=timed?['And',state,trigger(miles.get(s.stop)||0)]:p.mode==='routes'?['And',state,['IsScenarioType','S_OregonTrail']]:state;
    next={Next:node('IfElse',{Condition,SuccessNext:mark,...next})};
  }
  gate.SuccessNext=next.Next;
  write(event,JSON.stringify(sd,null,2));
  write(table,csv+'\r\n'+rows.join('\r\n')+'\r\n');
}
