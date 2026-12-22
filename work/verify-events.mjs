import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=process.argv[2]+'/TheOregonTrail/Content/';
const sd=JSON.parse(fs.readFileSync(root+'Events/Trigger/E_StartDay.json'));
assert.equal(sd.Tags.length,20);
// The morning event runs as a quest of its own (the story quest, or the family quest when staged),
// registered in the pack's database and started and re-armed by the event itself.
assert(['ZZStudioStory','ZZStudioFamily'].includes(sd.Quest),sd.Quest);
const db=JSON.parse(fs.readFileSync(root+'DB/GameDB.json','utf8'));
assert(db.Quests[sd.Quest]&&db.QuestStartEvents[sd.Quest+'#Trigger/E_StartDay']);
for(const v of ['SearchCount','PlayIntro'])assert(db.QuestVariables[sd.Quest+'#'+v],v);
assert.equal(sd.Nodes[sd.StartNode].NextEvent,'Trigger/E_StartDay');
assert(!JSON.stringify(sd.Nodes).includes('"GetQuestValue","S01_Winter"'));
const strings=new Map([...fs.readFileSync(root+'StringTables/Events/ST_Events.csv','utf8').matchAll(/^(Trail\w+),"(.*)",,,,,,/gm)].map(m=>[m[1],m[2]]));
let save={SearchCount:0,PlayIntro:0,Money:300,ItemCoffee:0};
function morning(route,position,choices=[],scenario='S_OregonTrail'){
 save=JSON.parse(JSON.stringify(save));
 const locals={},pages=[];
 function ev(v){
  if(typeof v==='string'&&v.startsWith('$'))return locals[v.slice(1)];
  if(!Array.isArray(v))return v;
  const [op,x,y]=v,a=ev(x),b=ev(y);
  switch(op){
   case 'GetQuestValue':assert.equal(a,sd.Quest);return save[b];
   case 'CountItem':return save[a];
   case 'IsScenarioType':return scenario===a;
   case 'IsRoute':return route===a;
   case 'GetLocationPreviousDistance':return position;
   case 'And':return a&&b;
   case 'Not':return !a;
   case 'Add':return a+b;
   case 'Sub':return a-b;
   case 'Greater':return a>b;
   case 'LessOrEqual':return a<=b;
   case 'Equal':return a===b;
   default:throw Error(op);
  }
 }
 let id=sd.Nodes['IfElse#4'].SuccessNext,steps=0;
 while(id&&(id==='IfElse#19999'||+id.split('#')[1]>=30000)){
  assert(++steps<500);
  const n=sd.Nodes[id];assert(n,id);
  const type=id.split('#')[0];id=n.Next;
  switch(type){
   case 'IfElse':if(ev(n.Condition))id=n.SuccessNext;break;
   case 'SetLocal':locals[n.VariableName]=ev(n.Value);break;
   case 'SetQuestVariable':save[n.QuestVariable]=ev(n.SetDataFunc);break;
   case 'SetInventory':for(const [key,num] of n.Items)save[key]+=ev(num);break;
   case 'MenuSelect':{
    pages.push(strings.get(n.Text));
    const options=n.MenuOptions.filter(o=>!o.Condition||ev(o.Condition));
    const labels=options.map(o=>strings.get(o.Text));
    const pattern=choices.shift();assert(pattern,labels.join(','));
    const index=labels.findIndex(x=>pattern.test(x));assert(index>=0,labels.join(','));
    id=options[index].NextNode;break;
   }
   default:throw Error(type);
  }
 }
 assert.equal(choices.length,0);return pages;
}
const begin=[/Start/,/Continue/,/Ash Ford/];
const initial={...save};
assert.deepEqual(morning('Route01',0,[],'S01_Winter'),[]);
assert.deepEqual(morning('Route01',0,[],'S_Tutorial'),[]);
morning('Route01',20,[...begin]);
assert.deepEqual(morning('Route01',26),[]);
assert.match(morning('Route01',27,[/Buy/,/Town 3/])[0],/Ring the bell/);
assert.equal(save.Money,0);assert.equal(save.ItemCoffee,1);
assert.deepEqual(morning('Route01',36),[]);
morning('Route01',37,[/Continue/,/Finish/]);
assert.deepEqual(morning('Route01',60),[]);
assert.equal(save.ItemCoffee,1);
save={...initial,Money:299};
morning('Route01',75,[...begin]);
assert.deepEqual(morning('Route02',3),[]);
assert.throws(()=>morning('Route02',4,[/Buy/]),/Continue/);
morning('Route02',4,[/Continue/,/Town 3/]);
assert.equal(save.Money,299);assert.equal(save.ItemCoffee,0);
save={...initial};morning('Route01',0,[/Start/,/Continue/,/Town 3/]);
assert.deepEqual(morning('Route01',9),[]);
morning('Route01',11,[/Continue/,/Finish/]);
save={...initial,SearchCount:42};assert.deepEqual(morning('Route01',0),[]);
console.log('Unpacked event graph passed: arrival, branches, transition, inventory, affordability, scenario guards, saved-state replay and completion');
