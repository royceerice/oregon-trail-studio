// What a story choice can do, shared by the editor (window.sceneRules, public/story-board.js) and the
// compilers (scene-effects.mjs, journeys.mjs). No imports, no DOM.
//
// A choice is {label, to, morale} as before, plus optional parts:
//   effects: [effect]      what happens when the choice works out
//   result:  text          a page shown after it
//   needs:   [need]        who may take it; hide:true leaves it out instead of greying it
//   chance:  {kind:'luck', percent} | {kind:'skill', stat, who, difficulty} | {kind:'if', need}
//            plus the other outcome: {to, effects, result} when luck, the check or the test fails
// effect: {kind:'money', value} dollars, {kind:'item', item, value}; value<0 takes, and then the choice
//           needs that much, unless upTo:true (take what they have)
//         {kind:'stat', stat, who:'leader'|'party'|'random', value}
//         {kind:'time', value} hours, {kind:'wagon', value} parts damaged (<0) or repaired
//         {kind:'leave'} someone other than the leader goes, {kind:'return'} someone who left is back
//         {kind:'fact', fact, op:'set'|'add', value}
// need:   {kind:'money'|'item'|'stat'|'party'|'fact', ..., op:'atLeast'|'below'|'is', value}
// Facts are the project's own remembered numbers, p.facts=[{id,name}], 0 until something sets them.
export const STATS={Health:'Health',Morale:'Morale',Stamina:'Stamina',Hygiene:'Hygiene',Composure:'Composure',Attitude:'Attitude',Loyalty:'Loyalty',Wit:'Wit',Wayfinding:'Wayfinding',Shooting:'Shooting',Medical:'Medical',Carpentry:'Carpentry'};
export const SKILLS=['Wit','Composure','Attitude','Loyalty','Wayfinding','Shooting','Medical','Carpentry'];
export const WHO={leader:'the leader',party:'everyone',random:'a random traveler'};
export const TESTED={leader:'the leader',best:'whoever is best at it',random:'a random traveler'};
export const DIFFICULTY={Easy:'easy',Default:'normal',Hard:'hard'};
export const ITEMS={Flour:'Flour',Meat:'Meat',ItemFoodstuffs:'Foodstuffs',ItemHardtack:'Hardtack',ItemCorn:'Corn',ItemFish:'Fish',ItemCoffee:'Coffee',ItemWater:'Water',ItemAmmo:'Ammunition',ItemClothes:'Clothes',ItemBlanket:'Blanket',ItemMedLarge:'Medicine',ItemMedHerbal:'Herbal medicine',ItemToolbox:'Toolbox',ItemWheelGrease:'Wheel grease',WagonWheel:'Wagon wheel',ItemWagonAxle:'Wagon axle',WagonTongue:'Wagon tongue',ItemGunRifle:'Rifle',ItemGunRevolver:'Revolver',ItemKnife:'Knife',ItemRazor:'Razor',ItemRod:'Fishing rod',ItemBait:'Bait',ItemTrap:'Trap',ItemFishTrap:'Fish trap',ItemPeltLarge:'Pelt',ItemGoldNugget:'Gold nugget',ItemHarmonica:'Harmonica',Fiddle:'Fiddle',Banjo:'Banjo',Guitar:'Guitar',Accordion:'Accordion',ItemGuidebook:'Guidebook',ItemBookHymms:'Hymn book',ItemTrailMap:'Trail map',ItemSafe:'Safe',ItemGrandfatherClock:'Grandfather clock',ItemNitro:'Nitroglycerin'};
export const LIMITS={money:9999,item:999,stat:6,time:12,wagon:10,fact:1000,effects:8,needs:4,facts:60,result:600};
export const EFFECT_KINDS={money:'Money',item:'Item',stat:'Health, mood or skill',fact:'Remember something',time:'Time passes',wagon:'Wagon damage or repair',leave:'Someone leaves',return:'Someone comes back'};
export const NEED_KINDS={money:'Money',item:'Item',stat:'Leader’s stat',party:'Party size',fact:'Something remembered'};

export const newEffect=(kind,facts=[])=>({money:{kind,value:-10},item:{kind,item:'ItemCoffee',value:1},stat:{kind,stat:'Health',who:'leader',value:-1},time:{kind,value:2},wagon:{kind,value:-2},leave:{kind},return:{kind},fact:{kind,fact:facts[0]?.id||'',op:'set',value:1}})[kind];
export const newNeed=(kind,facts=[])=>({money:{kind,op:'atLeast',value:10},item:{kind,item:'ItemCoffee',op:'atLeast',value:1},stat:{kind,stat:'Wit',op:'atLeast',value:3},party:{kind,op:'atLeast',value:2},fact:{kind,fact:facts[0]?.id||'',op:'atLeast',value:1}})[kind];
export const newChance=(kind,facts=[])=>kind==='luck'?{kind,percent:50,to:'',effects:[],result:''}:kind==='skill'?{kind,stat:'Wit',who:'best',difficulty:'Default',to:'',effects:[],result:''}:{kind:'if',need:newNeed(facts.length?'fact':'money',facts),to:'',effects:[],result:''};

// The ways a choice can turn out: it works, and (with a chance) it does not.
export const outcomes=o=>[{to:o.to||'',effects:o.effects||[],result:o.result||'',morale:o.morale||0},...(o.chance?[{to:o.chance.to||'',effects:o.chance.effects||[],result:o.chance.result||'',morale:0}]:[])];
export const targets=o=>outcomes(o).map(x=>x.to);
// Point every link from one scene to another place ('' ends the journey). Returns whether any changed.
export function relink(o,from,to){let hit=false;if(o.to===from){o.to=to;hit=true}if(o.chance&&(o.chance.to||'')===from){o.chance.to=to;hit=true}return hit}

// What a choice takes for certain in its costliest outcome, so nobody can pay with money they lack.
export function costs(o){
 const most=new Map();
 for(const out of outcomes(o)){
  const sum=new Map();
  for(const e of out.effects)if((e.kind==='money'||e.kind==='item')&&e.value<0&&!e.upTo){const k=e.kind==='money'?'Money':e.item;sum.set(k,(sum.get(k)||0)-e.value)}
  for(const [k,v] of sum)most.set(k,Math.max(v,most.get(k)||0));
 }
 return [...most].map(([k,value])=>k==='Money'?{kind:'money',op:'atLeast',value}:{kind:'item',item:k,op:'atLeast',value});
}
export const gates=o=>[...(o.needs||[]),...costs(o)];

const whole=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const factOk=(id,facts)=>facts.some(f=>f.id===id);
function effectProblem(e,facts){
 const L=LIMITS;
 switch(e?.kind){
  case 'money':return whole(e.value,-L.money,L.money)&&e.value?'':'Money changes are 1 to '+L.money+' whole dollars.';
  case 'item':return !Object.hasOwn(ITEMS,e.item)?'Choose an item.':whole(e.value,-L.item,L.item)&&e.value?'':'Item changes are 1 to '+L.item+'.';
  case 'stat':return !Object.hasOwn(STATS,e.stat)||!Object.hasOwn(WHO,e.who)?'Choose a stat and who it is for.':whole(e.value,-L.stat,L.stat)&&e.value?'':'Stat changes are 1 to '+L.stat+'.';
  case 'time':return whole(e.value,1,L.time)?'':'Let 1 to '+L.time+' hours pass.';
  case 'wagon':return whole(e.value,-L.wagon,L.wagon)&&e.value?'':'Wagon changes are 1 to '+L.wagon+' parts.';
  case 'leave':case 'return':return '';
  case 'fact':return !factOk(e.fact,facts)?'Choose what to remember.':(e.op==='set'||e.op==='add')&&whole(e.value,-L.fact,L.fact)?'':'Remembered numbers are -'+L.fact+' to '+L.fact+'.';
  default:return 'Unknown effect.';
 }
}
export function needProblem(n,facts=[]){
 const L=LIMITS;
 if(!['atLeast','below','is'].includes(n?.op))return 'Choose how to compare.';
 switch(n.kind){
  case 'money':return whole(n.value,0,L.money)?'':'Money needs are 0 to '+L.money+' dollars.';
  case 'item':return Object.hasOwn(ITEMS,n.item)&&whole(n.value,0,L.item)?'':'Choose an item and a number.';
  case 'stat':return n.op==='is'?'Compare a stat with at least or less than: moods hold fractions in the game.':Object.hasOwn(STATS,n.stat)&&whole(n.value,0,L.stat)?'':'Stat needs are 0 to '+L.stat+'.';
  case 'party':return whole(n.value,1,4)?'':'Party needs are 1 to 4 people.';
  case 'fact':return !factOk(n.fact,facts)?'Choose something remembered.':whole(n.value,-L.fact,L.fact)?'':'Remembered numbers are -'+L.fact+' to '+L.fact+'.';
  default:return 'Unknown requirement.';
 }
}
// Everything wrong with one choice, except where its links lead (the callers check those).
export function choiceProblems(o,facts=[]){
 const out=[],L=LIMITS;
 if(!o.label?.trim())out.push('Give every choice a label.');
 if(!whole(o.morale??0,-2,2))out.push('Morale is -2 to 2.');
 for(const x of outcomes(o)){
  if(!Array.isArray(x.effects)||x.effects.length>L.effects)out.push('Use at most '+L.effects+' effects per outcome.');
  else for(const e of x.effects){const m=effectProblem(e,facts);if(m)out.push(m)}
  if(typeof x.result!=='string'||x.result.length>L.result)out.push('Keep the text after a choice under '+L.result+' letters.');
 }
 if(o.needs!=null&&(!Array.isArray(o.needs)||o.needs.length>L.needs))out.push('Use at most '+L.needs+' requirements.');
 else for(const n of o.needs||[]){const m=needProblem(n,facts);if(m)out.push(m)}
 const c=o.chance;
 if(c){
  if(c.kind==='luck'){if(!whole(c.percent,1,99))out.push('Luck is 1 to 99 percent.')}
  else if(c.kind==='skill'){if(!SKILLS.includes(c.stat)||!Object.hasOwn(TESTED,c.who)||!Object.hasOwn(DIFFICULTY,c.difficulty))out.push('Complete the skill check.')}
  else if(c.kind==='if'){const m=needProblem(c.need,facts);if(m)out.push(m)}
  else out.push('Unknown kind of chance.');
 }
 return [...new Set(out)];
}
// The same for a whole scene: with every choice locked the player would be stuck.
export function sceneProblems(s,facts=[]){
 const out=s.options.flatMap(o=>choiceProblems(o,facts));
 if(s.options.length&&s.options.every(o=>gates(o).length))out.push('Every choice needs something. Leave one open to everyone, or let a cost take “what they have”.');
 return [...new Set(out)];
}
export function factProblems(facts){
 if(!Array.isArray(facts)||facts.length>LIMITS.facts)return ['Use at most '+LIMITS.facts+' remembered things.'];
 const ids=new Set();
 for(const f of facts){
  if(!/^[a-z0-9-]{1,64}$/i.test(f?.id||'')||ids.has(f.id))return ['Check the ids of remembered things.'];
  if(!f.name?.trim()||f.name.length>60)return ['Name everything the story remembers (up to 60 letters).'];
  ids.add(f.id);
 }
 return [];
}

// ---- words ----------------------------------------------------------------------------------------
const sign=v=>(v>0?'+':'−')+Math.abs(v);
const factName=(id,facts)=>facts.find(f=>f.id===id)?.name||'?';
export function effectText(e,facts=[]){
 switch(e.kind){
  case 'money':return (e.value>0?'+':'−')+'$'+Math.abs(e.value)+(e.upTo&&e.value<0?' (or all they have)':'');
  case 'item':return sign(e.value)+' '+(ITEMS[e.item]||'?')+(e.upTo&&e.value<0?' (or all they have)':'');
  case 'stat':return sign(e.value)+' '+(STATS[e.stat]||'?')+(e.who==='leader'?'':', '+WHO[e.who]);
  case 'time':return e.value+' hour'+(e.value===1?'':'s')+' pass';
  case 'wagon':return (e.value<0?'damages ':'repairs ')+Math.abs(e.value)+' wagon part'+(Math.abs(e.value)===1?'':'s');
  case 'leave':return 'someone leaves';
  case 'return':return 'someone comes back';
  case 'fact':return factName(e.fact,facts)+(e.op==='add'?' '+sign(e.value):' = '+e.value);
 }
 return '?';
}
export function needText(n,facts=[]){
 const v=n.op==='atLeast'?'at least '+n.value:n.op==='below'?'less than '+n.value:'exactly '+n.value;
 switch(n.kind){
  case 'money':return v.replace(/(\d+)$/,'$$$1');
  case 'item':return v+' '+(ITEMS[n.item]||'?');
  case 'stat':return 'leader’s '+(STATS[n.stat]||'?')+' '+v;
  case 'party':return v+' in the party';
  case 'fact':return factName(n.fact,facts)+' '+v;
 }
 return '?';
}
export function chanceText(c,facts=[]){
 return c.kind==='luck'?c.percent+'% luck':c.kind==='skill'?c.stat+' check, '+(DIFFICULTY[c.difficulty]||'?')+', '+(TESTED[c.who]||'?'):'if '+needText(c.need,facts);
}
// One short line for cards and previews: what a player should know about a choice.
export function choiceText(o,facts=[]){
 const parts=[];
 if(o.needs?.length)parts.push('needs '+o.needs.map(n=>needText(n,facts)).join(' and '));
 if(o.chance)parts.push(chanceText(o.chance,facts));
 if(o.effects?.length)parts.push(o.effects.map(e=>effectText(e,facts)).join(', '));
 if(o.chance?.effects?.length)parts.push('else '+o.chance.effects.map(e=>effectText(e,facts)).join(', '));
 return parts.join(' · ');
}
if(typeof window!=='undefined')window.sceneRules={STATS,SKILLS,WHO,TESTED,DIFFICULTY,ITEMS,LIMITS,EFFECT_KINDS,NEED_KINDS,newEffect,newNeed,newChance,outcomes,targets,relink,costs,gates,needProblem,choiceProblems,sceneProblems,factProblems,effectText,needText,chanceText,choiceText};
