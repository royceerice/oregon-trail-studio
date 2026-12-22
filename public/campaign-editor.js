// Studio editor for native independent campaigns (project mode "campaign"), compiled by
// native-campaign.mjs (database) and native-campaign-assets.mjs (journey card, leg maps).
// workshop.js calls campaignEditor(host, ui) from render() with its form helpers, and
// campaignEditor.starter(uid) for a new project. Option lists come from /api/campaign-catalog;
// /api/campaign-check dry-runs the compiler after each structural change.
const campaignEditor=(()=>{
let catalog=null,loading=null;
// In game previews (game-screens.js): the stock Journeys list (once), and each campaign's last leg-map
// preview from a real compile (/api/campaign-preview), kept while its towns, roads and legs are unchanged.
let menuData=null;const legShots=new Map();
// Render in game (lab-render.mjs): the last lab run per campaign, polled while it runs.
// labState: /api/render-in-game, fetched once, so later renders draw the box at once (no layout jump).
const renders=new Map();let renderPaint=null,labState=null;
const FRAME_NAMES={menu:['Journeys → Travel list','Journey info screen'],story:'Story scene',travel:'Leg map on departure'};
function frameName(f){const [ph,n]=f.replace('.png','').split('-'),v=FRAME_NAMES[ph];return Array.isArray(v)?v[n-1]||ph+' '+n:(v||ph)+' '+n}
function pollRender(pid,id){
 const tick=async()=>{
  const j=await (await fetch('/api/render-in-game?id='+id)).json();
  renders.set(pid,j);renderPaint?.(pid);
  if(j.status==='running')setTimeout(tick,4000);else labState=null;
 };
 tick();
}
const legSignature=a=>JSON.stringify([a.trail,a.routes,a.legs,a.campaign?.start,a.campaign?.finish]);
const DIFFICULTY=[['Easy','Sightseer'],['Default','Adventurer'],['Hard','Wagon Leader']];
const PARTY=[['Hattie','F','Physician','Kind','Brilliant'],['Silas','M','Carpenter','Athletic','Optimistic'],['Mercy','F','Farmer','Neat','Heroic'],['Abel','M','Guide','Wily','Funny']];
const words=s=>String(s).replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');
const spread=(i,n)=>({x:n>1?85-70*i/(n-1):50,y:50+(i%2?14:-14)}); // native-campaign-assets.mjs defaultPosition
const backgroundName=b=>({Global:'Oregon Trail overview',CT_Global:'California Trail overview'})[b]||words(b.replace(/^LegS0(\d)/,'Oregon Trail leg $1').replace(/^CT_Leg(\d)/,'California Trail leg $1'));

// Towns and roads of each leg, found the way campaignLegs() in native-campaign.mjs finds them
// (breadth-first from the leg start, not past its end); the server check reports any problem.
function legMembers(a){
 let start=a.campaign.start;
 return a.legs.map(leg=>{
  const members=[start],seen=new Set(members),roads=[];
  for(let k=0;k<members.length;k++){
   if(members[k]===leg.end)continue;
   for(const r of a.routes)if(r.from===members[k]){roads.push(r);if(!seen.has(r.to)){seen.add(r.to);members.push(r.to)}}
  }
  const out={start,members,roads};start=leg.end;return out
 })
}
// Read an uploaded picture as RGBA base64 at a fixed size: 'cover' crops to fill, 'fit' stretches.
async function pixelsOf(file,w,h,mode){
 if(file.size>8000000)throw Error('Use an image under 8 MB.');
 const image=await createImageBitmap(file);
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(mode==='cover'){const k=Math.max(w/image.width,h/image.height),dw=image.width*k,dh=image.height*k;ctx.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh)}
 else ctx.drawImage(image,0,0,w,h);
 image.close();
 const data=ctx.getImageData(0,0,w,h).data;let raw='';
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192));
 return btoa(raw)
}
function canvasOf(pixels,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(pixels),ch=>ch.charCodeAt(0)),w,h),0,0);
 return c
}
function upload(host,ui,title,read){
 const label=ui.el(host,'label',title),input=ui.el(label,'input');
 input.type='file';input.accept='image/png,image/jpeg,image/webp';
 input.onchange=async()=>{const file=input.files[0];if(!file)return;try{await read(file)}catch(e){showToast(e.message||'Could not read the image.')}};
}
// How a road or town looks (scenery.mjs): a button with the look's picture, which opens all looks in groups.
// Pictures are frames from the lab (/api/scenery); a look without one shows its name only.
function lookPicker(host,obj,kind,ui,done){
 const {el}=ui,C=catalog.scenery,list=kind==='road'?C.roads:C.towns,usual=kind==='road'?C.road:C.town;
 const picture=(h,id)=>{
  const p=el(h,'span',null,'look-pic');
  if(catalog.pictures.includes(kind+'-'+id)){const im=el(p,'img');im.loading='lazy';im.alt='';im.src='/api/scenery?kind='+kind+'&id='+encodeURIComponent(id)}
  else el(p,'span','No picture yet','look-none');
  return p
 };
 const now=list.find(x=>x.id===(obj.scenery||usual))||{id:obj.scenery,name:obj.scenery+' (unknown)'};
 const b=el(host,'button',null,'look');b.type='button';b.dataset.look=kind;
 picture(b,now.id);const t=el(b,'span');el(t,'small','Looks like');el(t,'strong',now.name);
 b.onclick=()=>{
  const d=el(document.body,'dialog',null,'looks'),top=el(d,'div',null,'looks-top');
  el(top,'h3',kind==='road'?'What does this road look like?':'What does '+(obj.name||'this town')+' look like?');
  const x=el(top,'button','Close');x.type='button';x.onclick=()=>d.close();
  el(d,'p',kind==='road'?'The land also decides the animals, fish, illness and chance events on this road.':'A new look keeps the services of a fort. The people of Fort Kearny only stay in Fort Kearny.');
  for(const g of [...new Set(list.map(l=>l.group))]){
   el(d,'h4',g);const grid=el(d,'div',null,'looks-grid');
   for(const l of list.filter(l=>l.group===g)){
    const c=el(grid,'button',null,'look-card'+(l.id===now.id?' on':''));c.type='button';c.dataset.id=l.id;
    picture(c,l.id);el(c,'span',l.name);
    c.onclick=()=>{if(l.id===usual)delete obj.scenery;else obj.scenery=l.id;d.close();done()};
   }
  }
  d.onclick=e=>{if(e.target===d)d.close()};
  d.onclose=()=>d.remove();
  d.showModal();d.querySelector('.look-card.on')?.scrollIntoView({block:'center'});
 };
 return b
}
const css=document.createElement('style');css.textContent=`
.look{display:flex;align-items:center;gap:10px;text-align:left;padding:6px 12px 6px 6px!important;margin:8px 0 4px!important}
.look strong,.look small{display:block}.look small{opacity:.7;font-weight:400}
.road-row{margin-bottom:14px}.road-row .look{display:inline-flex;vertical-align:middle;margin-right:10px!important}
.look-pic{display:flex;align-items:center;justify-content:center;width:128px;aspect-ratio:16/10;overflow:hidden;border-radius:6px;background:#0003;flex:none}
.look-pic img{width:100%;height:100%;object-fit:cover;display:block}.look-none{font-size:11px;opacity:.6;font-weight:400}
.looks{width:min(1040px,94vw);max-height:88vh;overflow:auto;border:1px solid var(--line,#555);border-radius:12px;padding:0 20px 20px;background:var(--panel,#1b1713);color:inherit}
.looks::backdrop{background:#000a}
.looks-top{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;background:inherit;padding:14px 0 6px;z-index:1}.looks-top h3{margin:0}
.looks h4{margin:16px 0 8px}.looks-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.look-card{display:flex;flex-direction:column;justify-content:flex-start;padding:6px!important;margin:0!important;text-align:left}.look-card .look-pic{width:100%;margin-bottom:6px}
.look-card.on{outline:2px solid var(--accent)}
`;document.head.append(css);

// The check runs often, so it leaves out pictures (they are checked when staging).
function withoutPictures(a){
 const b=structuredClone({...a,campaign:{...a.campaign,cardArt:undefined}});
 for(const it of b.items||[])if(it.art)delete it.art.pixels;
 for(const leg of b.legs||[]){if(leg.map){delete leg.map.pixels;for(const pin of Object.values(leg.map.towns||{}))delete pin.art}}
 return b
}

// One leg's map: the chosen background, draggable pins and road bend handles. Roads are drawn where
// the wagon travels (pin departure point to arrival point), and the first road into a town sets its
// bend, as native-campaign-assets.mjs builds them.
function board(host,ui,leg,info,name){
 const m=leg.map,pins=m.towns,N=catalog.node,{w,h}=N.canvas;
 const box=ui.el(host,'div',null,'journey-map');
 box.style.aspectRatio='1024 / 668';box.style.backgroundSize='100% 100%';
 box.style.backgroundImage=m.pixels?'url('+canvasOf(m.pixels,1024,668).toDataURL()+')':'url(/api/texture?path=TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_'+(m.base||'LegS01')+'_Background)';
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');box.append(svg);
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
 const line=document.createElementNS(svg.namespaceURI,'path');svg.append(line);
 line.setAttribute('fill','none');line.setAttribute('stroke','#ffdf92');line.setAttribute('stroke-width','.65');line.setAttribute('stroke-dasharray','1.4 1');
 const canvas=q=>({x:(q.x-50)*w/100,y:(q.y-50)*h/100}),pct=q=>({x:50+q.x*100/w,y:50+q.y*100/h});
 const where=e=>{const b=box.getBoundingClientRect();return {x:100*(e.clientX-b.left)/b.width,y:100*(e.clientY-b.top)/b.height}};
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const dots=new Map(),knobs=new Map();
 function draw(){
  const D=new Map(),parts=[];
  for(const r of info.roads){
   const u=pins[r.from],v=pins[r.to];if(!u||!v)continue;
   const a0=canvas(u),b0=canvas(v);
   const s={x:a0.x+N.depart.x+N.half.x,y:a0.y+N.depart.y+N.half.y},e={x:b0.x+N.arrive.x,y:b0.y+N.arrive.y};
   if(!D.has(r.to)){const q=v.bend&&canvas(v.bend);D.set(r.to,{d:q?{x:s.x+e.x-2*q.x,y:s.y+e.y-2*q.y}:{x:0,y:0},s,e})}
   const d=D.get(r.to).d,c={x:(s.x+e.x-d.x)/2,y:(s.y+e.y-d.y)/2};
   const [p0,q,p1]=[s,c,e].map(pct);parts.push('M'+p0.x+' '+p0.y+' Q'+q.x+' '+q.y+' '+p1.x+' '+p1.y);
  }
  line.setAttribute('d',parts.join(' '));
  for(const [id,dot] of dots){dot.style.left=pins[id].x+'%';dot.style.top=pins[id].y+'%'}
  for(const [id,{d,s,e}] of D){
   let knob=knobs.get(id);
   if(!knob){
    knob=ui.el(box,'span',null,'bend-handle');knobs.set(id,knob);
    knob.title='Drag to bend the roads into '+name(id)+'. Double-click to straighten.';
    knob.onpointerdown=ev=>{ev.stopPropagation();knob.setPointerCapture(ev.pointerId)};
    knob.onpointermove=ev=>{if(!knob.hasPointerCapture(ev.pointerId))return;const q=where(ev);pins[id].bend={x:clamp(q.x,0,100),y:clamp(q.y,0,100)};delete pins[id].auto;ui.mark();draw()};
    knob.ondblclick=ev=>{ev.stopPropagation();delete pins[id].bend;ui.mark();draw()};
   }
   const q=pct({x:(s.x+e.x-d.x)/2,y:(s.y+e.y-d.y)/2});
   knob.style.cssText='position:absolute;width:12px;height:12px;margin:-6px;border-radius:50%;cursor:move;touch-action:none;z-index:2;border:2px solid #39291f;background:'+(pins[id].bend?'#ffcf82':'#ffffff99')+';left:'+q.x+'%;top:'+q.y+'%';
  }
 }
 info.members.forEach((id,i)=>{
  const dot=ui.el(box,'button',(i+1)+' '+name(id),'map-point');dot.type='button';dots.set(id,dot);
  dot.onpointerdown=e=>dot.setPointerCapture(e.pointerId);
  dot.onpointermove=e=>{if(!dot.hasPointerCapture(e.pointerId))return;const q=where(e);pins[id].x=clamp(q.x,2,98);pins[id].y=clamp(q.y,2,98);delete pins[id].auto;ui.mark();draw()};
 });
 draw();
 return box
}

function editor(host,ui){
 const {p:a,el,button,fields,sheet,mark,render}=ui;
 if(!catalog){
  const wait=el(host,'p','Loading campaign options…');
  loading??=fetch('/api/campaign-catalog').then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);catalog=d}).finally(()=>{loading=null});
  loading.then(()=>{if(host.isConnected&&ui.current()===a)render()}).catch(e=>{wait.textContent='Campaign options unavailable. '+e.message});
  return
 }
 // field() renames map pins on "name" changes for other modes; here every rename redraws instead.
 const NUMBERS=new Set(['year','day','hour','money','oxen','count','miles']);
 const field=(h,obj,k,title,opts)=>{
  const e=ui.field(h,obj,k,title,opts);
  if(k==='name')e.onchange=render;
  // Whole numbers are stored as numbers (blank stays blank so the check can name the field).
  if(NUMBERS.has(k)&&!opts){e.type='number';e.step='1';e.oninput=()=>{obj[k]=e.value===''?'':Number(e.value);mark()}}
  return e
 };
 const c=a.campaign??={},towns=a.trail;
 a.legs??=[];c.supplies??=[];c.party??=[];
 if(a.legs.length)a.legs.at(-1).end=c.finish;
 const name=id=>towns.find(t=>t.id===id)?.name||'(missing town)';
 const townOpts=[['','Choose a town'],...towns.map(t=>[t.id,t.name])];
 const legs=legMembers(a);
 for(const [i,leg] of a.legs.entries()){
  const m=leg.map??={};m.base??='LegS01';m.towns??={};
  // Pins the user has not placed (auto) follow the leg's towns, in the compiler's default layout, so
  // editing roads or leg ends never leaves two towns stacked. A dragged pin keeps its place.
  const members=legs[i].members;
  members.forEach((id,k)=>{const pin=m.towns[id]??={auto:true};if(pin.auto||!Number.isFinite(+pin.x)||!Number.isFinite(+pin.y))Object.assign(pin,spread(k,members.length),{auto:true})});
  for(const [id,pin] of Object.entries(m.towns))if(pin.auto&&!members.includes(id)&&!pin.marker&&!pin.art&&!pin.bend)delete m.towns[id];
 }

 // Made from a story script: what to know about it (story-import.js), until the owner hides it.
 storyImport.notes(host,{p:a,mark,render,goStory:()=>host.querySelector('[data-section="Story"]')?.scrollIntoView({behavior:'smooth'})});
 const status=sheet(host);
 el(status,'h3','Native campaign');
 el(status,'p','A journey of its own in Journeys → Travel, with its own towns, roads, shops, leg maps, start and save. Original journeys are unchanged.');
 const check=el(status,'p','Checking campaign…');
 fetch('/api/campaign-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(withoutPictures(a))}).then(r=>r.json()).then(d=>{
  if(!check.isConnected)return;
  check.textContent=d.ok?'Ready to stage.\n'+d.legs.map((l,i)=>'Leg '+(i+1)+': '+l.members.map(name).join(' · ')+' ('+l.roads.length+' road'+(l.roads.length===1?'':'s')+')').join('\n'):'Not ready: '+d.error;
  check.style.color=d.ok?'#a8d99a':'#ffb37a';check.dataset.ok=d.ok?'yes':'no';
 }).catch(e=>{check.textContent=e.message});
 button(status,'Save draft',()=>ui.save('save'));
 // Campaigns are staged next to the main journey (a branch or any other journey) and built together.
 const others=ui.campaigns().filter(id=>id!==a.id), isStaged=ui.campaigns().includes(a.id);
 const title=id=>ui.projects().find(x=>x.id===id)?.title||id;
 button(status,isStaged?'Restage campaign':'Stage campaign',()=>ui.save('stage'),'primary');
 if(isStaged)button(status,'Unstage campaign',()=>ui.save('unstage'));
 button(status,'Make a copy',()=>ui.copy(a));
 const with_=[ui.staged()&&('journey '+title(ui.staged())),others.length&&('campaign'+(others.length>1?'s ':' ')+others.map(title).join(', '))].filter(Boolean);
 el(status,'p',(isStaged?'Staged':'Not staged')+(with_.length?(isStaged?' · built together with ':' · staging builds it together with ')+with_.join(' and '):isStaged?' · built on its own':'')+'.').dataset.staging='yes';
 // Render in game: real frames from the isolated lab copy of the game (only where the lab exists).
 const shots=el(status,'div');shots.dataset.preview='render';
 const paint=(pid,busy)=>{
  if(pid!==a.id||!shots.isConnected)return;
  shots.replaceChildren();
  const j=renders.get(a.id);
  const go=button(shots,j?.status==='running'?'Rendering in game…':'Render in game',async()=>{
   go.disabled=true;
   const r=await (await fetch('/api/render-in-game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)})).json();
   if(!r.ok){go.disabled=false;el(shots,'p','Cannot render: '+r.error);return}
   renders.set(a.id,{id:r.id,status:'running',step:'starting',elapsed:0});paint(a.id);pollRender(a.id,r.id);
  });
  go.disabled=j?.status==='running';
  if(busy&&j?.status!=='running')el(shots,'p','The lab is busy with another run right now; try again when it finishes.');
  el(shots,'small',' Plays this campaign in the isolated test copy of the game, never your install, and shows what the game itself draws: the Journeys card and info screen, each story scene, and the leg maps. Takes five to fifteen minutes (longer with story scenes); one run at a time.');
  if(!j)return;
  if(j.status==='running')el(shots,'p','Lab run: '+j.step+' · '+Math.floor(j.elapsed/60)+':'+String(j.elapsed%60).padStart(2,'0'));
  if(j.status==='failed')el(shots,'p','The lab run failed: '+(j.error||'')).style.color='#ffb37a';
  if(j.frames?.length){
   el(shots,'p',j.frames.length+' frames rendered by the game. '+(j.checks||''));
   const grid=el(shots,'div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px';
   for(const f of j.frames){
    const fig=el(grid,'a');fig.href='/api/render-frame?id='+j.id+'&name='+f;fig.target='_blank';fig.style.cssText='display:block;color:inherit;text-decoration:none';
    const label=j.labels?.[f]||frameName(f);
    const img=el(fig,'img');img.src=fig.href;img.alt=label;img.style.cssText='width:100%;border-radius:6px;border:1px solid #524431';
    el(fig,'small',label);
   }
  }
 };
 renderPaint=paint;
 if(labState?.available)paint(a.id,labState.busy);
 fetch('/api/render-in-game').then(r=>r.json()).then(s=>{
  const was=JSON.stringify(labState);labState=s;
  if(s.available&&JSON.stringify(s)!==was)paint(a.id,s.busy);
 }).catch(()=>{});
 el(status,'p','Stage, then use Build & Install Mod. Up to 8 campaigns install together with the staged journey or branch, each in Journeys → Travel. Keep the build for its saves. Make a copy before removing towns or roads from a campaign you have played, and restage after edits.');

 // Towns, roads and legs at a glance, editable by dragging (route-board.js).
 const flow=sheet(host);flow.dataset.section='Journey flow';
 el(flow,'h3','Journey flow');
 routeBoard(flow,{p:a,uid:ui.uid,mark,render,legMembers});

 // Story scenes on the morning screen, in this campaign's runs only (story-board.js, campaign-story.mjs).
 a.story??=[];a.scenes??=[];
 const tale=sheet(host);tale.dataset.section='Story';
 el(tale,'h3','Story map');
 el(tale,'p','Optional. Scenes play on the morning screen during this campaign, one per morning, following the choices players make. The acts are the legs; a scene placed at a town waits until the party gets there.');
 if(!a.scenes.length)button(tale,'＋ Start a story',()=>{a.scenes.push({id:ui.uid(),title:'Breaking camp',setup:'Write what the party sees this morning.',beat:a.legs[0]?.id||'',stop:'',location:'',options:[{label:'Set out',to:'',morale:0}]});mark();render()},'primary');
 else storyBoard(tale,{p:a,uid:ui.uid,mark,render,toast:ui.toast||(m=>console.log(m)),before:ui.before,goTab:t=>host.querySelector('[data-section="'+t+'"]')?.scrollIntoView({behavior:'smooth'})});

 const things=sheet(host);things.dataset.section='Items';
 itemsEditor(things,{p:a,ui,catalog});

 const card=sheet(host);
 el(card,'h3','Journey card');
 let f=fields(card);
 field(f,a,'title','Journey title');
 field(f,c,'difficulty','Difficulty label',DIFFICULTY);
 field(f,a,'description','Description','long');
 field(f,c,'objective','Objective');
 field(f,c,'success','Completion text');
 field(f,c,'card','Card picture',[['','The Oregon Trail (animated)'],...catalog.cards.map(n=>[n,words(n.replace(/^S_Main_(Journey_)?/,''))])]);
 const art=el(card,'div');art.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0';
 if(c.cardArt){
  const pic=canvasOf(c.cardArt.pixels,c.cardArt.width,c.cardArt.height);pic.style.cssText='width:120px;height:120px;border-radius:8px';art.append(pic);
  el(art,'small','Custom picture '+c.cardArt.width+' × '+c.cardArt.height+' px. It replaces the card picture.');
  button(art,'Remove custom picture',()=>{delete c.cardArt;mark();render()});
 }
 upload(card,ui,'Custom card picture · PNG, JPEG or WebP, cropped to a square',async file=>{
  const pixels=await pixelsOf(file,catalog.card.w,catalog.card.h,'cover');
  if(ui.current()!==a)return;c.cardArt={width:catalog.card.w,height:catalog.card.h,pixels};mark();render()
 });
 el(card,'p','The journey screen shows a tall crop of the square picture with the party portraits over its lower left, so keep the subject near the centre. A fixed party shows its class portraits on the card.');
 // In game: Journeys -> Travel without and with this campaign's card.
 const shot=el(card,'div');shot.dataset.preview='journeys';
 menuData??=fetch('/api/journey-menu').then(r=>r.json()).then(d=>{if(d.error)throw Error(d.error);return d});
 menuData.then(menu=>{
  if(!shot.isConnected)return;
  const image=c.cardArt?canvasOf(c.cardArt.pixels,c.cardArt.width,c.cardArt.height).toDataURL():c.card?'UI/Main/Backgrounds/'+c.card.replace(/^S_/,'T_'):menu.defaultImage;
  el(shot,'h4','In game · Journeys → Travel');
  gameScreens.compare(shot,gameScreens.journeys(menu,null),gameScreens.journeys(menu,{title:a.title,image,legs:a.legs.length,difficulty:menu.difficulty[c.difficulty||'Default']}),{before:'Without this campaign',after:'With it'});
  el(shot,'p','Drawn from the game’s own journey list. Journeys a new profile has not unlocked show their unlock goal; the order and locks follow the player’s progress. The Oregon Trail picture is animated in game.');
 }).catch(e=>{el(shot,'p','Journeys preview unavailable. '+e.message)});

 const start=sheet(host);
 el(start,'h3','Start of the journey');
 f=fields(start);
 field(f,c,'start','Starting town',townOpts).onchange=render;
 field(f,c,'finish','Final town',townOpts).onchange=render;
 field(f,c,'store','Starting store',[['','None'],...towns.filter(t=>t.store?.type!=='none').map(t=>[t.id,t.name])]);
 field(f,c,'year','Year ('+catalog.years.join('–')+')');
 field(f,c,'month','Month',catalog.months.map(x=>[x,x]));
 field(f,c,'day','Day (1–28)');
 field(f,c,'hour','Hour (0–23)');
 field(f,c,'money','Money ($)');
 field(f,c,'oxen','Oxen (0–9)');
 field(f,c,'wagon','Wagon',catalog.wagons.map(x=>[x,x==='None'?'None · buy one at the store':words(x)]));
 field(f,c,'pace','Pace',catalog.paces.map(x=>[x,x]));
 field(f,c,'ration','Rations',catalog.rations.map(x=>[x,words(x)]));

 const sup=sheet(host);
 el(sup,'h3','Starting supplies');
 c.supplies.forEach((s,i)=>{
  const row=fields(sup);
  field(row,s,'item','Item',[...sceneRules.storyItems(a).map(x=>[x.id,x.name+' · this story']),...catalog.items.map(x=>[x.id,x.label+' · '+x.type])]);
  field(row,s,'count','Count');
  button(row,'Remove',()=>{c.supplies.splice(i,1);mark();render()});
 });
 button(sup,'＋ Supply',()=>{
  const used=new Set(c.supplies.map(s=>s.item));
  const item=['Flour','ItemAmmo','ItemClothes','Meat','ItemMedLarge','ItemWagonAxle'].find(x=>!used.has(x))||catalog.items.find(x=>!used.has(x.id))?.id;
  if(!item)return showToast('Every item is listed.');
  c.supplies.push({item,count:10});mark();render()
 });

 const party=sheet(host);
 el(party,'h3','Party');
 const kind={kind:c.party.length?'fixed':'player'};
 field(fields(party),kind,'kind','Travellers',[['player','Player creates the party'],['fixed','Fixed party of one to four']]).onchange=()=>{
  c.party=kind.kind==='fixed'?PARTY.map(([name,gender,cls,trait1,trait2])=>({name,gender,class:cls,trait1,trait2})):[];mark();render()
 };
 if(c.party.length)el(party,'p','Each class brings its own items on top of the starting money and supplies, for example a Banker adds $50.');
 const traits=catalog.traits.map(x=>[x,words(x)]);
 c.party.forEach((m,i)=>{
  const row=fields(party);
  field(row,m,'name','Traveller '+(i+1));
  field(row,m,'gender','Gender',[['F','Female'],['M','Male']]);
  field(row,m,'class','Class',catalog.classes.map(x=>[x,words(x)+(catalog.classItems?.[x]?' · brings '+catalog.classItems[x]:'')]));
  field(row,m,'trait1','Trait',traits);
  field(row,m,'trait2','Second trait',traits);
  if(c.party.length>1)button(row,'Remove traveller',()=>{c.party.splice(i,1);storyBoard.personRemoved(a,i+1);mark();render()});
 });
 if(c.party.length&&c.party.length<4)button(party,'＋ Traveller',()=>{
  const [name,gender,cls,trait1,trait2]=PARTY.find(x=>!c.party.some(m=>m.name===x[0]));
  c.party.push({name,gender,class:cls,trait1,trait2});mark();render()
 });

 const ts=sheet(host);
 el(ts,'h3','Towns');
 el(ts,'p','Every town has its own look and its own pages for arriving and leaving. Names appear on the leg maps and arrival screens. A town without its own look has the scenery and people of Fort Kearny.');
 towns.forEach((t,i)=>{
  const box=sheet(ts),row=fields(box);
  field(row,t,'name','Town '+(i+1));
  field(row,t,'arrival','Arriving: what the party sees','long');
  field(row,t,'leaving','Leaving: what the party sees (optional)','long');
  lookPicker(box,t,'town',ui,()=>{mark();render()});
  const heal=el(box,'label',null,'check'),tick=el(heal,'input');tick.type='checkbox';tick.checked=!!t.heal;heal.append(' One traveler can get well on arrival, as in the game’s forts');
  tick.onchange=()=>{if(tick.checked)t.heal=true;else delete t.heal;mark()};
  ui.storeEditor(box,t);
  el(box,'small','ID '+t.id).style.overflowWrap='anywhere';
  button(box,'Remove town',()=>{
   if(a.routes.some(r=>r.from===t.id||r.to===t.id))return showToast('Remove its roads first.');
   if([c.start,c.finish,c.store,...a.legs.map(l=>l.end)].includes(t.id))return showToast('This town starts, ends or supplies the journey.');
   towns.splice(i,1);for(const l of a.legs)delete l.map?.towns?.[t.id];mark();render()
  });
 });
 button(ts,'＋ Town',()=>{towns.push({id:ui.uid(),name:'Town '+(towns.length+1),arrival:'',store:{type:'standard',percent:110,stock:[]},x:50,y:50});mark();render()});

 const rs=sheet(host);
 el(rs,'h3','Roads');
 el(rs,'p','One-way roads. A town with several roads lets the player choose on the map. Every town must lead on to the end of its leg. A road first shows the land around the town behind it, so give it 80 miles or more to show its own look.');
 a.routes.forEach((r,i)=>{
  const road=el(rs,'div',null,'road-row'),row=fields(road);
  field(row,r,'from','From',townOpts).onchange=render;
  field(row,r,'to','To',townOpts).onchange=render;
  field(row,r,'miles','Miles');
  field(row,r,'road','Road name');
  lookPicker(road,r,'road',ui,()=>{mark();render()});
  button(road,'Remove road',()=>{a.routes.splice(i,1);mark();render()});
 });
 button(rs,'＋ Road',()=>{a.routes.push({id:ui.uid(),from:towns[0]?.id||'',to:towns.at(-1)?.id||'',miles:10,road:'Trail'});mark();render()});

 const ls=sheet(host);
 el(ls,'h3','Legs and maps');
 el(ls,'p','Leg 1 starts at the starting town. Each later leg starts where the one before it ends, and the last leg ends at the final town. Each leg has its own map. Drag pins to place towns. Drag a circle to bend the roads into a town, and double-click it to straighten them.');
 a.legs.forEach((leg,i)=>{
  const info=legs[i],box=sheet(ls),m=leg.map;
  el(box,'strong','Leg '+(i+1)+' · '+name(info.start)+' → '+name(leg.end));
  const row=fields(box);
  field(row,leg,'name','Leg name');
  if(i<a.legs.length-1)field(row,leg,'end','Ends at',townOpts.filter(([id])=>id!==info.start)).onchange=render;
  else el(row,'small','Ends at the final town, '+name(c.finish)+'.');
  field(row,m,'base','Map background',catalog.backgrounds.map(b=>[b,backgroundName(b)])).onchange=render;
  board(box,ui,leg,info,name);
  upload(box,ui,'Custom background · PNG, JPEG or WebP, fitted to 1024 × 668',async file=>{
   const pixels=await pixelsOf(file,catalog.background.w,catalog.background.h,'fit');
   if(ui.current()!==a)return;m.pixels=pixels;mark();render()
  });
  if(m.pixels)button(box,'Restore '+backgroundName(m.base),()=>{delete m.pixels;mark();render()});
  for(const id of info.members){
   const pin=m.towns[id],r=fields(box);
   el(r,'strong',name(id));
   field(r,pin,'marker','Map marker',[['','Fort Kearny (default)'],...catalog.markers.map(k=>[k,words(k)])]);
   ui.markerUpload(r,pin);
  }
  if(a.legs.length>1)button(box,'Remove leg',()=>{a.legs.splice(i,1);mark();render()});
 });
 // In game: each leg map as the game draws it, from a real compile (painted roads, pin pictures),
 // next to the stock map art it starts from.
 const maps=el(ls,'div');maps.dataset.preview='legs';
 const showMaps=d=>{
  maps.replaceChildren();
  if(!d.ok){el(maps,'p','Leg map preview failed: '+d.error);return}
  d.legs.forEach((leg,i)=>{
   el(maps,'h4','In game · Leg '+(i+1)+' map · '+leg.name);
   gameScreens.compare(maps,gameScreens.legMap({background:'UI/Map/Backgrounds/T_Map_'+leg.base+'_Background'}),
    gameScreens.legMap({background:leg.background,pins:leg.pins.map(p=>({name:p.name,x:p.x,y:p.y,image:p.art||p.marker,here:p.start}))}),{before:'Stock map art',after:'This campaign'});
  });
  el(maps,'p','Built by the same compiler as Build & Install: the background with its painted roads and each town’s pin picture. In game, places the party has not reached yet are greyed.');
 };
 const cached=legShots.get(a.id);
 if(cached?.sig===legSignature(a))showMaps(cached.data);
 else button(maps,cached?'Refresh leg map preview':'Show leg maps as the game draws them',async e=>{
  e.target.disabled=true;e.target.textContent='Building preview…';
  const sig=legSignature(a);
  try{const d=await (await fetch('/api/campaign-preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)})).json();legShots.set(a.id,{sig,data:d});if(maps.isConnected)showMaps(d)}
  catch(err){e.target.disabled=false;e.target.textContent='Show leg maps as the game draws them';el(maps,'p',err.message)}
 });
 button(ls,'＋ Leg',()=>{
  if(a.legs.length>=8)return showToast('Campaigns have up to 8 legs.');
  const last=a.legs.at(-1),info=legs.at(-1);
  const mid=info&&[...info.members].reverse().find(id=>id!==info.start&&id!==c.finish);
  if(!mid)return showToast('Add a town between '+name(info?.start)+' and '+name(c.finish)+' first.');
  last.end=mid;
  a.legs.push({id:ui.uid(),name:'Leg '+(a.legs.length+1),end:c.finish,map:{base:'LegS01',towns:{}}});mark();render()
 });
}

// A small valid campaign to start from: three towns, two roads, one leg.
editor.starter=uid=>{
 const [a,b,c]=[uid(),uid(),uid()];
 return {mode:'campaign',title:'New campaign',description:'A journey of your own across new country.',
  trail:[
   {id:a,name:'First Landing',arrival:'Wagons gather here before setting out.',store:{type:'standard',percent:100,stock:[]},x:80,y:40},
   {id:b,name:'Middle Crossing',arrival:'A ford with a small trading post.',store:{type:'standard',percent:120,stock:[]},x:50,y:50},
   {id:c,name:'Journey End',arrival:'The end of the trail.',store:{type:'none'},x:20,y:40}],
  routes:[{id:uid(),from:a,to:b,miles:12,road:'River Road'},{id:uid(),from:b,to:c,miles:15,road:'Ridge Road'}],
  campaign:{start:a,finish:c,store:a,year:1848,month:'April',day:1,hour:8,money:600,oxen:4,wagon:'MurphyTypeWagon',pace:'Steady',ration:'Filling',difficulty:'Default',supplies:[{item:'Flour',count:100}],party:[],objective:'',success:''},
  legs:[{id:uid(),name:'Leg 1',end:c,map:{base:'LegS01',towns:{}}}]}
};
return editor
})();
