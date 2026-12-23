// The stage of a scene: who comes in, walks, speaks, how the camera looks at it. Shared by the editor (public/
// stage-editor.js), the checks and the compiler (stage-nodes.mjs, stage-assets.mjs).
//
//   project.cast   people of the story who are not travelers: [{id, name, look}]; look is one of the game's own
//   scene.stage    what happens before the scene's text comes, one step after the other: [{do, …}]
//     enter  {who, at, from, face, time}  comes in: stands there at once, or walks in from 'left', 'right' or a place
//     walk   {who, to, pace}          to: a place, 'left' or 'right' (out of the picture), 'home' (a traveler's own place)
//     exit   {who, to}                gone at once, or after walking to a place
//     pose   {who, pose, face}        until the next pose or walk
//     say    {who, text, how, side, time}
//     camera {view, time}  fade {to: 'black' | 'clear', time}  shake {how, time}
//     effect {effect, who | at}  prop {prop, at}  sound {sound}  wait {time}
//   who: the id of somebody in the cast, p1 to p4 (a traveler by the place in the party) or 'party'
//   at, from, to: {x, y}, x ahead of the wagon (to the LEFT on screen), y away from the viewer. The game stands
//   people on the ground by itself.
//   wait: false lets the next step start together with this one. Times are seconds.
//
// Places, cameras, walking and times were measured in the game (docs/FINDINGS.md, Stage directions).

export const STAGE_LIMITS={steps:40,cast:60,onStage:12,text:220,name:40,time:20,x:[-2500,3500],y:[-700,900]};
export const STEPS={enter:'Come in',walk:'Walk',say:'Speak',pose:'Pose',exit:'Leave',camera:'Camera',wait:'Wait',fade:'Fade',effect:'Effect',prop:'Object',sound:'Sound',shake:'Shake'};
export const LEFT={x:3000,y:-50},RIGHT={x:-2000,y:-150};
export const HOME={p1:{x:275,y:-10},p2:{x:50,y:-10},p3:{x:-180,y:-10},p4:{x:-380,y:-10}};
export const PACES={slow:['Slowly',80],'':['Normal',150],fast:['Fast',300]};
export const WALK=150;
export const UNITS=3.28; // what a speed of 1 covers in a second, measured in the game at 80, 150 and 300
export const HOW={say:'Says',shout:'Shouts',think:'Thinks'};
export const BUBBLES={say:['Normal'],shout:['Angry'],think:['Thought']};
// Poses that every traveler and most people have. Others are offered by their own name.
export const POSES={Idle:'Stand',Talk:'Talk',Celebrate:'Celebrate',Idle_Disappointed:'Disappointed',Give:'Give',PickUp:'Pick up',Idle_Resting_A:'Rest 1',Idle_Resting_B:'Rest 2',Idle_Resting_C:'Rest 3',IdleHighMorale:'Happy',IdleLowMorale:'Sad',IdleLowHealth:'Unwell',Cough:'Cough',IdleCough:'Coughing',Vomit:'Be sick',Knockback:'Knocked back',Death:'Fall down',Repair:'Repair',PickAxe:'Swing a pickaxe',Hunt_Idle:'Hold a rifle',Hunt_AimIdle:'Aim a rifle',Hunt_Shoot:'Shoot',BraceRiver:'Brace',CaulkIdle:'Sit in the wagon box',Wagon_Paddle_01:'Paddle',Special1:'Special 1',Special2:'Special 2',Special3:'Special 3',Special4:'Special 4',Special5:'Special 5',Crowd_Idle:'In a crowd',Crowd_Cheer:'Cheer',PlayInstrument:'Play music',Attack:'Attack',Run:'Run on the spot',Swim:'Swim',Dead:'Dead'};
export const ONCE=['Give','PickUp','Knockback','Hunt_Shoot','Vomit','Cough','Attack'];
export const poseName=p=>POSES[p]||String(p||'').replace(/_/g,' ').replace(/([a-z])([A-Z0-9])/g,'$1 $2');
// The game's own cameras. at: from the party's place (z from the height the ground is counted from), as read in
// the lab; every camera looks 88 degrees around, so a little to the right.
export const VIEWS={
 road:{name:'As on the road',camera:'',at:[499.9,-3500,618.1],pitch:-2,fov:60},
 near:{name:'Closer',camera:'Event_Default',at:[277.8,-2892.9,576.2],pitch:-4,fov:55},
 ahead:{name:'Close, ahead of the oxen',camera:'Default_Zoom3',at:[520.1,-2921.1,587.9],pitch:-3.5,fov:55},
 group:{name:'Close, at the oxen',camera:'Camping_Tutorial',at:[163.4,-3107.2,591.5],pitch:-4,fov:50},
 wagon:{name:'At the wagon',camera:'BrokenDown_Default',at:[-228.6,-2871.2,586.5],pitch:-3.75,fov:55},
 wagonclose:{name:'Close at the wagon',camera:'BrokenDown_Zoom',at:[-267.4,-2869.8,586.5],pitch:-3.8,fov:50},
 low:{name:'Close, from low down',camera:'Gunslinger_Zoom',at:[91.7,-2439.2,482.1],pitch:-2,fov:60},
 front:{name:'Far ahead, from above',camera:'TheBand_Performance',at:[728.8,-2102.8,719.2],pitch:-3.5,fov:55},
 far:{name:'From far away',camera:'Location_Wide',at:[473.5,-4256,793.5],pitch:-2,fov:75},
 sky:{name:'Under a big sky',camera:'Camping_Wide',at:[500.1,-3493,818],pitch:5.49,fov:90},
};
export const EFFECTS={puff:['A puff of dust','HuntingCostumeChange'],fight:['A fight cloud','FightCloud'],boom:['An explosion','Nitro_Explode_Mining'],gold:['Gold flying about','Nitro_Explode_Gold_Nuggets',4],tornado:['A tornado','Tornado',20]};
// An object with numbers behind it is a little level of the game's. The game puts such a level down by its x only, and
// what one sees stands that far (x) from its middle and always at that depth (y): read from the levels, compared with
// 13 places in the game's frames. propAt: where one sees it. propSpot: where the level has to go for that.
export const PROPS={campfire:['Campfire','PropCampfire',[245,-577]],wagon:['Another wagon','WagonStationary'],wreck:['Broken wagon','Wagon_BrokenDown'],sign:['Road sign','RoadSign',[645,640]],gate:['Toll gate','TollGate',[1055,0]],horse:['Horse','Horse'],ox:['Ox','Oxen_01'],grave:['Gravestone','Gravestone'],bush:['Berry bush','Plant_BerryBush'],mushrooms:['Mushrooms','Plant_MushroomCluster'],deer:['Dead deer','Deer_Dead'],bottle:['Bottle','Gunslinger_Bottle_Green'],can:['Can','Gunslinger_Can_Corn'],log:['Fallen tree','PropFallenLog',[1125,-100]],well:['Well','WaypontWell',[860,220]],nugget:['Gold nugget','GoldNuggetSingle']};
export const SOUNDS={shot:['Gunshot','AudioActionFoley','Play_OT_FOL_Gun_Shot'],boom:['Explosion','AudioActionFoley','Play_OT_FOL_Dynamite_Explosion'],hit:['Punch','AudioActionFoley','Play_OT_FOL_Characters_Hit_Harris'],fall:['Body falls','AudioActionFoley','Play_OT_FOL_Characters_BodyFall'],crack:['Wagon breaks','AudioActionFoley','Play_OT_FOL_Wagon_Break'],dig:['Pickaxe','AudioActionFoley','Play_OT_FOL_Pickaxe_Digging'],good:['It worked','AudioActionUI','Play_OT_UI_IG_Event_Suceed'],bad:['It failed','AudioActionUI','Play_OT_UI_IG_Event_Failed'],gold:['Gold','AudioActionUI','Play_OT_UI_IG_Feedback_Gold_Gain'],repair:['Repairs','AudioActionUI','Play_OT_UI_IG_Event_Wagon_Issues_Repair'],camp:['Setting up camp','AudioActionUI','Play_OT_UI_IG_Event_Campsite_Set_Up'],clothes:['Changing clothes','AudioActionUI','Play_OT_UI_IG_Event_Hunt_GetDressed'],crash:['A crash','AudioActionUI','Play_OT_UI_IG_Event_Inventor_Falls']};

export const tenths=s=>Math.max(0,Math.round(s*10));
export const traveler=who=>/^p[1-4]$/.test(who||'')?+who[1]:0;
const isPlace=v=>!!v&&typeof v==='object'&&Number.isFinite(v.x)&&Number.isFinite(v.y);
export const spot=v=>v==='left'?LEFT:v==='right'?RIGHT:isPlace(v)?{x:Math.round(v.x),y:Math.round(v.y)}:null; // 'home': no place of its own
const num=n=>(n<0?'M':'')+Math.abs(n);
export const placeName=p=>'StudioAtX'+num(p.x)+'Y'+num(p.y)+'P';
export const propAt=d=>{const at=spot(d.at),own=d.do==='prop'&&PROPS[d.prop]?.[2];return own&&at?{x:at.x,y:own[1]}:at};
export const propSpot=d=>{const at=spot(d.at),own=PROPS[d.prop]?.[2];return own&&at?{x:at.x-own[0],y:0}:at};
export const stagePlaces=p=>(p?.scenes||[]).flatMap(s=>(s.stage||[]).flatMap(d=>d.do==='prop'?[propSpot(d)]:[d.at,d.from,d.to].map(spot))).filter(Boolean);
// How long a bubble stays: as asked, or long enough to read.
// A bubble holds three lines, whatever its style (seen in the game: more runs out of it at the top and the bottom).
// The wide style (Big) takes about 28 letters in a line, the usual one 24, a thought 20.
const LINES=3,wide=d=>(d.how||'say')==='say'||d.how==='shout'&&d.side==='right';
const linesOf=(text,width)=>{let n=1,at=0;for(const w of text.split(/\s+/)){if(at&&at+1+w.length>width){n++;at=0}at+=(at?1:0)+w.length}return n};
// What somebody says, cut into bubbles that come one after another, at the end of a sentence where that works.
export function bubbles(d){
 const width=d.how==='think'?20:wide(d)?28:24,out=[];let words=String(d.text||'').trim().split(/\s+/);
 while(words.length){
  let n=1;while(n<words.length&&linesOf(words.slice(0,n+1).join(' '),width)<=LINES)n++;
  if(n<words.length)for(const end of [/[.!?…]["”’']?$/,/[,;:–—]$/]){let k=n;while(k>0&&!end.test(words[k-1]))k--;if(k&&words.slice(0,k).join(' ').length>=words.slice(0,n).join(' ').length*0.4){n=k;break}}
  out.push(words.slice(0,n).join(' '));words=words.slice(n);
 }
 return out;
}
const readTime=text=>Math.min(12,Math.max(2,Math.round((1.2+text.length/16)*2)/2));
export const sayTime=d=>d.time||bubbles(d).reduce((n,x)=>n+readTime(x),0);
// [{text, time}]: how long each of them is there.
export const bubbleTimes=d=>{const list=bubbles(d),all=list.reduce((n,x)=>n+readTime(x),0);return list.map(text=>({text,time:d.time?d.time*readTime(text)/all:readTime(text)}))};
export const stepTime=d=>d.do==='say'?sayTime(d):d.time??({camera:1,fade:1,shake:0.5,wait:1}[d.do]??0);
export const bubbleStyle=d=>{const big=linesOf(String(d.text||''),24)>LINES,side=d.side==='right'?'Right':'Left',how=BUBBLES[d.how]?d.how:'say';
 if(how==='think')return side==='Left'?'ThoughtLeft':'ThoughtLowRight';
 return BUBBLES[how][0]+(big&&(how==='say'||side==='Right')?'Big':'')+side};

// ---- checks ----------------------------------------------------------------------------------------
const ID=/^[a-z0-9-]{1,64}$/i;
export function castProblems(p){
 const cast=p.cast||[],ids=new Set();
 if(!Array.isArray(cast)||cast.length>STAGE_LIMITS.cast)return ['Use at most '+STAGE_LIMITS.cast+' people in the cast.'];
 for(const c of cast){
  if(!ID.test(c?.id||'')||ids.has(c.id)||c.id==='party'||traveler(c.id))return ['Check the ids of the cast.'];
  ids.add(c.id);
  if(!c.name?.trim()||c.name.length>STAGE_LIMITS.name)return ['Name everybody in the cast (up to '+STAGE_LIMITS.name+' letters).'];
  if(!/^\w{1,60}$/.test(c.look||''))return ['Choose what '+c.name+' looks like.'];
 }
 return [];
}
const within=v=>v.x>=STAGE_LIMITS.x[0]&&v.x<=STAGE_LIMITS.x[1]&&v.y>=STAGE_LIMITS.y[0]&&v.y<=STAGE_LIMITS.y[1];
export function stepProblem(d,p,on){
 const cast=p.cast||[],own=cast.find(c=>c.id===d?.who),party=p.campaign?.party||[],t=traveler(d?.who);
 if(!Object.hasOwn(STEPS,d?.do||''))return 'Unknown stage step.';
 const what=STEPS[d.do],known=own||t&&t<=Math.max(1,party.length)||d.who==='party';
 const place=(v,also=[])=>also.includes(v)||isPlace(v)&&within(v);
 if(['enter','walk','exit','pose','say'].includes(d.do)&&!known)return what+': choose who.';
 if(d.time!=null&&!(d.time>=0&&d.time<=STAGE_LIMITS.time))return what+': use 0 to '+STAGE_LIMITS.time+' seconds.';
 if(own&&d.do!=='enter'&&!on.has(d.who))return own.name+' is not on the stage: let them come in first.';
 switch(d.do){
  case 'enter':
   if(!own)return 'Come in: travelers are always there. Choose somebody from the cast.';
   if(!place(d.at))return 'Come in: choose where '+own.name+' stands.';
   if(d.from&&!place(d.from,['left','right']))return 'Come in: choose where '+own.name+' comes from.';
   return '';
  case 'walk':return place(d.to,['left','right',...(own?[]:['home'])])?Object.hasOwn(PACES,d.pace||'')?'':'Walk: choose how fast.':'Walk: choose where to.';
  case 'exit':return !own?'Leave: travelers cannot leave the stage. Let them walk out of the picture.':!d.to||place(d.to,['left','right'])?'':'Leave: choose where to.';
  case 'pose':return /^\w{1,40}$/.test(d.pose||'')?'':'Pose: choose one.';
  case 'say':
   if(d.who==='party')return 'Speak: only one person at a time.';
   return !d.text?.trim()?'Speak: write what is said.':d.text.length>STAGE_LIMITS.text?'Speak: use at most '+STAGE_LIMITS.text+' letters in one bubble.':!Object.hasOwn(HOW,d.how||'say')?'Speak: choose how.':d.wait===false&&bubbles(d).length>1?'Speak: this takes '+bubbles(d).length+' bubbles. The next step can only start at the same time when it fits into one.':'';
  case 'camera':return Object.hasOwn(VIEWS,d.view||'')?'':'Camera: choose a view.';
  case 'fade':return ['black','clear'].includes(d.to)?'':'Fade: to black or back.';
  case 'effect':return !Object.hasOwn(EFFECTS,d.effect||'')?'Effect: choose one.':d.who?known?'':'Effect: choose who.':d.effect==='fight'?'Effect: a fight cloud needs somebody to be on.':place(d.at)?'':'Effect: choose where.';
  case 'prop':return !Object.hasOwn(PROPS,d.prop||'')?'Object: choose one.':place(d.at)?'':'Object: choose where.';
  case 'sound':return Object.hasOwn(SOUNDS,d.sound||'')?'':'Sound: choose one.';
 }
 return '';
}
// Everything wrong with a scene's stage, each with the number of its step where there is one.
export function stageIssues(p,s){
 const out=[],stage=s.stage,on=new Set(),seen=new Set();
 if(stage==null)return out;
 if(!Array.isArray(stage)||stage.length>STAGE_LIMITS.steps)return [{step:-1,text:'Use at most '+STAGE_LIMITS.steps+' stage steps in one scene.'}];
 let black=false;
 stage.forEach((d,i)=>{
  const text=stepProblem(d,p,on);
  if(text)out.push({step:i,text});
  if(d?.do==='enter'){on.add(d.who);seen.add(d.who)}
  if(d?.do==='exit')on.delete(d.who);
  if(d?.do==='fade')black=d.to==='black';
 });
 if(black)out.push({step:-1,text:'The stage is left black. Fade back before the text comes.'});
 if(seen.size>STAGE_LIMITS.onStage)out.push({step:-1,text:'Bring in at most '+STAGE_LIMITS.onStage+' people in one scene.'});
 return out;
}
export const stageProblems=(p,s)=>[...new Set(stageIssues(p,s).map(i=>'Stage'+(i.step<0?'':' step '+(i.step+1))+': '+i.text))];
// Somebody was taken out of the cast: their steps go with them.
export function castRemoved(p,id){
 p.cast=(p.cast||[]).filter(c=>c.id!==id);if(!p.cast.length)delete p.cast;
 for(const s of p.scenes||[])if(s.stage){s.stage=s.stage.filter(d=>d.who!==id);if(!s.stage.length)delete s.stage}
}
// A traveler was taken out of the party: those behind move up one place.
export function travelerRemoved(scenes,place){
 for(const s of scenes||[])if(s.stage){
  s.stage=s.stage.filter(d=>traveler(d.who)!==place);
  for(const d of s.stage)if(traveler(d.who)>place)d.who='p'+(traveler(d.who)-1);
  if(!s.stage.length)delete s.stage;
 }
}

// ---- words -----------------------------------------------------------------------------------------
export const whoName=(p,who)=>who==='party'?'Everyone':traveler(who)?p.campaign?.party?.[traveler(who)-1]?.name||'Traveler '+traveler(who):(p.cast||[]).find(c=>c.id===who)?.name||'?';
const whereTo=v=>v==='left'?'out to the left':v==='right'?'out to the right':v==='home'?'back to the wagon':'over';
export function stepText(d,p){
 const n=whoName(p,d.who);
 switch(d.do){
  case 'enter':return n+(d.from?' walks in from '+(d.from==='left'?'the left':d.from==='right'?'the right':'there'):' stands there');
  case 'walk':return n+' walks '+whereTo(d.to)+(d.pace==='slow'?' slowly':d.pace==='fast'?' fast':'');
  case 'exit':return n+(d.to?' leaves '+(d.to==='left'?'to the left':d.to==='right'?'to the right':'over there'):' is gone');
  case 'pose':return n+': '+poseName(d.pose).toLowerCase();
  case 'say':return n+(d.how==='shout'?' shouts: ':d.how==='think'?' thinks: ':': ')+'“'+(d.text||'')+'”';
  case 'camera':return 'Camera: '+(VIEWS[d.view]?.name||'?').toLowerCase();
  case 'fade':return d.to==='black'?'Fade to black':'Fade back in';
  case 'shake':return 'The picture shakes'+(d.how==='hard'?' hard':'');
  case 'effect':return (EFFECTS[d.effect]?.[0]||'?')+(d.who?' on '+n:'');
  case 'prop':return 'Put down: '+(PROPS[d.prop]?.[0]||'?').toLowerCase();
  case 'sound':return 'Sound: '+(SOUNDS[d.sound]?.[0]||'?').toLowerCase();
  case 'wait':return 'Wait '+stepTime(d)+' s';
 }
 return '?';
}

// ---- the picture -----------------------------------------------------------------------------------
// Where a point of the stage is in the picture (1 wide, 1/1.6 high, from the top left) and how big a unit is there.
export const GROUND=x=>x<275?211+(x-275)*0.058:Math.min(232,211+(x-275)*0.03); // the usual height; the land differs a little from place to place
const RAD=Math.PI/180,YAW=88*RAD,ASPECT=1.6;
export function lens(v){return {x:v.at[0],y:v.at[1],z:v.at[2],pitch:v.pitch,fov:v.fov}}
export function project(l,x,y,up=0){
 const p=l.pitch*RAD,dx=x-l.x,dy=y-l.y,dz=GROUND(x)+up-l.z,flat=dx*Math.cos(YAW)+dy*Math.sin(YAW);
 const ahead=flat*Math.cos(p)+dz*Math.sin(p),above=-flat*Math.sin(p)+dz*Math.cos(p),right=-dx*Math.sin(YAW)+dy*Math.cos(YAW);
 const k=0.5/Math.tan(l.fov/2*RAD)/Math.max(1,ahead);
 return {x:0.5+right*k,y:0.5/ASPECT-above*k,scale:k,depth:ahead};
}
// The other way around: the place on the ground under a point of the picture.
export function unproject(l,px,py){
 let y=-100,x=0;
 for(let i=0;i<40;i++){
  const a=project(l,x,y),b=project(l,x+10,y),c=project(l,x,y+10);
  const ax=(b.x-a.x)/10,ay=(b.y-a.y)/10,bx=(c.x-a.x)/10,by=(c.y-a.y)/10,det=ax*by-ay*bx,ex=px-a.x,ey=py-a.y;
  if(Math.abs(det)<1e-12)break;
  const sx=(ex*by-ey*bx)/det,sy=(ax*ey-ay*ex)/det;
  x+=Math.max(-600,Math.min(600,sx));y+=Math.max(-300,Math.min(300,sy));
  if(Math.abs(sx)+Math.abs(sy)<0.05)break;
 }
 const clip=(v,[a,b])=>Math.round(Math.max(a,Math.min(b,v))/10)*10;
 return {x:clip(x,STAGE_LIMITS.x),y:clip(y,STAGE_LIMITS.y)};
}

// ---- playing it ------------------------------------------------------------------------------------
const ease=t=>t<=0?0:t>=1?1:t<0.5?2*t*t:1-2*(1-t)*(1-t);
// The steps with the second each starts and ends. A step begins when the last one it waits for is over.
export function timeline(p,s){
 const marks=[];let t=0;
 for(const [i,d] of (s.stage||[]).entries()){
  const m={i,d,start:t,end:t};
  if(['enter','walk','exit'].includes(d.do)){
   const now=moment(p,marks,t),speed=(PACES[d.pace||'']||PACES[''])[1]*UNITS;
   const goal=d.do==='enter'?(d.from?spot(d.at):null):spot(d.to);
   m.from={};m.to={};
   for(const who of d.who==='party'?Object.keys(HOME):[d.who]){
    const a=d.do==='enter'?spot(d.from)||spot(d.at):now.people[who]&&{x:now.people[who].x,y:now.people[who].y};
    const b=d.do==='walk'&&d.to==='home'?HOME[who]:goal||a;
    if(!a||!b)continue;
    m.from[who]=a;m.to[who]=b;m.end=Math.max(m.end,t+Math.hypot(b.x-a.x,b.y-a.y)/speed);
   }
  }else m.end=t+stepTime(d);
  marks.push(m);
  if(d.wait!==false&&!['shake','effect','prop','sound'].includes(d.do))t=m.end;
 }
 // text: when the scene's text comes. over: when an effect that goes on behind it has been seen (3 seconds at most).
 const length=Math.max(t,...marks.map(m=>m.end));
 return {marks,length,text:t,over:Math.max(length,...marks.filter(m=>m.d.do==='effect').map(m=>m.start+Math.min(3,EFFECTS[m.d.effect]?.[2]||1.5)))};
}
// What is on the stage t seconds in. upto: only the steps before this one (the editor shows a step's outcome).
export function moment(p,marks,t){
 const party=(p.campaign?.party||[]).length||4,people={},props=[],effects=[];
 for(const [k,v] of Object.entries(HOME))if(traveler(k)<=party)people[k]={...v,pose:'Idle',face:'Left',since:0,shown:true};
 let cam=lens(VIEWS.road),view='road',black=0,shake=0;
 for(const m of marks){
  if(m.start>t)continue;
  const d=m.d,f=m.end>m.start?Math.min(1,(t-m.start)/(m.end-m.start)):1;
  if(m.from){
   for(const who of Object.keys(m.from)){
    if(!people[who]&&d.do!=='enter')continue;
    const a=m.from[who],b=m.to[who],len=Math.hypot(b.x-a.x,b.y-a.y),own=m.start+len/((PACES[d.pace||'']||PACES[''])[1]*UNITS),g=own>m.start?Math.min(1,(t-m.start)/(own-m.start)):1;
    const c=people[who]=people[who]||{pose:'Idle',face:'Right',since:m.start};
    c.shown=true;c.x=a.x+(b.x-a.x)*g;c.y=a.y+(b.y-a.y)*g;
    if(len>1){c.face=b.x>a.x?'Left':'Right';c.pose=g<1?'Walk':'Idle';c.since=g<1?m.start:own}
    else if(d.do==='enter'){c.pose='Idle';c.face=d.face||'Right';c.since=m.start}
    if(d.do==='enter'&&d.from&&g>=1&&d.face)c.face=d.face;
    if(d.do==='exit'&&g>=1)c.shown=false;
   }
  }else if(d.do==='pose'){
   for(const who of d.who==='party'?Object.keys(HOME):[d.who])if(people[who])Object.assign(people[who],{pose:d.pose,face:d.face||people[who].face,since:m.start,once:ONCE.includes(d.pose)});
  }else if(d.do==='say'){if(t<m.end&&people[d.who]){let at=m.start;for(const b of bubbleTimes(d)){if(t<at+b.time+1e-6){people[d.who].bubble={...d,text:b.text};break}at+=b.time}}}
  else if(d.do==='camera'){const to=lens(VIEWS[d.view]||VIEWS.road),e=ease(f),from=cam;cam=Object.fromEntries(Object.keys(to).map(k=>[k,from[k]+(to[k]-from[k])*e]));view=d.view}
  else if(d.do==='fade')black=d.to==='black'?Math.max(black,f):Math.min(black,1-f);
  else if(d.do==='shake'){if(t<m.end)shake=d.how==='hard'?2:1}
  else if(d.do==='effect'){if(t<m.start+(EFFECTS[d.effect]?.[2]||1.5))effects.push({...d,age:t-m.start})}
  else if(d.do==='prop')props.push({...d,at:propAt(d),step:d});
 }
 return {people,props,effects,cam,view,black,shake};
}
if(typeof window!=='undefined')window.stageRules={propAt,STAGE_LIMITS,STEPS,LEFT,RIGHT,HOME,PACES,HOW,POSES,ONCE,VIEWS,EFFECTS,PROPS,SOUNDS,poseName,traveler,spot,sayTime,stepTime,bubbles,bubbleStyle,castProblems,stageIssues,stageProblems,castRemoved,travelerRemoved,whoName,stepText,GROUND,lens,project,unproject,timeline,moment};
