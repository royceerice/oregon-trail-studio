// The stage editor of the Story map (story-board.js): what happens before a scene's text comes, on a picture of the
// place. People are dragged to where they stand or walk to, a timeline shows what happens when, and ▶ plays it.
// Rules, camera math and timing are stage-rules.mjs (window.stageRules); stage-nodes.mjs turns the same steps into
// the game's own stage directions. The people are the game's own pictures, read from the owner's copy
// (/api/stage-picture, /api/stage-sheet), the places are lab frames without the party (work/scenery-tour.mjs --empty).
//   stageEditor.open({p, id, uid, snapshot, changed, undo, player})   the window for the scene with this id
//   stageEditor.summary(host, {p, s, open, remove})                   the short list in the scene's panel
const stageEditor=(()=>{
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.se{width:min(1500px,97vw);max-width:none;height:95vh;max-height:none;padding:0;background:var(--panel);color:inherit;border:1px solid var(--accent);border-radius:12px;overflow:hidden}
.se{color-scheme:dark}.se textarea,.se input:not([type=checkbox],[type=range]),.se select{background:#14120f;color:inherit;border:1px solid var(--border);border-radius:6px;font:inherit;padding:5px 7px;box-sizing:border-box;width:100%}.se-bar select{width:auto}
.se::backdrop{background:rgba(0,0,0,.7)}
.se-in{display:grid;grid-template-columns:minmax(0,1fr) 380px;grid-template-rows:auto minmax(0,1fr);height:100%}
.se button{margin:0;padding:5px 10px;font-size:13px}.se button.on{background:var(--accent);color:#1b1206}
.se-top{grid-column:1/-1;display:flex;gap:8px;align-items:center;padding:10px 14px;border-bottom:1px solid var(--border)}.se-top h3{margin:0;flex:1;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.se-main{padding:12px 14px;overflow:auto;min-width:0}.se-side{border-left:1px solid var(--border);overflow:auto;padding:12px 14px;font-size:13px}
.se-pic{position:relative;width:100%;max-width:calc((95vh - 300px)*1.6);margin:0 auto}
.se-pic canvas{display:block;width:100%;aspect-ratio:16/10;border-radius:8px;background:#11162c;cursor:default;touch-action:none}
.se-pic canvas:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.se-say{position:absolute;display:flex;gap:4px;transform:translate(-50%,0);background:rgba(20,18,15,.92);border:1px solid var(--border);border-radius:8px;padding:4px}
.se-play{max-width:none}.se-play .se-skip{position:absolute;right:12px;bottom:12px}
.se-say[hidden]{display:none}
.se-bar{display:flex;gap:8px;align-items:center;margin:10px 0;flex-wrap:wrap}.se-bar label{margin:0;display:flex;gap:6px;align-items:center;font-size:12px;color:var(--muted)}.se-bar select{width:auto;margin:0;padding:4px 6px}
.se-bar output{font-variant-numeric:tabular-nums;font-size:12px;color:var(--muted);min-width:92px}
.se-line{position:relative;border:1px solid var(--border);border-radius:8px;overflow:hidden;background:rgba(0,0,0,.25);font-size:11px}
.se-row{display:grid;grid-template-columns:110px minmax(0,1fr);border-bottom:1px solid var(--border)}.se-row:last-child{border:0}
.se-row>b{padding:5px 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;border-right:1px solid var(--border)}
.se-track{position:relative;height:25px}
.se .se-block{position:absolute;top:3px;height:19px;min-width:9px;padding:0 5px;border:0;border-radius:4px;overflow:hidden;white-space:nowrap;font-size:11px;line-height:19px;text-align:left;color:#14110c;background:#8fb6c9;cursor:pointer}
.se .se-block[data-do=say]{background:#8fcf9b}.se .se-block[data-do=pose]{background:#d9b36c}.se .se-block[data-do=enter],.se .se-block[data-do=exit]{background:#c8a2d8}.se .se-block[data-do=camera],.se .se-block[data-do=fade],.se .se-block[data-do=wait]{background:#b8b3a8}
.se .se-block.on{outline:2px solid #fff;outline-offset:-1px}.se .se-block.bad{background:#e08d86}
.se-block i{position:absolute;right:0;top:0;bottom:0;width:7px;cursor:ew-resize;background:rgba(0,0,0,.25)}
.se-head{position:absolute;top:0;bottom:0;width:0;border-left:2px solid #fff;pointer-events:none}
.se-seek{display:grid;grid-template-columns:110px minmax(0,1fr);align-items:center}.se-seek input{width:100%;margin:0;padding:0}
.se-side h4{margin:0 0 6px;font-size:13px}.se-steps{list-style:none;margin:0 0 8px;padding:0}
.se-steps>li{border:1px solid var(--border);border-radius:7px;margin-bottom:4px}.se-steps>li.on{border-color:var(--accent);background:rgba(217,138,54,.08)}
.se-steps>li.bad>.se-pick::after{content:" ⚠";color:#ef9a94}.se-steps>li.with{margin-left:14px;border-left-width:3px}
.se .se-pick{display:block;width:100%;text-align:left;background:none;border:0;padding:6px 9px;font-weight:400;line-height:1.35;overflow-wrap:anywhere}.se-pick small{color:var(--muted);margin-right:6px}
.se-form{padding:2px 9px 9px;display:grid;grid-template-columns:1fr 1fr;gap:6px 8px}.se-form label{margin:0;font-size:12px;color:var(--muted)}.se-form label>*{display:block;margin:2px 0 0}.se-form .wide{grid-column:1/-1}
.se-form textarea{min-height:58px}.se-form p{margin:0;color:var(--muted);font-size:12px}.se-form p.bad{color:#ef9a94}
.se-form .check{display:flex;gap:7px;align-items:center}.se-form .check input{width:auto;margin:0;display:inline-block}
.se-tools{display:flex;gap:4px;flex-wrap:wrap}.se-add{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 14px}
.se-cast{display:grid;grid-template-columns:54px 1fr;gap:8px;align-items:center;border:1px solid var(--border);border-radius:7px;padding:6px;margin-bottom:5px}.se-cast canvas{width:54px;height:66px;background:rgba(255,255,255,.05);border-radius:5px}.se-cast input,.se-cast select{margin:0 0 4px;padding:4px 6px}.se-cast .se-tools{justify-content:flex-end}
.se-note{color:var(--muted);font-size:12px;line-height:1.5;margin:6px 0}
.se-list{margin:4px 0 6px;padding-left:20px;font-size:12px;line-height:1.5}
@media(max-width:1000px){.se-in{grid-template-columns:1fr;overflow:auto}.se-side{border:0}}
`}));
const el=(parent,tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent?.append(e);return e};
const button=(host,text,fn,cls)=>{const b=el(host,'button',text,cls);b.type='button';b.onclick=fn;return b};
const W=1280,H=800;

// ---- pictures: loaded when first drawn ---------------------------------------------------------------
const art=new Map(),backs=new Map();
let known=null,wake=()=>{};
function picture(what){
 const q=new URLSearchParams(what).toString();
 if(!art.has(q)){
  const a={ready:false};art.set(q,a);
  fetch('/api/stage-picture?'+q).then(async r=>{
   if(!r.ok)throw Error();
   const d=await r.json();
   a.sheets=await Promise.all(Array.from({length:d.sheets},(_,n)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='/api/stage-sheet?'+q+'&n='+n})));
   Object.assign(a,d,{sheets:a.sheets,ready:!!d.frames.length});wake();
  }).catch(()=>{a.missing=true;wake()});
 }
 return art.get(q);
}
function backdrop(b){
 const q='kind='+b.kind+'&id='+encodeURIComponent(b.id)+(b.empty?'&empty=1':'');
 if(!backs.has(q)){const i=new Image();i.onload=()=>wake();i.src='/api/scenery?'+q;backs.set(q,i)}
 const i=backs.get(q);return i.complete&&i.naturalWidth?i:null;
}
async function load(){
 if(known)return known;
 const get=async u=>{const r=await fetch(u),d=await r.json();if(!r.ok)throw Error(d.error);return d};
 const [a,c]=await Promise.all([get('/api/stage-looks'),get('/api/campaign-catalog')]);
 return known={looks:new Map(a.looks.map(l=>[l.id,l.poses])),catalog:c};
}
const ANIMAL=/^(Bear|Bison|Coyote|Deer|Dog|Horse|Ox_|Rabbit|Squirrel|MountainMan_M_2_Horse)/;
function lookName(id){
 const t=id.replace(/_NPC/,'').replace(/^MountainMan/,'Mountain_Man').replace(/^FerryMan/,'Ferryman').split('_'),n=t.filter(x=>/^\d+$/.test(x)).map(Number)[0];
 const g=t.find(x=>/^(F|Female)$/.test(x))?'woman':t.find(x=>/^(M|Male)$/.test(x))?'man':'';
 return t.filter(x=>!/^(F|M|Female|Male|\d+)$/.test(x)).join(' ').replace(/([a-z])([A-Z])/g,'$1 $2')+(g?', '+g:'')+(n>1?' '+n:'');
}
const travelerLook=(p,k)=>{const m=p.campaign?.party?.[k-1];return (m?.class||'Farmer')+'_'+(m?.gender||(k%2?'M':'F'))};
const lookOf=(p,who)=>{const k=stageRules.traveler(who);return k?travelerLook(p,k):(p.cast||[]).find(c=>c.id===who)?.look};

// ---- drawing -----------------------------------------------------------------------------------------
// A picture standing on the ground at x, y of the stage. The game's pictures look to the right, and it shows
// them twice as big as they are drawn, people a little lower than their point on the ground (measured in frames).
const SIZE=2;
function stand(ctx,a,lens,x,y,face,seconds,once,low=4){
 if(!a?.ready)return null;
 const R=stageRules,q=R.project(lens,x,y,-low),u=q.scale*W*SIZE,n=a.frames.length,k=Math.floor(Math.max(0,seconds)*a.fps),f=a.frames[once?Math.min(n-1,k):k%n],im=a.sheets[f.sheet];
 const px=q.x*W,py=q.y*W,flip=face==='Left',w=(f.right-f.left)*u,h=(f.top-f.bottom)*u,left=px+(a.x+f.left)*u,top=py-(a.z+f.top)*u;
 ctx.save();
 if(flip){ctx.translate(2*px,0);ctx.scale(-1,1)}
 ctx.imageSmoothingEnabled=u<1;
 ctx.drawImage(im,f.u0*im.width,f.v0*im.height,(f.u1-f.u0)*im.width,(f.v1-f.v0)*im.height,left,top,w,h);
 ctx.restore();
 return {x:flip?2*px-left-w:left,y:top,w,h,px,py:R.project(lens,x,y).y*W}; // px, py: their point on the ground
}
function wrap(ctx,text,width){
 const out=[];let line='';
 for(const word of text.split(/\s+/)){const t=line?line+' '+word:word;if(line&&ctx.measureText(t).width>width){out.push(line);line=word}else line=t}
 if(line)out.push(line);return out;
}
function bubble(ctx,d,x,y){
 ctx.font='700 22px "OT Exo","Exo 2",system-ui,sans-serif';
 // Sizes measured in the game: always three lines high; the wide style and thoughts break their lines elsewhere.
 const thought=d.how==='think',low=thought&&d.side==='right',lines=wrap(ctx,d.text||'…',thought?236:/Big/.test(stageRules.bubbleStyle(d))?344:270),w=Math.max(120,...lines.map(l=>ctx.measureText(l).width))+(thought?80:50),h=thought?136:110;
 const left=Math.max(12,Math.min(W-w-12,low?x+46:x-w/2)),top=low?y-50:Math.max(100,y-h-(thought?66:52));
 ctx.fillStyle=ctx.strokeStyle='#f3f6ee';
 if(low)for(const [a,b,r] of [[8,6,8],[-10,16,5]]){ctx.beginPath();ctx.arc(left+a,top+b,r,0,7);ctx.fill()}
 else if(thought)for(const [r,k] of [[9,14],[5,27]]){ctx.beginPath();ctx.arc(x,top+h+k,r,0,7);ctx.fill()}
 else{ctx.beginPath();ctx.moveTo(x-12,top+h-2);ctx.lineTo(x+12,top+h-2);ctx.lineTo(x+(d.side==='right'?-10:10),top+h+26);ctx.fill()}
 ctx.beginPath();ctx.roundRect(left,top,w,h,16);ctx.fill();
 ctx.fillStyle='#123a24';ctx.beginPath();ctx.roundRect(left+5,top+5,w-10,h-10,12);ctx.fill();
 if(d.how==='shout'){ctx.lineWidth=4;for(const [a,b,c,e] of [[left-6,top-6,-16,-16],[left+w+6,top-6,16,-16],[left-6,top+h+6,-16,16],[left+w+6,top+h+6,16,16]]){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+c,b+e);ctx.stroke()}}
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';lines.forEach((l,i)=>ctx.fillText(l,left+w/2,top+h/2+(i-(lines.length-1)/2)*28));
}
// Objects that are little levels in the game have no picture to take from its files: simple drawings of the same size.
// The ground is at 0,0 and up is minus.
const DRAWN={
 campfire(c){c.fillStyle='#7a3b2a';for(const [x,r] of [[-34,9],[-20,11],[-4,12],[12,11],[26,10],[37,8]]){c.beginPath();c.ellipse(x,-7,r,8,0,0,7);c.fill()}c.fillStyle='#ff9a3c';c.beginPath();c.moveTo(-14,-10);c.quadraticCurveTo(-10,-34,0,-46);c.quadraticCurveTo(4,-30,14,-10);c.fill();c.fillStyle='#ffe08a';c.beginPath();c.moveTo(-6,-10);c.quadraticCurveTo(-2,-24,1,-30);c.quadraticCurveTo(4,-20,7,-10);c.fill();c.strokeStyle='#a4502f';c.lineWidth=5;c.beginPath();c.moveTo(-36,-4);c.lineTo(-36,-76);c.moveTo(36,-4);c.lineTo(36,-76);c.moveTo(-45,-70);c.lineTo(45,-74);c.stroke()},
 sign(c){c.fillStyle='#4a2430';c.fillRect(-6,-118,12,118);c.fillStyle='#8a4a3e';c.fillRect(-45,-150,90,68);c.strokeStyle='#6a3532';c.lineWidth=2;for(const y of [-128,-105]){c.beginPath();c.moveTo(-45,y);c.lineTo(45,y);c.stroke()}},
 well(c){c.fillStyle='#3f2433';c.fillRect(-62,-60,124,60);c.fillRect(-58,-120,14,64);c.fillRect(44,-120,14,64);c.fillStyle='#9a4a3a';c.fillRect(-67,-68,134,10);c.fillStyle='#4d2b38';c.beginPath();c.moveTo(-60,-158);c.lineTo(60,-152);c.lineTo(67,-108);c.lineTo(-64,-112);c.fill()},
 log(c){c.fillStyle='#5a2836';c.beginPath();c.moveTo(-60,-14);c.lineTo(258,-62);c.lineTo(266,-24);c.lineTo(-60,16);c.fill();c.fillStyle='#2f5c4e';for(const [x,y,r] of [[-210,-12,46],[-150,-34,58],[-80,-70,66],[-20,-110,62],[-30,-40,64],[40,-60,50]]){c.beginPath();c.ellipse(x,y,r,r*.8,0,0,7);c.fill()}},
 gate(c){c.fillStyle='#4a2430';for(const x of [-250,-60]){c.fillRect(x-14,-150,28,150);c.fillStyle='#d8c4b4';c.fillRect(x-15,-132,30,12);c.fillStyle='#4a2430'}for(let i=0;i<14;i++){const x=-10+i*20,h=205-i*3;c.beginPath();c.moveTo(x-8,0);c.lineTo(x-8,-h+12);c.lineTo(x,-h);c.lineTo(x+8,-h+12);c.lineTo(x+8,0);c.fill()}c.fillRect(-16,-150,284,8);c.fillRect(-16,-60,284,8)},
};
// What an effect looks like, roughly as in the game. The ground is at 0,0, a person is about 115 high.
function effect(c,kind,age){
 const blob=(x,y,r,col,al)=>{if(al<=0||r<=0)return;c.globalAlpha=Math.min(1,al);c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
 if(kind==='tornado'){
  const up=Math.min(1,age/1.2),out=Math.min(1,20-age);
  for(let i=0;i<26*up;i++){const k=i/26,w=14+k*k*120,x=-150+Math.sin(age*3+i*.5)*(10+k*26)+k*90;c.globalAlpha=.42*out;c.fillStyle=i%2?'#cfc58e':'#b9ad78';c.beginPath();c.ellipse(x,-k*430,w,17,0,0,7);c.fill()}
  c.globalAlpha=up*out;c.fillStyle='#7a3036';c.strokeStyle='#b06a3c';c.lineWidth=7;
  for(let i=0;i<4;i++){const s=age*2.4+i*1.6,x=-100+Math.cos(s)*(90+i*22),y=-170-i*62+Math.sin(s)*22;c.save();c.translate(x,y);c.rotate(s);if(i%2){c.beginPath();c.arc(0,0,24,0,7);c.stroke()}else c.fillRect(-34,-15,68,30);c.restore()}
 }else if(kind==='puff'){for(let i=0;i<9;i++)blob((i-4)*13*(1+age),-9-(i%3)*5,17-i%3*3,'#dcc3a4',.85-age)}
 else if(kind==='fight'){for(let i=0;i<16;i++){const s=i*2.4+age*5,r=20+(i%4)*11;blob(Math.cos(s)*r,-56+Math.sin(s)*r,19-i%4*2,['#d9b49a','#c98d74','#e8cdb0'][i%3],1.5-age)}}
 else{
  const f=Math.min(1,age/.45);
  for(let i=0;i<30;i++){const s=i*2.4,r=(16+(i%6)*21)*(.45+f*.75);blob(Math.cos(s)*r,-78+Math.sin(s)*r*.9,30-i%5*3,kind==='gold'?['#c9a184','#b98d74','#d8b596'][i%3]:['#ff7a35','#d9583a','#ffb24a','#b98a72'][i%4],1.15-age*.9)}
  for(let i=0;i<7;i++)blob((i-3)*34*(.4+age),-110-age*(300-i*18)+age*age*150,7+i%3*3,'#4b4753',1.7-age);
  if(kind==='gold')for(let i=0;i<16;i++)blob((i-7.5)*19*Math.min(1,.3+age*1.6),-6-(i%4)*7-Math.max(0,60-age*90)*(i%3),5,'#ffc23d',1);
 }
 c.globalAlpha=1;
}
const TEAM=[['Ox_01',240,5],['Ox_02',220,10],['Ox_01',-180,5],['Ox_02',-200,10]];
// The whole picture at one moment. now: stageRules.moment(); clock: seconds for poses that go round; still: the
// time does not run. Returns where everybody is, front to back, for the pointer.
function paint(ctx,p,s,now,{back,clock=0,still=false,text=false,pick=null}={}){
 const R=stageRules,L=now.cam,road=R.lens(R.VIEWS.road),im=back&&backdrop(back);
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#6f86b4');g.addColorStop(.58,'#cdb9b0');g.addColorStop(.6,'#8d7a56');g.addColorStop(1,'#4d4a2c');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(now.shake)ctx.translate(Math.sin(clock*61)*3*now.shake,Math.cos(clock*47)*3*now.shake);
 if(im){
  // The place was photographed with the usual camera. Another one shows it moved and scaled, right at the wagon.
  const a=R.project(road,0,-100),b=R.project(road,1000,-100),c=R.project(L,0,-100),e=R.project(L,1000,-100),k=(e.x-c.x)/(b.x-a.x);
  if(k<.98)ctx.drawImage(im,0,0,W,H);
  ctx.drawImage(im,(c.x-a.x*k)*W,(c.y-a.y*k)*W,W*k,W*k*im.naturalHeight/im.naturalWidth);
 }
 const spots=[],items=[];
 if(!im||back?.empty){
  items.push({y:8,draw:()=>stand(ctx,picture({look:'Wagon_Default',pose:'Idle'}),L,-700,8,'Left',0)});
  for(const [look,x,y] of TEAM)items.push({y,draw:()=>stand(ctx,picture({look,pose:'Idle'}),L,x,y,'Left',clock)});
 }
 for(const d of now.props)items.push({y:d.at.y,draw:()=>{
  if(stand(ctx,picture({prop:d.prop}),L,d.at.x,d.at.y,'Left',clock))return;
  const q=R.project(L,d.at.x,d.at.y),u=q.scale*W*SIZE;
  if(DRAWN[d.prop]){ctx.save();ctx.translate(q.x*W,q.y*W);ctx.scale(u,u);DRAWN[d.prop](ctx);ctx.restore();return}
  // still loading, or no picture: a box with the name
  ctx.fillStyle='rgba(20,18,30,.55)';ctx.fillRect(q.x*W-60*u,q.y*W-80*u,120*u,80*u);
  ctx.fillStyle='#ffd58a';ctx.font='700 15px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(R.PROPS[d.prop]?.[0]||'?',q.x*W,q.y*W-40*u);
 }});
 for(const [who,c] of Object.entries(now.people))if(c.shown)items.push({y:c.y,draw:()=>{
  const look=lookOf(p,who),t=still&&!c.once?clock:Math.max(0,clock-c.since);
  let box=look&&stand(ctx,picture({look,pose:c.pose}),L,c.x,c.y,c.face,t,c.once&&!still,12);
  if(!box&&look)box=stand(ctx,picture({look,pose:'Idle'}),L,c.x,c.y,c.face,t,false,12);
  if(!box){const q=R.project(L,c.x,c.y),u=q.scale*W*SIZE;box={x:q.x*W-22*u,y:q.y*W-134*u,w:44*u,h:130*u,px:q.x*W,py:q.y*W};ctx.fillStyle='rgba(20,18,30,.55)';ctx.fillRect(box.x,box.y,box.w,box.h)}
  spots.unshift({who,...box});
 }});
 items.sort((a,b)=>b.y-a.y);for(const i of items)i.draw();
 for(const d of now.effects){
  const c=d.who&&d.who!=='party'?now.people[d.who]:null,at=c||d.at||R.HOME.p1,q=R.project(L,at.x,at.y);
  ctx.save();ctx.translate(q.x*W,q.y*W);ctx.scale(q.scale*W*SIZE,q.scale*W*SIZE);effect(ctx,d.effect,d.age);ctx.restore();
  ctx.globalAlpha=1;
 }
 if(pick){const b=spots.find(x=>x.who===pick);if(b){ctx.strokeStyle='#ffd58a';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(b.x-6,b.y-6,b.w+12,b.h+12);ctx.setLineDash([])}}
 for(const [who,c] of Object.entries(now.people))if(c.bubble&&c.shown){const q=R.project(L,c.x,c.y,290);bubble(ctx,c.bubble,q.x*W,q.y*W)}
 ctx.setTransform(1,0,0,1,0,0);
 // What the game's page covers.
 ctx.fillStyle='rgba(16,18,42,.62)';ctx.fillRect(0,0,W,97);ctx.fillRect(0,592,W,H-592);
 ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='26px "OT Pixel",monospace';ctx.fillText('A NEW DAY',W/2,38);
 if(text){
  const f=ctx.createLinearGradient(0,97,W*.8,400);f.addColorStop(0,'rgba(12,16,40,.88)');f.addColorStop(1,'rgba(12,16,40,0)');ctx.fillStyle=f;ctx.fillRect(0,97,W,495);
  ctx.fillStyle='#fff';ctx.textAlign='left';ctx.font='700 21px "OT Exo","Exo 2",system-ui,sans-serif';
  const place=p.trail?.find(t=>t.id===s.stop)?.name||s.location||'';
  [place,s.title,...(s.setup||'').split('\n').flatMap(x=>wrap(ctx,x,W-190))].filter(Boolean).slice(0,15).forEach((l,i)=>ctx.fillText(l,76,130+i*29));
  s.options.forEach((o,i)=>{const x=78+(i%2)*395,y=608+Math.floor(i/2)*86;ctx.fillStyle='#17803a';ctx.fillRect(x,y,366,68);ctx.fillStyle='#b9f5bf';ctx.fillText((o.label||'').slice(0,30),x+24,y+35)});
 }
 if(now.black){ctx.fillStyle='rgba(0,0,0,'+now.black+')';ctx.fillRect(0,0,W,H)}
 return spots;
}
// Which places can be behind the stage: the scene's town first, then the others of this story.
function backs_(p,s){
 const C=known.catalog,out=[],add=(kind,id,name)=>{
  if(!id||out.some(o=>o.kind===kind&&o.id===id))return;
  const empty=(C.backdrops||[]).includes(kind+'-'+id);
  if(empty||C.pictures.includes(kind+'-'+id))out.push({kind,id,empty,name});
 };
 const town=t=>add('town',t.scenery||C.scenery.town,t.name||'Town');
 const first=p.trail?.find(t=>t.id===s.stop);if(first)town(first);
 for(const t of p.trail||[])town(t);
 for(const r of p.routes||[])add('road',r.scenery||C.scenery.road,r.road||'Road');
 return out;
}

// ---- the window --------------------------------------------------------------------------------------
function open({p,id,uid,snapshot,changed,undo}){
 const R=stageRules,scene=()=>p.scenes.find(x=>x.id===id);
 if(!scene())return;
 const box=el(document.body,'dialog',null,'se');box.setAttribute('aria-label','Stage of the scene');
 const inn=el(box,'div',null,'se-in'),top=el(inn,'div',null,'se-top'),main=el(inn,'div',null,'se-main'),side=el(inn,'aside',null,'se-side');
 el(top,'h3','Stage · '+(scene().title||'Untitled scene'));
 button(top,'↶ Undo',()=>{undo();if(!scene())return box.close();sel=Math.min(sel,steps().length);redraw()});
 button(top,'Done',()=>box.close(),'on');
 let sel=steps().length?0:-1,playing=null,time=0,back=0,pick=null,drag=null,spots=[],raf=0,line=null,text=false,places=[];
 function steps(){return scene()?.stage||[]}
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const pic=el(main,'div',null,'se-pic'),canvas=el(pic,'canvas'),ctx=canvas.getContext('2d');
 canvas.width=W;canvas.height=H;canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','The stage. Drag people to where they should stand. With a step chosen, the arrow keys move its place.');
 const quick=el(pic,'div',null,'se-say');quick.hidden=true;
 const bar=el(main,'div',null,'se-bar'),lineBox=el(main,'div'),hint=el(main,'p',null,'se-note');

 // An edit: undo first, then the change, then everything is drawn again.
 function edit(fn,{quiet=false}={}){
  if(!quiet)snapshot();
  const s=scene();s.stage??=[];fn(s.stage,s);if(!s.stage.length)delete s.stage;
  changed();redraw();
 }
 function insert(d){edit(st=>{const at=sel<0||sel>=st.length?st.length:sel+1;st.splice(at,0,d);sel=at});stop();show()}
 const onStage=()=>{const now=R.moment(p,line.marks.slice(0,Math.max(0,Math.min(sel+1,steps().length))),1e9);return now};
 function defaultWho(){if(pick)return pick;const d=steps()[sel];if(d?.who)return d.who;const c=Object.keys(onStage().people).find(w=>!R.traveler(w));return c||'p1'}
 const free=()=>{const taken=Object.values(onStage().people).map(c=>c.x);let x=700;while(taken.some(t=>Math.abs(t-x)<120))x+=160;return {x:Math.min(x,1500),y:-100}};
 const make={
  enter:()=>{const here=onStage().people,c=(p.cast||[]).find(c=>!here[c.id]);if(!c)return addPerson(true);return {do:'enter',who:c.id,from:'left',at:free()}},
  walk:()=>{const who=defaultWho(),c=onStage().people[who];return {do:'walk',who,to:c?{x:Math.round((c.x+300)/10)*10,y:-100}:free()}},
  say:()=>({do:'say',who:defaultWho()==='party'?'p1':defaultWho(),text:''}),
  pose:()=>{const who=defaultWho(),poses=known.looks.get(lookOf(p,who))||['Idle'];return {do:'pose',who,pose:poses.includes('Talk')?'Talk':poses[0],face:onStage().people[who]?.face||'Left'}},
  exit:()=>{const here=onStage().people,who=!R.traveler(defaultWho())&&here[defaultWho()]?defaultWho():Object.keys(here).find(w=>!R.traveler(w));if(!who){ui('Nobody from the cast is on the stage at this step.');return null}return {do:'exit',who,to:'left'}},
  camera:()=>({do:'camera',view:'near',time:1}),wait:()=>({do:'wait',time:1}),fade:()=>({do:'fade',to:onStage().black?'clear':'black',time:1}),
  effect:()=>({do:'effect',effect:'puff',who:defaultWho()}),prop:()=>({do:'prop',prop:'campfire',at:free()}),sound:()=>({do:'sound',sound:'shot'}),shake:()=>({do:'shake',how:'',time:0.5}),
 };
 function ui(m){hint.textContent=m}
 function addPerson(enter){
  if((p.cast||[]).length>=R.STAGE_LIMITS.cast){ui('The cast is full.');return null}
  const c={id:uid(),name:'Stranger'+((p.cast||[]).length?' '+((p.cast||[]).length+1):''),look:'Farmer_F'};
  edit((st)=>{(p.cast??=[]).push(c);if(enter){const at=sel<0||sel>=st.length?st.length:sel+1;st.splice(at,0,{do:'enter',who:c.id,from:'left',at:free()});sel=at}});
  stop();show();return null;
 }

 // ---- time
 const settle=()=>{const m=line.marks[sel];text=sel>=line.marks.length;if(!m)return text?line.length:0;return m.d.do==='say'?(m.start+m.end)/2:m.d.do==='effect'?m.start+.4:m.d.do==='shake'?m.start+.05:m.end};
 function show(){time=settle();pick=steps()[sel]?.who||null}
 function stop(){playing=null;play.textContent='▶ Play'}
 function start(from){if(!steps().length)return;time=from;playing=performance.now()/1000-from;text=false;play.textContent='❚❚ Pause'}
 function frame(){
  if(!box.open)return;
  raf=requestAnimationFrame(frame);
  const s=scene();if(!s||!line)return;
  const clock=performance.now()/1000;
  if(playing!=null){time=clock-playing;if(time>=line.over+.3){time=line.length;stop();sel=steps().length;text=true;drawSide()}}
  const upto=playing==null&&sel>=0&&sel<line.marks.length?line.marks.slice(0,sel+1):line.marks,now=R.moment(p,upto,time);
  if(text&&playing==null)now.effects=[];
  if(drag?.to){if(drag.prop)now.props=now.props.map(d=>d.step===drag.prop?{...d,at:R.propAt({...d,at:drag.to})}:d);else if(now.people[drag.who])Object.assign(now.people[drag.who],drag.to)}
  ctx.canvas.width=W;
  const idle=playing==null;
  spots=paint(ctx,p,s,now,{back:places[back],clock:idle?(still?0:clock):time,still:idle,text:idle?text:time>line.length+.2,pick:idle?pick:null});
  // The way somebody walks in the chosen step, and the mark of a place without a person.
  const m=idle&&line.marks[sel];
  if(m){
   const mark=(q,c)=>{ctx.strokeStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(q.x*W,q.y*W,24,8,0,0,7);ctx.stroke()};
   if(m.from&&!drag)for(const w in m.from){const a=R.project(now.cam,m.from[w].x,m.from[w].y),b=R.project(now.cam,m.to[w].x,m.to[w].y);if(Math.abs(a.x-b.x)>.01){ctx.strokeStyle='rgba(255,213,138,.8)';ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(a.x*W,a.y*W);ctx.lineTo(b.x*W,b.y*W);ctx.stroke();ctx.setLineDash([])}}
   if(m.d.at){const o=R.propAt(drag?.to?{...m.d,at:drag.to}:m.d);mark(R.project(now.cam,o.x,o.y),'#ffd58a')}
  }
  if(head){head.style.left='calc(110px + (100% - 110px)*'+(line.length?Math.min(1,time/line.length):0)+')';seek.value=String(line.length?time/line.length:0);clockOut.textContent=Math.min(time,line.length).toFixed(1)+' of '+line.length.toFixed(1)+' s'}
  placeQuick();
 }
 function placeQuick(){
  const b=pick&&playing==null&&!drag&&!text&&spots.find(x=>x.who===pick);
  quick.hidden=!b||!quickOn;if(quick.hidden)return;
  quick.style.left=Math.max(12,Math.min(88,b.px/W*100))+'%';quick.style.top=Math.min(90,(b.y+b.h+12)/H*100)+'%';
 }
 let quickOn=false;
 function drawQuick(){
  quick.replaceChildren();
  for(const k of ['say','pose','walk','exit','effect'])if(k!=='exit'||!R.traveler(pick))button(quick,R.STEPS[k],()=>{quickOn=false;const d=make[k]();if(d)insert(d)});
 }

 // ---- the pointer
 const where=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height*H/W}};
 const cam=()=>R.moment(p,line.marks.slice(0,sel<0?0:sel+1),time).cam;
 canvas.onpointerdown=e=>{
  if(playing!=null)stop();
  const q=where(e),x=q.x*W,y=q.y*W,d=steps()[sel];
  const prop=(d?.do==='prop'||d?.do==='effect'&&d.at)&&(()=>{const o=R.propAt(d),a=R.project(cam(),o.x,o.y);return Math.abs(a.x*W-x)<60&&y<a.y*W+16&&y>a.y*W-110&&{a}})();
  const hit=spots.find(b=>x>b.x-6&&x<b.x+b.w+6&&y>b.y-6&&y<b.y+b.h+6);
  if(prop&&!(hit&&hit.who===d.who)){drag={prop:d,from:q,dx:prop.a.x-q.x,dy:prop.a.y-q.y};canvas.setPointerCapture(e.pointerId);return}
  pick=hit?.who||null;quickOn=!!hit;drawQuick();
  if(hit){drag={who:hit.who,from:q,dx:hit.px/W-q.x,dy:hit.py/W-q.y};canvas.setPointerCapture(e.pointerId)}
 };
 canvas.onpointermove=e=>{
  const q=where(e);
  if(!drag){const x=q.x*W,y=q.y*W;canvas.style.cursor=spots.some(b=>x>b.x-6&&x<b.x+b.w+6&&y>b.y-6&&y<b.y+b.h+6)?'grab':'default';return}
  if(!drag.to&&Math.hypot(q.x-drag.from.x,q.y-drag.from.y)*W<5)return;
  canvas.style.cursor='grabbing';drag.to=R.unproject(cam(),q.x+drag.dx,q.y+drag.dy);
 };
 canvas.onpointercancel=()=>{drag=null};
 canvas.onpointerup=()=>{
  const g=drag;drag=null;canvas.style.cursor='default';if(!g?.to)return;
  quickOn=false;put(g.who,g.to,g.prop);
 };
 // Somebody was dragged: the chosen step's place, or a new walk after it.
 function put(who,to,prop){
  const d=steps()[sel],own=d&&(prop?d===prop:d.who===who&&['enter','walk'].includes(d.do));
  if(own){edit(st=>{st[sel][d.do==='walk'?'to':'at']=to});show()}
  else insert({do:'walk',who,to});
 }
 canvas.onkeydown=e=>{
  const v={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key],d=steps()[sel];
  if(e.key===' '){e.preventDefault();play.click();return}
  if(!v||!d)return;
  const key=d.do==='walk'?'to':'at',a=R.spot(d[key]);if(!a||typeof d[key]!=='object')return;
  e.preventDefault();const n=e.shiftKey?50:10,c=(x,[lo,hi])=>Math.max(lo,Math.min(hi,x));
  edit(st=>{st[sel][key]={x:c(a.x+v[0]*n,R.STAGE_LIMITS.x),y:c(a.y+v[1]*n,R.STAGE_LIMITS.y)}});show();
 };

 // ---- under the picture
 const play=button(bar,'▶ Play',()=>{if(playing!=null)stop();else start(time>=line.length-.05?0:text?0:time)},'on');
 button(bar,'⏮ From the start',()=>start(0));
 const clockOut=el(bar,'output');
 const backLabel=el(bar,'label','Behind it: '),backPick=el(backLabel,'select');backPick.onchange=()=>{back=+backPick.value};
 let head=null,seek=null;
 function drawLine(){
  lineBox.replaceChildren();head=seek=null;
  if(!line.marks.length)return;
  const wrapBox=el(lineBox,'div',null,'se-line'),rows=new Map();
  const rowOf=d=>d.who&&d.do!=='effect'?d.who:['camera','fade','shake','wait'].includes(d.do)?'#camera':'#things';
  const bad=new Set(R.stageIssues(p,scene()).map(i=>i.step));
  for(const m of line.marks){
   const key=rowOf(m.d);
   if(!rows.has(key)){const r=el(wrapBox,'div',null,'se-row');el(r,'b',key==='#camera'?'Camera & time':key==='#things'?'Things & sounds':R.whoName(p,key));rows.set(key,el(r,'div',null,'se-track'))}
   const len=line.length||1,b=button(rows.get(key),m.d.do==='say'?m.d.text||'…':m.d.do==='pose'?R.poseName(m.d.pose):R.STEPS[m.d.do],()=>{stop();sel=m.i;show();drawSide();drawLine()},'se-block'+(m.i===sel?' on':'')+(bad.has(m.i)?' bad':''));
   b.dataset.do=m.d.do;b.title=(m.i+1)+'. '+R.stepText(m.d,p);b.style.left=m.start/len*100+'%';b.style.width='max(9px,'+(m.end-m.start)/len*100+'%)';
   if(['say','camera','fade','wait','shake'].includes(m.d.do)){
    const grip=el(b,'i');grip.title='Drag for a longer or shorter time';
    grip.onpointerdown=e=>{
     e.preventDefault();e.stopPropagation();grip.setPointerCapture(e.pointerId);
     const w=b.parentElement.clientWidth/len,x0=e.clientX,t0=R.stepTime(m.d);let t=t0;
     grip.onpointermove=v=>{t=Math.max(.5,Math.min(R.STAGE_LIMITS.time,Math.round((t0+(v.clientX-x0)/w)*2)/2));b.style.width=t*w+'px'};
     grip.onpointerup=()=>{if(t!==t0)edit(st=>{st[m.i].time=t;sel=m.i});show()};
    };
    grip.onclick=e=>e.stopPropagation();
   }
  }
  head=el(wrapBox,'div',null,'se-head');
  const sk=el(lineBox,'div',null,'se-seek');el(sk,'span');seek=el(sk,'input');seek.type='range';seek.min=0;seek.max=1;seek.step='any';seek.setAttribute('aria-label','Moment');
  seek.oninput=()=>{const v=+seek.value;stop();text=false;time=v*line.length;const m=line.marks.filter(m=>m.start<=time+1e-6).at(-1);if(m&&m.i!==sel){sel=m.i;drawSide()}};
 }

 // ---- the steps
 function field(host,label,value,options,on,cls){
  const l=el(host,'label',label,cls);let e;
  if(Array.isArray(options)){
   e=el(l,'select');
   const put=(h,list)=>{for(const [v,t] of list)h.append(new Option(t,v))};
   if(options[0]?.group)for(const g of options){const o=el(e,'optgroup');o.label=g.group;put(o,g.list)}else put(e,options);
   e.value=value??'';e.onchange=()=>on(e.value);
  }else if(options==='long'){e=el(l,'textarea');e.value=value??'';e.maxLength=R.STAGE_LIMITS.text;let first=true;e.oninput=()=>{if(first){snapshot();first=false}on(e.value)}}
  else{e=el(l,'input');e.type='number';e.min=0;e.max=R.STAGE_LIMITS.time;e.step=.5;e.value=value??'';if(options)e.placeholder=options;e.onchange=()=>on(e.value===''?null:Math.max(0,Math.min(R.STAGE_LIMITS.time,+e.value||0)))}
  return e;
 }
 function form(li,d,i){
  const f=el(li,'div',null,'se-form'),set=(k,v)=>{edit(st=>{if(v==null||v==='')delete st[i][k];else st[i][k]=v});show();drawSide()};
  const cast=(p.cast||[]).map(c=>[c.id,c.name]),trav=Object.keys(R.HOME).slice(0,Math.max(1,p.campaign?.party?.length||4)).map(k=>[k,R.whoName(p,k)]);
  const who=list=>field(f,'Who',d.who,list,v=>set('who',v));
  const face=label=>field(f,label,d.face||'',[['',d.do==='enter'?'By itself':'As now'],['Left','Left'],['Right','Right']],v=>set('face',v));
  const pace=()=>field(f,'How fast',d.pace||'',Object.entries(R.PACES).map(([k,v])=>[k,v[0]]),v=>set('pace',v));
  const secs=(label,ph)=>field(f,label,d.time,ph,v=>set('time',v));
  switch(d.do){
   case 'enter':
    who([...cast,['#new','＋ Somebody new']]).addEventListener('change',e=>{if(e.target.value==='#new'){}});
    f.querySelector('select').onchange=e=>{if(e.target.value!=='#new')return set('who',e.target.value);const c={id:uid(),name:'Stranger '+((p.cast||[]).length+1),look:'Farmer_M'};edit(st=>{(p.cast??=[]).push(c);st[i].who=c.id});show()};
    field(f,'How',typeof d.from==='object'?'left':d.from||'',[['','Stands there at once'],['left','Walks in from the left'],['right','Walks in from the right']],v=>set('from',v));
    face('Looks to the');if(d.from)pace();el(f,'p','Drag them in the picture to where they should stand.','wide');break;
   case 'walk':{
    who([...cast,...trav,['party','Everyone']]);
    field(f,'Where to',typeof d.to==='object'?'#spot':d.to,[['#spot','Where I drag them'],['left','Out to the left'],['right','Out to the right'],...(R.traveler(d.who)||d.who==='party'?[['home','Back to the wagon']]:[])],v=>set('to',v==='#spot'?free():v));
    pace();break}
   case 'exit':who(cast);field(f,'How',typeof d.to==='object'?'left':d.to||'',[['','Is gone at once'],['left','Walks out to the left'],['right','Walks out to the right']],v=>set('to',v));if(d.to)pace();break;
   case 'pose':{
    who([...cast,...trav,['party','Everyone']]);
    const look=d.who==='party'?travelerLook(p,1):lookOf(p,d.who),list=(known.looks.get(look)||Object.keys(R.POSES)).filter(x=>!/^(Walk|Run)/.test(x)||x==='Run');
    field(f,'Pose',d.pose,list.map(x=>[x,R.poseName(x)]).sort((a,b)=>a[1].localeCompare(b[1])),v=>set('pose',v));face('Looks to the');break}
   case 'say':{
    who([...cast,...trav]);field(f,'How',d.how||'say',Object.entries(R.HOW),v=>set('how',v==='say'?'':v));
    const t=field(f,'What',d.text,'long',v=>{scene().stage[i].text=v;changed();line=R.timeline(p,scene());time=settle();name.textContent='';el(name,'small',i+1+'.');name.append(R.stepText(d,p));warn();drawLine()},'wide');
    const many=el(f,'p','','wide'),count=()=>{const n=R.bubbles(scene().stage[i]).length;many.hidden=n<2;many.textContent='Shown as '+n+' bubbles, one after another: a bubble in the game holds three lines.'};count();t.addEventListener('input',count);
    if(!d.text)setTimeout(()=>t.focus(),0);
    field(f,'Bubble points to the',d.side||'left',[['left','Left'],['right','Right']],v=>set('side',v==='left'?'':v));secs('Seconds','by itself: '+R.sayTime({...d,time:0}));break}
   case 'camera':field(f,'View',d.view,Object.entries(R.VIEWS).map(([k,v])=>[k,v.name]),v=>set('view',v));secs('Seconds to get there','1');break;
   case 'fade':field(f,'To',d.to,[['black','Black'],['clear','Back to the picture']],v=>set('to',v));secs('Seconds','1');break;
   case 'shake':field(f,'How',d.how||'',[['','A little'],['hard','Hard']],v=>set('how',v));secs('Seconds','0.5');break;
   case 'wait':secs('Seconds','1');break;
   case 'effect':field(f,'What',d.effect,Object.entries(R.EFFECTS).map(([k,v])=>[k,v[0]]),v=>set('effect',v));field(f,'On',d.who||'#spot',[...cast,...trav,['#spot','A place I drag it to']],v=>{edit(st=>{if(v==='#spot'){delete st[i].who;st[i].at=free()}else{delete st[i].at;st[i].who=v}});show()});break;
   case 'prop':field(f,'What',d.prop,Object.entries(R.PROPS).map(([k,v])=>[k,v[0]]),v=>set('prop',v));el(f,'p',(R.PROPS[d.prop]?.[2]?'Drag it to the left or right: the game always puts this one at the same distance. ':'Drag it in the picture. ')+'It stays until the wagon has moved on.','wide');break;
   case 'sound':field(f,'Sound',d.sound,Object.entries(R.SOUNDS).map(([k,v])=>[k,v[0]]),v=>set('sound',v));el(f,'p','Sounds are only heard in the game.','wide');break;
  }
  if((['walk','camera','fade','say'].includes(d.do)||d.do==='enter'&&d.from||d.do==='exit'&&d.to||d.do==='pose'&&R.ONCE.includes(d.pose))&&i<steps().length-1){
   const l=el(f,'label',null,'check wide'),c=el(l,'input');c.type='checkbox';c.checked=d.wait===false;l.append('The next step starts at the same time');c.onchange=()=>set('wait',c.checked?false:null);
  }
  const bad=el(f,'p',null,'bad wide'),name=li.querySelector('.se-pick');
  const warn=()=>{const m=R.stageIssues(p,scene()).filter(x=>x.step===i).map(x=>x.text);bad.textContent=m.join(' ');bad.hidden=!m.length;li.classList.toggle('bad',!!m.length)};warn();
  const tools=el(f,'div',null,'se-tools wide');
  button(tools,'↑ Earlier',()=>edit(st=>{st.splice(i-1,0,...st.splice(i,1));sel=i-1})).disabled=!i;
  button(tools,'↓ Later',()=>edit(st=>{st.splice(i+1,0,...st.splice(i,1));sel=i+1})).disabled=i>=steps().length-1;
  button(tools,'Copy',()=>insert(structuredClone(d)));
  button(tools,'▶ From here',()=>start(line.marks[i].start));
  button(tools,'Delete',()=>{edit(st=>{st.splice(i,1);sel=Math.min(i,st.length-1)});show()});
 }
 function drawSide(){
  const keep=side.scrollTop;side.replaceChildren();
  el(side,'h4','What happens');
  const s=scene(),list=el(side,'ol',null,'se-steps'),bad=R.stageIssues(p,s);
  if(!steps().length)el(side,'p','Nothing yet: the scene starts with its text. Add a step, or drag a traveler in the picture.','se-note');
  steps().forEach((d,i)=>{
   const li=el(list,'li',null,(i===sel?'on':'')+(bad.some(b=>b.step===i)?' bad':'')+(steps()[i-1]?.wait===false?' with':''));
   const b=button(li,'',()=>{stop();sel=sel===i?-1:i;if(sel>=0)show();drawSide();drawLine()},'se-pick');b.setAttribute('aria-expanded',String(i===sel));el(b,'small',i+1+'.');b.append(R.stepText(d,p));
   if(i===sel)form(li,d,i);
  });
  if(steps().length){const li=el(list,'li',null,sel>=steps().length?'on':'');button(li,'Then the scene’s text comes',()=>{stop();sel=steps().length;show();drawSide();drawLine()},'se-pick')}
  for(const b of bad.filter(b=>b.step<0))el(side,'p','⚠ '+b.text,'se-note');
  el(side,'h4',sel>=0&&sel<steps().length?'Add after step '+(sel+1):'Add a step');
  const add=el(side,'div',null,'se-add');
  for(const k of Object.keys(R.STEPS))button(add,'＋ '+R.STEPS[k],()=>{const d=make[k]();if(d)insert(d)}).disabled=steps().length>=R.STAGE_LIMITS.steps;
  el(side,'h4','People of this story ('+(p.cast||[]).length+')');
  el(side,'p','Everybody who is not a traveler. They can come into any scene.','se-note');
  const groups=[['People',(k,n)=>!ANIMAL.test(k)&&n.length>=30],['People with fewer poses',(k,n)=>!ANIMAL.test(k)&&n.length<30],['Animals',k=>ANIMAL.test(k)]].map(([group,fit])=>({group,list:[...known.looks].filter(([k,n])=>fit(k,n)).map(([k])=>[k,lookName(k)]).sort((a,b)=>a[1].localeCompare(b[1]))}));
  for(const c of p.cast||[]){
   const card=el(side,'div',null,'se-cast'),face=el(card,'canvas');face.width=108;face.height=132;
   const draw=()=>{const a=picture({look:c.look,pose:'Idle'});const x=face.getContext('2d');x.clearRect(0,0,108,132);if(!a.ready){if(!a.missing&&face.isConnected)setTimeout(draw,150);return}
    const f=a.frames[0],im=a.sheets[f.sheet],k=Math.min(100/(f.right-f.left),124/(f.top-f.bottom));x.drawImage(im,f.u0*im.width,f.v0*im.height,(f.u1-f.u0)*im.width,(f.v1-f.v0)*im.height,54-(f.right-f.left)*k/2,128-(f.top-f.bottom)*k,(f.right-f.left)*k,(f.top-f.bottom)*k)};
   setTimeout(draw,0);
   const r=el(card,'div'),n=el(r,'input');n.value=c.name;n.maxLength=R.STAGE_LIMITS.name;n.setAttribute('aria-label','Name');
   n.onchange=()=>{edit(()=>{c.name=n.value.trim()||'Stranger'})};
   const look=el(r,'select');look.setAttribute('aria-label','Look of '+c.name);
   for(const g of groups){const o=el(look,'optgroup');o.label=g.group;for(const [v,t] of g.list)o.append(new Option(t,v))}
   look.value=c.look;look.onchange=()=>edit(()=>{(p.cast.find(x=>x.id===c.id)||c).look=look.value});
   const t=el(r,'div',null,'se-tools');
   button(t,'Remove',()=>{const used=p.scenes.reduce((n,s)=>n+(s.stage||[]).filter(d=>d.who===c.id).length,0);if(used&&!confirm('Remove '+c.name+'? '+used+' stage step'+(used===1?'':'s')+' with '+c.name+' go too.'))return;snapshot();R.castRemoved(p,c.id);sel=Math.min(sel,steps().length-1);changed();redraw()});
  }
  button(side,'＋ New person',()=>addPerson(false));
  side.scrollTop=keep;
 }
 function redraw(){if(!scene())return box.close();line=R.timeline(p,scene());drawSide();drawLine();if(playing==null&&sel>=0)time=settle()}

 box.onclose=()=>{cancelAnimationFrame(raf);box.remove()};
 box.addEventListener('keydown',e=>{
  e.stopPropagation();
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('input,textarea')){e.preventDefault();top.querySelector('button').click()}
 });
 box.showModal();
 const wait=el(side,'p','Loading the people…');
 load().then(()=>{
  if(!box.open)return;wait.remove();
  places=backs_(p,scene());backPick.replaceChildren(...places.map((b,i)=>new Option((b.kind==='road'?'Road: ':'')+b.name,i)));backLabel.hidden=!places.length;
  redraw();if(sel>=0)show();
  ui('Drag people to where they should stand or walk. Click one for more. The picture shows your place the way the game’s camera sees it; light, weather and the exact height of the ground can differ in the game.');
  frame();
 }).catch(e=>{wait.textContent='Cannot open the stage right now. '+e.message});
 return box;
}
// Plays a scene's stage once, for the play-through (story-play.js). done() when it is over or skipped.
function player(host,{p,s,done}){
 const box=el(host,'div',null,'se-pic se-play'),canvas=el(box,'canvas'),ctx=canvas.getContext('2d');canvas.width=W;canvas.height=H;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',(s.stage||[]).map(d=>stageRules.stepText(d,p)).join('. '));
 let over=false;const end=()=>{if(over)return;over=true;box.remove();done()};
 button(box,'Skip ▸',end).className='se-skip';
 load().then(()=>{
  const line=stageRules.timeline(p,s),back=backs_(p,s)[0];let t0=null,first=performance.now();
  // The pictures of this scene first, so nobody walks in as a shadow (three seconds at most).
  const need=()=>{for(const m of line.marks){const l=m.d.who&&m.d.who!=='party'&&lookOf(p,m.d.who);if(l)for(const pose of ['Idle','Walk',m.d.pose].filter(Boolean))picture({look:l,pose})}return [...art.values()].some(a=>!a.ready&&!a.missing)};
  const tick=now=>{
   if(over||!box.isConnected)return;
   if(t0==null&&(!need()||now-first>3000))t0=now;
   const t=t0==null?0:(now-t0)/1000;
   paint(ctx,p,s,stageRules.moment(p,line.marks,t),{back,clock:t,text:t>line.length+.2});
   if(t>line.over+.2)return end();
   requestAnimationFrame(tick);
  };requestAnimationFrame(tick);
 }).catch(end);
 return box;
}
function summary(host,{p,s,open,remove}){
 const R=stageRules,st=s.stage||[];
 el(host,'h5','Stage'+(st.length?' ('+st.length+' step'+(st.length===1?'':'s')+' before the text)':''));
 if(st.length){const l=el(host,'ol',null,'se-list');for(const d of st.slice(0,6))el(l,'li',R.stepText(d,p));if(st.length>6)el(host,'p','… and '+(st.length-6)+' more.')}
 else el(host,'p','People can come in, talk and act on the road before the text comes.');
 const row=el(host,'div',null,'sb-row');
 button(row,st.length?'🎬 Open the stage':'🎬 Set the stage',open);
 if(st.length)button(row,'Clear the stage',remove);
}
return {open,summary,player,lookName};
})();
