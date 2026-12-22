// What a story choice can do, shared by the editor (window.sceneRules, public/story-board.js) and the
// compilers (scene-effects.mjs, journeys.mjs). No DOM. The rules of the minigames are in table-games.mjs.
//
import {newGame,gameProblem,gameText,finish} from './table-games.mjs';
// A choice is {label, to, morale} as before, plus optional parts:
//   effects: [effect]      what happens when the choice works out
//   result:  text          a page shown after it
//   needs:   [need]        who may take it; hide:true leaves it out instead of greying it
//   chance:  {kind:'luck', percent} | {kind:'skill', stat, who, difficulty} | {kind:'if', need}
//            | {kind:'game', game, stake, percent}, a minigame (table-games.mjs): for money with a stake above 0,
//              then it works out for those who leave with more than they put in; otherwise percent is the luck.
//              game 'hunt' has {animal, place, keep (the meat and pelts)} and works out with a catch
//            plus the other outcome: {to, effects, result} when luck, the check, the test or the game fails
// effect: {kind:'money', value} dollars, {kind:'item', item, value}; value<0 takes, and then the choice
//           needs that much, unless upTo:true (take what they have)
//         {kind:'stat', stat, who:'leader'|'party'|'random', value}
//         {kind:'time', value} hours, {kind:'wagon', value} parts damaged (<0) or repaired
//         {kind:'leave'} someone other than the leader goes, {kind:'return'} the last who left is back;
//           with person:2..4, a place in the campaign's fixed party (1 is the leader),
//           that one goes or comes back. Nothing happens when a person who should leave is
//           dead, already away or leading the party by now, or one who should return is not away.
//         {kind:'fact', fact, op:'set'|'add', value}
// need:   {kind:'money'|'item'|'stat'|'party'|'fact', ..., op:'atLeast'|'below'|'is', value}
//         {kind:'person', person:1..4, state:'alive'|'dead'|'here'} one of the campaign's fixed party; here is
//           alive and not away
// A traveler of that party can carry death: the id of the scene that comes next when they have died
// (afterDeath). It plays once, on the next morning, in place of the scene that was due.
// item is one of ITEMS or the id of one of the campaign's own items (item-rules.mjs); own, below, is that list.
// Facts are the project's own remembered numbers, p.facts=[{id,name}], 0 until something sets them.
export const STATS={Health:'Health',Morale:'Morale',Stamina:'Stamina',Hygiene:'Hygiene',Composure:'Composure',Attitude:'Attitude',Loyalty:'Loyalty',Wit:'Wit',Wayfinding:'Wayfinding',Shooting:'Shooting',Medical:'Medical',Carpentry:'Carpentry'};
export const SKILLS=['Wit','Composure','Attitude','Loyalty','Wayfinding','Shooting','Medical','Carpentry'];
export const WHO={leader:'the leader',party:'everyone',random:'a random traveler'};
export const TESTED={leader:'the leader',best:'whoever is best at it',random:'a random traveler'};
export const DIFFICULTY={Easy:'easy',Default:'normal',Hard:'hard'};
export const ITEMS={Flour:'Flour',Meat:'Meat',ItemFoodstuffs:'Foodstuffs',ItemHardtack:'Hardtack',ItemCorn:'Corn',ItemFish:'Fish',ItemCoffee:'Coffee',ItemWater:'Water',ItemAmmo:'Ammunition',ItemClothes:'Clothes',ItemBlanket:'Blanket',ItemMedLarge:'Medicine',ItemMedHerbal:'Herbal medicine',ItemToolbox:'Toolbox',ItemWheelGrease:'Wheel grease',WagonWheel:'Wagon wheel',ItemWagonAxle:'Wagon axle',WagonTongue:'Wagon tongue',ItemGunRifle:'Rifle',ItemGunRevolver:'Revolver',ItemKnife:'Knife',ItemRazor:'Razor',ItemRod:'Fishing rod',ItemBait:'Bait',ItemTrap:'Trap',ItemFishTrap:'Fish trap',ItemPeltLarge:'Pelt',ItemGoldNugget:'Gold nugget',ItemHarmonica:'Harmonica',Fiddle:'Fiddle',Banjo:'Banjo',Guitar:'Guitar',Accordion:'Accordion',ItemGuidebook:'Guidebook',ItemBookHymms:'Hymn book',ItemTrailMap:'Trail map',ItemSafe:'Safe',ItemGrandfatherClock:'Grandfather clock',ItemNitro:'Nitroglycerin'};
// Weather a scene can bring (scene.weather): [name, the game's sky, the game's weather]. The pairs are those
// the game's own events set together (E_Weather_Rain_01, _Storm_01, _Dust_01, E_Way_Camp_Cook, E_Capture_6,
// E_Loc_OregonCity_Pre). An empty name gives back the usual sky or ends the weather. The names say what was
// seen in the game (docs/FINDINGS.md, Scenery). A fourth entry, true: nothing shows on a scene's page. Those
// stay valid for stories that have them, but the menu no longer offers them.
export const WEATHER={
 clear:['Clears up','',''],cloudy:['Overcast','Rain_Stage1',''],drizzle:['Faint rainbow','Rain_Stage2','Rain_Stage2'],rain:['Heavy rain','Rain_Stage3','Rain_Stage3'],storm:['Thunderstorm','Rain_Stage4','Rain_Stage4'],
 dust:['Dust in the air','','Dust_Stage2',true],duststorm:['Dusty haze','','Dust_Stage3'],heat:['Shimmering heat','Summer','HeatHaze',true],snow:['Snow','Snow_Stage3','Snow_Stage3'],blizzard:['Blizzard','Snow_Stage4','Snow_Stage4'],
 mist:['Mist','Mist',''],rainbow:['Rainbow','Summer','Rainbow',true],stars:['Shooting stars','','Shooting_Stars',true],aurora:['Northern lights','','Aurora',true],dream:['Dream sky','DreamSky','DreamSky']};
export const LIMITS={money:9999,item:999,stat:6,time:12,wagon:10,fact:1000,effects:8,needs:4,facts:60,result:600};
export const EFFECT_KINDS={money:'Money',item:'Item',stat:'Health, mood or skill',fact:'Remember something',time:'Time passes',wagon:'Wagon damage or repair',leave:'Someone leaves',return:'Someone comes back'};
export const ANYONE={leave:'anyone but the leader',return:'whoever left last'}; // without a person
export const NEED_KINDS={money:'Money',item:'Item',stat:'Leader’s stat',party:'Party size',fact:'Something remembered',person:'A traveler'};
export const PERSON_STATE={alive:'is alive',dead:'has died',here:'is with the party'};

export const newEffect=(kind,facts=[])=>({money:{kind,value:-10},item:{kind,item:'ItemCoffee',value:1},stat:{kind,stat:'Health',who:'leader',value:-1},time:{kind,value:2},wagon:{kind,value:-2},leave:{kind},return:{kind},fact:{kind,fact:facts[0]?.id||'',op:'set',value:1}})[kind];
export const newNeed=(kind,facts=[])=>({person:{kind,person:2,state:'alive'},money:{kind,op:'atLeast',value:10},item:{kind,item:'ItemCoffee',op:'atLeast',value:1},stat:{kind,stat:'Wit',op:'atLeast',value:3},party:{kind,op:'atLeast',value:2},fact:{kind,fact:facts[0]?.id||'',op:'atLeast',value:1}})[kind];
export const newChance=(kind,facts=[])=>kind==='luck'?{kind,percent:50,to:'',effects:[],result:''}:kind==='game'?{kind,...newGame('slots'),to:'',effects:[],result:''}:kind==='skill'?{kind,stat:'Wit',who:'best',difficulty:'Default',to:'',effects:[],result:''}:{kind:'if',need:newNeed(facts.length?'fact':'money',facts),to:'',effects:[],result:''};

// The ways a choice can turn out: it works, and (with a chance) it does not.
export const outcomes=o=>[{to:o.to||'',effects:o.effects||[],result:o.result||'',morale:o.morale||0},...(o.chance?[{to:o.chance.to||'',effects:o.chance.effects||[],result:o.chance.result||'',morale:0}]:[])];
export const targets=o=>outcomes(o).map(x=>x.to);
// Point every link from one scene to another place ('' ends the journey). Returns whether any changed.
export function relink(o,from,to){let hit=false;if(o.to===from){o.to=to;hit=true}if(o.chance&&(o.chance.to||'')===from){o.chance.to=to;hit=true}return hit}

// What a choice takes for certain in its costliest outcome, so nobody can pay with money they lack.
export function costs(o){
 const most=new Map();
 if(o.chance?.kind==='game'&&o.chance.stake>0)most.set('Money',o.chance.stake); // the first round
 if(o.chance?.kind==='game'&&o.chance.game==='hunt')most.set('ItemAmmo',1);     // as in the game's own hunts
 for(const out of outcomes(o)){
  const sum=new Map();
  for(const e of out.effects)if((e.kind==='money'||e.kind==='item')&&e.value<0&&!e.upTo){const k=e.kind==='money'?'Money':e.item;sum.set(k,(sum.get(k)||0)-e.value)}
  for(const [k,v] of sum)most.set(k,Math.max(v,most.get(k)||0));
 }
 return [...most].map(([k,value])=>k==='Money'?{kind:'money',op:'atLeast',value}:{kind:'item',item:k,op:'atLeast',value});
}
export const gates=o=>[...(o.needs||[]),...costs(o)];

const whole=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
export const storyItems=p=>p?.mode==='campaign'&&Array.isArray(p.items)?p.items:[];
export const itemName=(id,own=[])=>Object.hasOwn(ITEMS,id)?ITEMS[id]:own.find(i=>i.id===id)?.name||'';
const factOk=(id,facts)=>facts.some(f=>f.id===id);
// The travelers a story can name: a campaign's fixed party. Otherwise the player makes the party.
export const partyOf=p=>p?.mode==='campaign'&&p.campaign?.party||[];
// The scenes that come next when somebody dies: [{person, to}] in the order of the party.
export const afterDeath=p=>partyOf(p).length>1?partyOf(p).flatMap((m,i)=>m.death?[{person:i+1,to:m.death}]:[]):[];
export const personName=(person,party=[])=>party[person-1]?.name||'traveler '+person;
function personProblem(e,party){
 if(e.person==null)return '';
 const what=e.kind==='leave'?'leaves':'comes back';
 if(!party.length)return 'Only a campaign with a fixed party can say who '+what+'. Give it one under Party, or let the choice pick “'+ANYONE[e.kind]+'”.';
 if(e.person===1)return 'The leader ('+personName(1,party)+') can never leave. Choose somebody else who '+what+'.';
 return whole(e.person,2,party.length)?'':'Choose who '+what+': that person is no longer in the party.';
}
// A traveler was taken out of the party: those after them move up a place, and choices that named them
// name nobody (0), which sceneProblems reports until the owner picks somebody else.
export function personRemoved(scenes,place){
 for(const s of scenes||[])for(const o of s.options)
  for(const e of [...outcomes(o).flatMap(x=>x.effects),...(o.needs||[]),...(o.chance?.need?[o.chance.need]:[])])
   if(e.person===place)e.person=0;else if(e.person>place)e.person--;
}
function effectProblem(e,facts,party,own){
 const L=LIMITS;
 switch(e?.kind){
  case 'money':return whole(e.value,-L.money,L.money)&&e.value?'':'Money changes are 1 to '+L.money+' whole dollars.';
  case 'item':return !itemName(e.item,own)?'Choose an item.':whole(e.value,-L.item,L.item)&&e.value?'':'Item changes are 1 to '+L.item+'.';
  case 'stat':return !Object.hasOwn(STATS,e.stat)||!Object.hasOwn(WHO,e.who)?'Choose a stat and who it is for.':whole(e.value,-L.stat,L.stat)&&e.value?'':'Stat changes are 1 to '+L.stat+'.';
  case 'time':return whole(e.value,1,L.time)?'':'Let 1 to '+L.time+' hours pass.';
  case 'wagon':return whole(e.value,-L.wagon,L.wagon)&&e.value?'':'Wagon changes are 1 to '+L.wagon+' parts.';
  case 'leave':case 'return':return personProblem(e,party);
  case 'fact':return !factOk(e.fact,facts)?'Choose what to remember.':(e.op==='set'||e.op==='add')&&whole(e.value,-L.fact,L.fact)?'':'Remembered numbers are -'+L.fact+' to '+L.fact+'.';
  default:return 'Unknown effect.';
 }
}
export function needProblem(n,facts=[],own=[],party=[]){
 const L=LIMITS;
 if(n?.kind==='person')return !party.length?'Only a campaign with a fixed party can ask about a traveler. Give it one under Party.':!whole(n.person,1,party.length)?'Choose which traveler: that person is no longer in the party.':Object.hasOwn(PERSON_STATE,n.state)?'':'Choose what to ask about '+personName(n.person,party)+'.';
 if(!['atLeast','below','is'].includes(n?.op))return 'Choose how to compare.';
 switch(n.kind){
  case 'money':return whole(n.value,0,L.money)?'':'Money needs are 0 to '+L.money+' dollars.';
  case 'item':return itemName(n.item,own)&&whole(n.value,0,L.item)?'':'Choose an item and a number.';
  case 'stat':return n.op==='is'?'Compare a stat with at least or less than: moods hold fractions in the game.':Object.hasOwn(STATS,n.stat)&&whole(n.value,0,L.stat)?'':'Stat needs are 0 to '+L.stat+'.';
  case 'party':return whole(n.value,1,4)?'':'Party needs are 1 to 4 people.';
  case 'fact':return !factOk(n.fact,facts)?'Choose something remembered.':whole(n.value,-L.fact,L.fact)?'':'Remembered numbers are -'+L.fact+' to '+L.fact+'.';
  default:return 'Unknown requirement.';
 }
}
// Everything wrong with one choice, except where its links lead (the callers check those).
export function choiceProblems(o,facts=[],party=[],own=[]){
 const out=[],L=LIMITS;
 if(!o.label?.trim())out.push('Give every choice a label.');
 if(!whole(o.morale??0,-2,2))out.push('Morale is -2 to 2.');
 for(const x of outcomes(o)){
  if(!Array.isArray(x.effects)||x.effects.length>L.effects)out.push('Use at most '+L.effects+' effects per outcome.');
  else for(const e of x.effects){const m=effectProblem(e,facts,party,own);if(m)out.push(m)}
  if(typeof x.result!=='string'||x.result.length>L.result)out.push('Keep the text after a choice under '+L.result+' letters.');
 }
 if(o.needs!=null&&(!Array.isArray(o.needs)||o.needs.length>L.needs))out.push('Use at most '+L.needs+' requirements.');
 else for(const n of o.needs||[]){const m=needProblem(n,facts,own,party);if(m)out.push(m)}
 const c=o.chance;
 if(c){
  if(c.kind==='luck'){if(!whole(c.percent,1,99))out.push('Luck is 1 to 99 percent.')}
  else if(c.kind==='skill'){if(!SKILLS.includes(c.stat)||!Object.hasOwn(TESTED,c.who)||!Object.hasOwn(DIFFICULTY,c.difficulty))out.push('Complete the skill check.')}
  else if(c.kind==='if'){const m=needProblem(c.need,facts,own,party);if(m)out.push(m)}
  else if(c.kind==='game'){
   const m=gameProblem(c);if(m)out.push(m);
   if(c.stake&&outcomes(o).some(x=>x.effects.some(e=>e.kind==='money'&&e.value<0&&!e.upTo)))out.push('The money can be gone after a minigame: let what it costs then take “or all they have”.');
  }
  else out.push('Unknown kind of chance.');
 }
 return [...new Set(out)];
}
// One choice for when a traveler is alive and one for when they are not: one of the two is always open.
const eitherWay=s=>{
 const only=s.options.map(gates).filter(g=>g.length===1&&g[0].kind==='person').map(g=>g[0]);
 return only.some(a=>a.state==='dead'&&only.some(b=>b.state==='alive'&&b.person===a.person));
};
// The same for a whole scene: with every choice locked the player would be stuck.
export function sceneProblems(s,facts=[],party=[],own=[]){
 const out=s.options.flatMap(o=>choiceProblems(o,facts,party,own));
 if(s.weather&&!Object.hasOwn(WEATHER,s.weather))out.push('Choose the weather from the list.');
 if(s.now&&s.stop)out.push('A scene that comes right away cannot wait for a town.');
 if(s.options.length&&s.options.every(o=>gates(o).length)&&!eitherWay(s))out.push('Every choice needs something. Leave one open to everyone, or let a cost take “what they have”.');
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
export function effectText(e,facts=[],party=[],own=[]){
 switch(e.kind){
  case 'money':return (e.value>0?'+':'−')+'$'+Math.abs(e.value)+(e.upTo&&e.value<0?' (or all they have)':'');
  case 'item':return sign(e.value)+' '+(itemName(e.item,own)||'?')+(e.upTo&&e.value<0?' (or all they have)':'');
  case 'stat':return sign(e.value)+' '+(STATS[e.stat]||'?')+(e.who==='leader'?'':', '+WHO[e.who]);
  case 'time':return e.value+' hour'+(e.value===1?'':'s')+' pass';
  case 'wagon':return (e.value<0?'damages ':'repairs ')+Math.abs(e.value)+' wagon part'+(Math.abs(e.value)===1?'':'s');
  case 'leave':return (e.person==null?'someone':e.person?personName(e.person,party):'?')+' leaves';
  case 'return':return (e.person==null?'someone':e.person?personName(e.person,party):'?')+' comes back';
  case 'fact':return factName(e.fact,facts)+(e.op==='add'?' '+sign(e.value):' = '+e.value);
 }
 return '?';
}
export function needText(n,facts=[],own=[],party=[]){
 if(n.kind==='person')return (n.person?personName(n.person,party):'?')+' '+(PERSON_STATE[n.state]||'?');
 const v=n.op==='atLeast'?'at least '+n.value:n.op==='below'?'less than '+n.value:'exactly '+n.value;
 switch(n.kind){
  case 'money':return v.replace(/(\d+)$/,'$$$1');
  case 'item':return v+' '+(itemName(n.item,own)||'?');
  case 'stat':return 'leader’s '+(STATS[n.stat]||'?')+' '+v;
  case 'party':return v+' in the party';
  case 'fact':return factName(n.fact,facts)+' '+v;
 }
 return '?';
}
export function chanceText(c,facts=[],own=[],party=[]){
 return c.kind==='game'?gameText(c):c.kind==='luck'?c.percent+'% luck':c.kind==='skill'?c.stat+' check, '+(DIFFICULTY[c.difficulty]||'?')+', '+(TESTED[c.who]||'?'):'if '+needText(c.need,facts,own,party);
}
// One short line for cards and previews: what a player should know about a choice.
export function choiceText(o,facts=[],party=[],own=[]){
 const parts=[];
 if(o.needs?.length)parts.push('needs '+o.needs.map(n=>needText(n,facts,own,party)).join(' and '));
 if(o.chance)parts.push(chanceText(o.chance,facts,own,party));
 if(o.effects?.length)parts.push(o.effects.map(e=>effectText(e,facts,party,own)).join(', '));
 if(o.chance?.effects?.length)parts.push('else '+o.chance.effects.map(e=>effectText(e,facts,party,own)).join(', '));
 return parts.join(' · ');
}
// ---- play -----------------------------------------------------------------------------------------
// What choices do to a party, worked out from the project alone: the Story map's play-through
// (story-play.js) and the tests, which compare it with the compiled event and with the game's own saves.
// world: {money, items, facts, wagon (parts damaged), hours, chars:[{stat:number}], left:[who is away], dead:[who has died],
//         moved:[who the last choice sent away or brought back, one per such effect, null for nobody]}
const present=w=>w.chars.map((_,i)=>i).filter(i=>!w.left.includes(i)&&!w.dead.includes(i));
// When the leader dies, the next one who is there leads.
const leads=w=>present(w)[0]??0;
export const world=({money=400,party=4,items={},stat=3,chars}={})=>({money,items:{...items},facts:{},wagon:0,hours:0,left:[],dead:[],moved:[],
 chars:chars?chars.map(c=>({...c})):Array.from({length:party},()=>new Proxy({},{get:(t,k)=>t[k]??stat}))});
export function meets(n,w){
 if(n.kind==='person'){const i=n.person-1,dead=w.dead.includes(i);return n.state==='dead'?dead:!dead&&(n.state==='alive'||!w.left.includes(i))}
 const v=n.kind==='money'?w.money:n.kind==='item'?w.items[n.item]||0:n.kind==='stat'?w.chars[leads(w)][n.stat]:n.kind==='party'?present(w).length:w.facts[n.fact]||0;
 return n.op==='atLeast'?v>=n.value:n.op==='below'?v<n.value:v===n.value;
}
export const allowed=(o,w)=>gates(o).every(n=>meets(n,w));
// Applies one outcome and returns the next scene. who, gone: the travelers picked at random (gone is one
// traveler, or a list when several leave at once). money and items: what a minigame left them with, more or less.
export function apply(o,failed,w,{who=0,gone=null,money=0,items={}}={}){
 const out=outcomes(o)[failed?1:0],clamp=v=>Math.max(0,Math.min(6,v)),going=[gone].flat();
 const stat=(i,k,v)=>{w.chars[i][k]=clamp(w.chars[i][k]+v)};
 w.moved=[];w.money=Math.max(0,w.money+money);
 for(const k in items)w.items[k]=(w.items[k]||0)+items[k];
 if(out.morale)stat(leads(w),'Morale',out.morale);
 for(const e of out.effects){
  if(e.kind==='money')w.money=Math.max(0,w.money+e.value);
  if(e.kind==='item')w.items[e.item]=Math.max(0,(w.items[e.item]||0)+e.value);
  if(e.kind==='fact')w.facts[e.fact]=(e.op==='add'?w.facts[e.fact]||0:0)+e.value;
  if(e.kind==='wagon')w.wagon=Math.max(0,w.wagon-e.value);
  if(e.kind==='time')w.hours+=e.value;
  if(e.kind==='stat')for(const i of e.who==='party'?present(w):[e.who==='random'?who:leads(w)])stat(i,e.stat,e.value);
  if(e.kind==='leave'){
   let i=null;
   if(e.person!=null){if(present(w).includes(e.person-1)&&e.person-1!==leads(w))i=e.person-1}
   else if(present(w).length>1){
    while(going.length>1&&w.left.includes(going[0]))going.shift(); // somebody this choice named went first
    i=going.length>1?going.shift():going[0];
   }
   if(i!=null)w.left.push(i);w.moved.push(i);
  }
  if(e.kind==='return'){ // without a name, the last one to leave comes back first
   const i=e.person==null?w.left.at(-1)??null:w.left.includes(e.person-1)?e.person-1:null;
   w.left=w.left.filter(x=>x!==i);w.moved.push(i);
  }
 }
 return out.to;
}
// What a campaign's party starts with, for world(). game: campaignCatalog(cache).play, from the game's own
// tables: each stat's first value, what class and traits add to it, and what a class brings along.
export function playStart(p,game){
 const c=p.campaign||{},party=c.party?.length?c.party:[{},{},{},{}],items={};let money=+c.money||0;
 for(const s of c.supplies||[])items[s.item]=(items[s.item]||0)+(+s.count||0);
 for(const m of party)for(const [k,n] of Object.entries(game?.items||{})){const [cls,item]=k.split('#');if(cls!==m.class)continue;if(item==='Money')money+=n;else items[item]=(items[item]||0)+n}
 const chars=party.map(m=>Object.fromEntries(Object.keys(STATS).map(k=>[k,Math.max(0,Math.min(6,[m.class,m.trait1,m.trait2].reduce((n,x)=>n+(game?.modifiers?.[x+'#'+k]||0),game?.stats?.[k]??3)))])));
 return {money,items,chars};
}
// Rolls the dice for a choice. odds: {chances:[chance at stat 0..6], shifts:{'Wit#Hard':2}} from the
// game's own tables (campaignCatalog); without them a check is even.
export function roll(o,w,odds,rand=Math.random){
 const c=o.chance,here=present(w),pick=list=>list[Math.floor(rand()*list.length)],away=here.slice(1);
 for(let i=away.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[away[i],away[j]]=[away[j],away[i]]}
 const step={failed:false,who:pick(here),gone:away.length>1?away:away[0]??null};
 if(c?.kind==='luck')step.failed=rand()*100>=c.percent;
 else if(c?.kind==='if')step.failed=!meets(c.need,w);
 else if(c?.kind==='game')Object.assign(step,finish(c,w.money,rand)); // nobody at the buttons: a few rounds
 else if(c){
  const tested=c.who==='leader'?here[0]:c.who==='random'?step.who:here.reduce((m,i)=>w.chars[i][c.stat]>w.chars[m][c.stat]?i:m);
  const level=Math.floor(w.chars[tested][c.stat]-(odds?.shifts?.[c.stat+'#'+c.difficulty]||0));
  step.failed=rand()>=(odds?.chances?.[Math.max(0,Math.min(6,level))]??.5);
 }
 return step;
}
// scene.now: the scene comes right after the choice that leads to it, on the same morning. Any other scene is the
// first of a new morning. Which morning a play is at, for the scenes it went through and the one on screen.
export const morningOf=(done,scene)=>Math.max(1,[...done.filter(d=>d.option).map(d=>d.scene),scene].filter((s,i)=>s&&(!i||!s.now)).length);
// Plays a story from its opening scene along steps [{choice, failed, who, gone, money, items}] or [{death: a place in the
// party, from 1}], stopping where a step is no longer possible (the story was edited). Returns {world, scene
// (null after the end), done:[{scene, option (none for a death), step}]}.
export function playStory(p,steps,start){
 const w=world(start),done=[];let scene=p.scenes[0]||null;
 for(const step of steps){
  if(step.death){
   if(!scene||present(w).length<2||!present(w).includes(step.death-1))break;
   w.dead.push(step.death-1);w.moved=[];done.push({scene,option:null,step});
   const to=afterDeath(p).find(x=>x.person===step.death)?.to;
   if(to)scene=p.scenes.find(s=>s.id===to)||scene;
   continue;
  }
  const option=scene?.options[step.choice];
  if(!option||!allowed(option,w)||step.failed&&!option.chance)break;
  const to=apply(option,step.failed,w,step);
  done.push({scene,option,step});scene=p.scenes.find(s=>s.id===to)||null;
 }
 return {world:w,scene,done};
}
if(typeof window!=='undefined')window.sceneRules={morningOf,WEATHER,STATS,SKILLS,WHO,TESTED,DIFFICULTY,ITEMS,LIMITS,EFFECT_KINDS,NEED_KINDS,PERSON_STATE,afterDeath,ANYONE,storyItems,itemName,partyOf,personName,personRemoved,newEffect,newNeed,newChance,outcomes,targets,relink,costs,gates,needProblem,choiceProblems,sceneProblems,factProblems,effectText,needText,chanceText,choiceText,allowed,playStart,roll,playStory};
