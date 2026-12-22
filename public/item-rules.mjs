// A story's own items, shared by the editor (window.itemRules, public/items-editor.js) and the compiler
// (own-items.mjs). No imports, no DOM. Only campaigns have own items.
//
// p.items=[{id, name, plural, text, kind:'thing'|'food', price (dollars for one), stack, safe, trade,
//   looks (a game item whose picture and shape it borrows) | art:{width,height,pixels} with shape,
//   shops:[{town, count (stacks)}],
//   use: null | {who:'party'|'one', title, text, stats:[{stat,value}], fact:null|{fact,op:'set'|'add',value}}}]
// Everywhere else (supplies, scene effects and requirements) an own item is named by its id, which starts
// with own- so it can never be mistaken for one of the game's.
//
// shape: [words, squares wide, squares tall]. These are the shapes for which the game has an outline.
export const SHAPES={Box1x1:['1 square',1,1],Box1x2:['2 wide',2,1],Box2x1:['2 tall',1,2],Box2x2:['2 wide, 2 tall',2,2],Box1x4:['4 wide',4,1],Box2x3:['3 wide, 2 tall',3,2],Box3x2:['2 wide, 3 tall',2,3],Box4x2:['2 wide, 4 tall',2,4]};
export const SQUARE=84; // pixels of one square in the game's bag pictures
export const KINDS={thing:'A thing',food:'Food · the party eats it'};
export const USERS={party:'everyone at once',one:'one traveler the player picks'};
export const ITEM_LIMITS={items:40,name:30,text:300,title:80,price:9999,stack:999,shop:99,stats:4,stat:6};
export const isOwn=id=>/^own-[a-z0-9-]{1,60}$/i.test(id||'');
export const ownItems=p=>p?.mode==='campaign'&&Array.isArray(p.items)?p.items:[];
export const artSize=shape=>({width:SHAPES[shape][1]*SQUARE,height:SHAPES[shape][2]*SQUARE});
export const newItem=(id,name)=>({id,name,plural:'',text:'',kind:'thing',price:5,stack:1,looks:'ItemCoffee',shops:[],use:null});
export const newUse=name=>({who:'one',title:'Use the '+name+'?',text:'',stats:[{stat:'Morale',value:1}],fact:null});

const whole=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const short=(v,max)=>v==null||typeof v==='string'&&v.length<=max;
// Everything wrong with a campaign's own items. known: {stats, looks: the game's item ids, or null}.
export function itemProblems(p,{stats,looks=null}={}){
 const items=ownItems(p),L=ITEM_LIMITS,out=[],ids=new Set(),names=new Set(),towns=new Map((p.trail||[]).map(t=>[t.id,t]));
 if(items.length>L.items)out.push('A story can have up to '+L.items+' own items.');
 for(const it of items){
  const name=it.name?.trim(),say=m=>out.push((name||'An item')+': '+m);
  if(!isOwn(it.id)||ids.has(it.id))say('its id is missing or used twice.');ids.add(it.id);
  if(!name||name.length>L.name)say('give it a name of 1 to '+L.name+' letters.');
  else if(names.has(name.toLowerCase()))say('another item has the same name.');else names.add(name.toLowerCase());
  if(!short(it.plural,L.name)||!short(it.text,L.text))say('keep the plural under '+L.name+' and the description under '+L.text+' letters.');
  if(!Object.hasOwn(KINDS,it.kind))say('choose what kind of item it is.');
  if(!(it.price>=0.01&&it.price<=L.price)||Math.abs(it.price*100-Math.round(it.price*100))>1e-6)say('the price is $0.01 to $'+L.price+', in whole cents.');
  if(!whole(it.stack,1,L.stack))say('1 to '+L.stack+' fit in one stack.');
  if(it.art){
   if(!Object.hasOwn(SHAPES,it.shape))say('choose how much room it takes in the bag.');
   else{const s=artSize(it.shape);if(it.art.width!==s.width||it.art.height!==s.height)say('its picture does not have the size of its place in the bag. Choose the picture again.')}
  }else if(!it.looks||looks&&!looks.includes(it.looks))say('choose a picture.');
  if(!Array.isArray(it.shops))say('its list of shops is damaged.');
  else{const at=new Set();for(const s of it.shops){
   const t=towns.get(s?.town);
   if(!t||at.has(s.town))say('a town that sells it is gone or listed twice.');
   else if(t.store?.type==='none')say(t.name+' has no shop to sell it.');
   if(!whole(s?.count,1,L.shop))say('a shop has 1 to '+L.shop+' stacks.');
   at.add(s?.town);
  }}
  const u=it.use;
  if(!u)continue;
  if(!Object.hasOwn(USERS,u.who))say('choose who uses it.');
  if(!short(u.title,L.title)||!short(u.text,L.text))say('keep the question under '+L.title+' and its explanation under '+L.text+' letters.');
  if(!Array.isArray(u.stats)||u.stats.length>L.stats)say('using it changes up to '+L.stats+' things.');
  else{
   const seen=new Set();
   for(const s of u.stats){
    if(stats&&!Object.hasOwn(stats,s?.stat)||seen.has(s?.stat))say('choose what using it changes, each thing once.');seen.add(s?.stat);
    if(!whole(s?.value,-L.stat,L.stat)||!s.value)say('using it changes a thing by 1 to '+L.stat+'.');
   }
   if(!u.stats.length&&!u.fact)say('say what happens when it is used, or let it have no use.');
  }
  if(u.fact){
   if(!(p.facts||[]).some(f=>f.id===u.fact.fact))say('choose what the story remembers when it is used.');
   else if(!(p.scenes||[]).length)say('only a campaign with scenes can remember that it was used.');
   if(!['set','add'].includes(u.fact.op)||!whole(u.fact.value,-1000,1000))say('a remembered number is -1000 to 1000.');
  }
 }
 return [...new Set(out)];
}
// Where a story uses an own item, so that the editor does not remove one a scene or the supplies need.
export function itemUses(p,id){
 const at=[];
 if((p.campaign?.supplies||[]).some(s=>s.item===id))at.push('the starting supplies');
 for(const s of p.scenes||[]){
  const has=JSON.stringify(s.options.map(o=>[o.needs,o.effects,o.chance])).includes('"item":"'+id+'"');
  if(has)at.push('the scene “'+(s.title||'no title')+'”');
 }
 return at;
}
// What a shop asks for one stack. The game sells whole stacks for whole dollars.
export const stackPrice=(it,store)=>Math.round(+(it.price*it.stack*(store?.percent??110)/100).toFixed(6));
// What using it does, in words. The caller gives the names of stats and facts.
export function useText(u,{stats={},facts=[]}={}){
 if(!u)return 'It has no use of its own.';
 const sign=v=>(v>0?'+':'−')+Math.abs(v),parts=u.stats.map(s=>sign(s.value)+' '+(stats[s.stat]||s.stat));
 if(u.fact)parts.push('remembers '+(facts.find(f=>f.id===u.fact.fact)?.name||'?')+(u.fact.op==='add'?' '+sign(u.fact.value):' = '+u.fact.value));
 return parts.join(', ')+' for '+(USERS[u.who]||'?');
}
if(typeof window!=='undefined')window.itemRules={SHAPES,SQUARE,KINDS,USERS,ITEM_LIMITS,isOwn,ownItems,artSize,newItem,newUse,itemProblems,itemUses,stackPrice,useText};
