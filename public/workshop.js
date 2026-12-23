const loadJourneyProjects=(()=>{
const uid=()=>crypto.randomUUID(), $j=id=>document.getElementById(id);
let projects=[],p,profile,staged,stagedCampaigns=[],tab='Overview',current,history=[],dirty=new Set();
// What the story map compares edits with: the staged main journey, else each project as last saved.
let stagedJourney=null;const savedCopies=new Map();
let importing=false; // the "Story from a script" page is open (story-import.js)
const sceneModes=a=>['daily','miles'].includes(a.mode);
const ed=$j('journeyEditor'),list=$j('journeyList');
function el(parent,tag,text,cls){
 const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e
}
function button(host,title,fn,cls){
 const b=el(host,'button',title,cls);b.type='button';b.onclick=fn;return b
}
const style=el(document.head,'style',`
#journeyPanel{width:100%;box-sizing:border-box;margin:0 auto!important;overflow:auto;flex:1;min-height:0}
#journeyEditor{min-width:0}#journeyPanel button{white-space:normal;margin:3px;cursor:pointer}
#journeyEditor .sheet{padding:15px;background:#211e19;border:1px solid #524431;border-radius:10px;margin:12px 0}
#journeyEditor .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(195px,100%),1fr));gap:10px;margin:10px 0}
#journeyEditor label{min-width:0}#journeyEditor textarea{min-height:90px;resize:vertical}
#journeyEditor p{white-space:pre-wrap;line-height:1.6;overflow-wrap:anywhere}
#journeyEditor .map-point{touch-action:none;cursor:grab;margin:0;max-width:18%;border-radius:8px;overflow-wrap:anywhere}
#journeyEditor .journey-map{aspect-ratio:2/1;background-size:100% 100%}
#journeyEditor svg{position:absolute;inset:0;width:100%;height:100%}
#journeyList{align-self:start;min-width:0}#journeyList button{overflow-wrap:anywhere;text-align:left}
#journeyEditor .reading{max-width:620px;margin:24px auto;font:19px Georgia;color:#f1dfbc}
#journeyEditor .reading button{display:block;width:100%;padding:12px;text-align:left}
/* One field style for every editor in the workshop (the builder sections already used it). */
#journeyEditor .fields>label:not(:has(input[type=checkbox],input[type=radio])){display:flex;flex-direction:column;gap:5px;color:var(--muted);font-size:12px}
#journeyEditor input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=color]),#journeyEditor textarea,#journeyEditor select{background:#151310;color:var(--text);border:1px solid var(--border);border-radius:6px;padding:7px 8px;font:13px system-ui,sans-serif;box-sizing:border-box;max-width:100%}
#journeyEditor input:focus,#journeyEditor textarea:focus,#journeyEditor select:focus{outline:none;border-color:var(--accent)}
#journeyEditor .sheet h3{margin:0 0 8px}
`);
function normalize(a){
 for(const k of ['story','trail','scenes']){
  a[k]??=[];if(!Array.isArray(a[k])||a[k].length>300)throw Error('Invalid '+k+' list');
  for(const r of a[k]){
   if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Invalid '+k+' entry');
   r.id ||= uid();
  }
 }
 a.trail.forEach((l,i)=>{
  const pt=a.map?.points?.[i];
  l.x=Number.isFinite(l.x)?l.x:Number(pt?.x)||12+i*76/Math.max(1,a.trail.length-1);
  l.y=Number.isFinite(l.y)?l.y:Number(pt?.y)||45;
 });
 a.places??=[];a.routes??=[];if(!Array.isArray(a.routes)||a.routes.some(e=>!e||typeof e!=='object'))throw Error('Invalid roads');a.mode||='daily';a.map={slot:a.map?.slot||'',lines:a.map?.lines||'on',image:/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(a.map?.image)?a.map.image:''};
 for(const s of a.scenes){
  s.options??=String(s.choices||'').split('\n').filter(Boolean).map(label=>({label,to:'',morale:0}));
  if(!Array.isArray(s.options)||s.options.some(o=>!o||typeof o!=='object'))throw Error('Invalid choice list');
 }
 return a
}
function open(a){importing=false;p=a;tab=sceneModes(a)?'Story map':'Overview';current=null;history=[];render()}
function create(sample=false){
 const a=normalize({id:uid(),title:sample?'The Bell at Ash Ford':'Untitled Journey',start:'Independence',destination:'Oregon City',story:[],trail:[],scenes:[]});
 if(sample){
  a.mode='miles';a.map.slot='Global';
  a.description='A bell sounds from a ferry landing abandoned since the flood.';
  a.trail=[{id:uid(),name:'Ash Ford',terrain:'River',distance:14,x:74,y:52},{id:uid(),name:'Lantern Hill',terrain:'Ridge',distance:8,x:65,y:39}];
  a.story=[{id:uid(),title:'A signal',trigger:'First morning',summary:'Decide whether the bell is a warning or a plea.'}];
  const [b,c]=[uid(),uid()];
  a.scenes=[{id:uid(),title:'Three rings',stop:a.trail[0].id,beat:a.story[0].id,setup:'The rope hangs slack. Across the water a child waves a red scarf. The bell rings again.',options:[{label:'Unhitch the team and take the skiff',to:b,morale:1},{label:'Climb the ridge to scout',to:c,morale:0}]},
  {id:b,title:'The ferryman',stop:a.trail[0].id,setup:'The child leads you to a man pinned beneath the dock. By dusk he is free. He gives you his bell.',options:[]},
  {id:c,title:'High water',stop:a.trail[1].id,setup:'A wall of driftwood rounds the bend. You fire a warning shot. The family runs uphill just before the dock breaks loose.',options:[]}];
 }
 projects.unshift(a);dirty.add(a);open(a)
}
function mark(){dirty.add(p);$j('saveJourneyBtn').textContent='Save Journey •'}
function field(host,obj,k,title,opts){
 const label=el(host,'label',title), e=el(label,opts==='long'?'textarea':opts?'select':'input');
 if(opts==='long')label.style.gridColumn='1/-1';
 else if(opts)for(const [v,t] of opts)e.add(new Option(t,v));
 e.value=obj[k]??'';
 e.oninput=()=>{obj[k]=k==='morale'?Number(e.value):e.value;mark()};
 if(k==='stop')e.onchange=render;
 if(k==='title'||(k==='name'&&!p.trail.some(t=>t.store===obj)))e.onchange=()=>{
  if(obj===p){ed.querySelector('h3').textContent=p.title;list.querySelectorAll('.journey-project')[projects.indexOf(p)].textContent=p.title+' •'}
  else{
   for(const option of ed.querySelectorAll('option'))if(option.value===obj.id)option.textContent=option.textContent.split(' · ')[0]+' · '+e.value;
   const card=e.closest('.sheet');
   if(card)card.firstChild.textContent=card.firstChild.textContent.split(' · ')[0]+' · '+e.value+' ';
   if(k==='name')ed.querySelectorAll('.map-point')[p.trail.indexOf(obj)].textContent=(p.trail.indexOf(obj)+1)+' '+e.value;
  }
 };
 return e
}
const fields=h=>el(h,'div',null,'fields'),sheet=h=>el(h,'div',null,'sheet');
const choices=(arr,none)=>[['',none],...arr.map((r,i)=>[r.id,(i+1)+' · '+(r.title||r.name)])];
function controls(host,arr,r,i){
 for(const d of [-1,1])if(arr[i+d])button(host,d<0?'↑':'↓',()=>{arr.splice(i,1);arr.splice(i+d,0,r);mark();render()});
 button(host,'Duplicate',()=>{const copy=structuredClone(r);copy.id=uid();if(arr===p.trail)copy.x=Math.min(91,r.x+6);arr.splice(i+1,0,copy);mark();render()});
 button(host,'Remove',()=>{
 if(p.routes.some(e=>e.from===r.id||e.to===r.id))return showToast('Unlink roads first');
 if(p.scenes.some(s=>s.stop===r.id||s.beat===r.id||s.options.some(o=>sceneRules.targets(o).includes(r.id))))return showToast('Unlink this entry from scenes first');
 if(confirm('Remove this entry?')){arr.splice(i,1);mark();render()}
 })
}
function segments(a,force=false){
 if(force||a.mode==='routes'||a.mode==='native'||a.mode==='branch'||a.mode==='independent'||a.mode==='atlas')return a.routes.map(e=>[a.trail.find(l=>l.id===e.from),a.trail.find(l=>l.id===e.to)]).filter(([x,y])=>x&&y);
 return a.trail.slice(1).map((l,i)=>[a.trail[i],l])
}
function map(host,focus,model=p,onMove=null){
 const box=el(host,'div',null,'journey-map');
 box.style.aspectRatio=model.mode==='native'?'1920 / 720':'1024 / 668';
 if(model.map.image)box.style.backgroundImage='url('+model.map.image+')';
 else if(/^Global$|^LegS0[1-5]$/.test(model.map.slot))box.style.backgroundImage='url(/api/texture?path=TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_'+model.map.slot+'_Background)';
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');box.append(svg);
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
 const line=document.createElementNS(svg.namespaceURI,'path');svg.append(line);
 line.setAttribute('fill','none');line.setAttribute('stroke','#ffdf92');line.setAttribute('stroke-width','.65');line.setAttribute('stroke-dasharray','1.4 1');
 const draw=()=>line.setAttribute('d',segments(model,tab==='Roads').map(([a,b])=>'M'+a.x+' '+a.y+' L'+b.x+' '+b.y).join(' '));draw();
 model.trail.forEach((l,i)=>{
 const dot=el(box,'button',(i+1)+' '+l.name,'map-point');
 if(focus===l.id)dot.style.background='#95612a';
 const place=()=>{dot.style.left=l.x+'%';dot.style.top=l.y+'%'};place();
 if(tab==='Trail'||tab==='Native'||onMove) {
 dot.onpointerdown=e=>dot.setPointerCapture(e.pointerId);
 dot.onpointermove=e=>{
 if(!dot.hasPointerCapture(e.pointerId))return;
 const b=box.getBoundingClientRect();if(model.mode==='branch'){l.x=Math.max(2,Math.min(98,100*(e.clientX-b.left)/b.width));l.y=Math.max(2,Math.min(98,100*(e.clientY-b.top)/b.height));place();draw();onMove(l);mark();return}if(!l.fixedX)l.x=Math.max(9,Math.min(91,100*(e.clientX-b.left)/b.width));if(!l.fixedY)l.y=Math.max(8,Math.min(92,100*(e.clientY-b.top)/b.height));place();draw();onMove?.(l);mark()
 }
 }
 })
}
async function artwork(a){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=668;
 const c=canvas.getContext('2d');
 const img=new Image();
 img.src=a.map.image||'/api/texture?path=TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_'+a.map.slot+'_Background';
 await img.decode();
 c.drawImage(img,0,0,1024,668);
 if(a.map.lines!=='off'){
 const xy=l=>[l.x*10.24,l.y*6.68];
 c.beginPath();segments(a).forEach(([x,y])=>{c.moveTo(...xy(x));c.lineTo(...xy(y))});
 c.lineWidth=7;c.strokeStyle='#442614';c.stroke();c.lineWidth=3;c.strokeStyle='#ffdf99';c.setLineDash([10,6]);c.stroke();c.setLineDash([]);
 c.font='bold 17px Georgia';c.textAlign='center';
 a.trail.forEach((l,i)=>{
 const [x,y]=xy(l);
 c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fillStyle='#ffda84';c.fill();c.strokeStyle='#442614';c.stroke();
 const label=(i+1)+' '+l.name,tx=Math.max(92,Math.min(932,x)),ty=y<40?y+29:y-16;
 c.lineWidth=5;c.strokeText(label,tx,ty,180);c.fillStyle='#fff1cd';c.fillText(label,tx,ty,180)
 });
 }
 return canvas
}
function placeEditor(h,available){
 const box=sheet(h);
 el(box,'h3','Places along the road');
 el(box,'p','A place opens when the game selects its activity on this road. Both choices lead back to the activity. These stops have no separate map icon.');
 const opts=available.map(x=>[x,x.replace('Waypoint_','')]);
 for(const l of p.places){
  const f=fields(sheet(box));
  field(f,l,'activity','At this activity',opts);
  field(f,l,'title','Place name');
  field(f,l,'arrival','Arrival scene','long');
  field(f,l,'action','Visit choice');
  field(f,l,'visit','What happens','long');
  button(f,'Remove place',()=>{p.places.splice(p.places.indexOf(l),1);mark();render()})
 }
 const free=available.find(k=>!p.places.some(l=>l.activity===k));
 if(free)button(box,'＋ Add place',()=>{p.places.push({activity:free,title:'Lantern Mill',arrival:'A lantern burns in the mill window.',action:'Knock on the door',visit:'The miller shows you the shallowest part of the ford.'});mark();render()});
}
let stopMeter=()=>{};
function independentTools(host,a){
 button(host,'Copy as native branch',()=>{copy(a);Object.assign(p,{mode:'branch',entryMiles:10,exitMiles:10,entryName:'Camp approach',exitName:'Fort approach'});p.map.slot='';render()});
 button(host,'Stage in-game events',()=>{
  if(staged&&staged!==a.id&&!confirm('Change the staged journey to this trail?'))return;
  save('stage')
 },'primary');
 if(staged===a.id)button(host,'Unstage events',()=>save('unstage'));
 el(host,'p','After staging, build your mod. On an Oregon Trail run with unused journey progress, join at the daily event. Arrivals are checked each morning. Town shops offer one purchase per visit using party money. The optional map test below runs separately.');
 button(host,'Send to game map (experimental)',async()=>{
  try{
   const res=await fetch('/api/game-trail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...a,profile})});
   const reply=await res.json();if(!res.ok)throw Error(reply.error);
   showToast('Sent. Open the leg map and toggle Ctrl+F6 to load.')
  }catch(e){showToast(e.message)}
 });
 el(host,'p','Game map test · Ctrl+F6 loads or clears the active trail. Ctrl+F7 selects a road. Ctrl+F8 departs. Uses real mileage for the map wagon only. Native stops and saves stay in effect. Reloading resets the test.');
 button(host,'Save trail',()=>save('save'),'primary');
 button(host,'Travel',()=>{
  const towns=new Map(a.trail.map(t=>[t.id,t]));
  const roads=new Map(a.routes.map(r=>[r.id,r]));
  const start=a.trail[0]?.id;
  if(!start||towns.size!==a.trail.length||a.trail.some(t=>!t.id||!t.name?.trim()||![t.x,t.y].every(n=>n>=0&&n<=100)))return showToast('Give each town a unique ID, name and position.');
  if(!roads.size||roads.size!==a.routes.length||a.routes.some(r=>!r.id||!towns.has(r.from)||!towns.has(r.to)||r.from===r.to||!Number.isSafeInteger(+r.miles)||+r.miles<1))return showToast('Connect different towns with unique roads of at least one whole mile.');
  const seen=new Set([start]);
  for(const id of seen)for(const r of roads.values())if(r.from===id)seen.add(r.to);
  if(seen.size!==towns.size)return showToast('No route from departure to '+a.trail.find(t=>!seen.has(t.id)).name);
  const key=JSON.stringify(['trail-run',profile,a.id]);
  const version=JSON.stringify([start,a.routes.map(r=>[r.id,r.from,r.to,+r.miles])]);
  const fresh=()=>({version,at:start,road:null,progress:0,total:0,visits:[start]});
  let state=JSON.parse(localStorage.getItem(key)||'null')||fresh();
  if(state.version!==version){
   if(!confirm('Roads changed. Reset the saved Studio trip for this trail?'))return;
   state=fresh()
  }
  host.replaceChildren();
  button(host,'Back to editor',render);
  const status=el(host,'p'),panel=sheet(host);
  map(host,null,a);
  const marker=el(host.lastChild,'span','🛞');
  marker.style.cssText='position:absolute;transform:translate(-50%,-110%);background:#ffdc89;border-radius:50%;padding:4px;font-size:24px;pointer-events:none;transition:left .45s,top .45s';
  let timer,last,epoch=0;
  stopMeter=()=>{clearInterval(timer);timer=null;last=null;epoch++;status.textContent='Offline · Travel advances this Studio trip only.'};
  function move(delta){
   const road=roads.get(state.road);
   if(!road||!(delta>0))return;
   const step=Math.min(delta,road.miles-state.progress);
   state.total+=step;state.progress+=step;
   if(state.progress>=+road.miles){
    state.at=road.to;state.visits.push(state.at);state.visits=state.visits.slice(-50);
    state.road=null;state.progress=0;stopMeter()
   }
   draw()
  }
  function connect(){
   const token=++epoch,started=Date.now();
   let busy=false;
   const tick=async()=>{
    if(token!==epoch)return; if(!host.isConnected||!status.isConnected){stopMeter();return}
    if(busy)return;
    busy=true;
    let m;
    try{m=await (await fetch('/api/trail-meter',{method:'POST'})).json()}catch{}
    busy=false;
    if(token!==epoch)return;
    if(!m||m.stamp<started||!Number.isFinite(m.miles)){last=null;status.textContent='Waiting for game mileage…';return}
    const delta=last&&last.session===m.session&&m.stamp-last.stamp<4000?m.miles-last.miles:0;
    last=m;
    status.textContent='Connected · Game meter '+m.miles+' mi. Disconnect before switching saves.';
    move(delta)
   };
   timer=setInterval(tick,900);tick();draw()
  }
  function draw(){
   localStorage.setItem(key,JSON.stringify(state));
   panel.replaceChildren();
   const t=towns.get(state.at),r=roads.get(state.road),end=r?towns.get(r.to):t;
   const ratio=r?state.progress/r.miles:0;
   for(const [css,k] of [['left','x'],['top','y']])marker.style[css]=(t[k]+(end[k]-t[k])*ratio)+'%';
   el(panel,'h3',r?t.name+' → '+end.name+' · '+Number((r.miles-state.progress).toFixed(3))+' mi left':t.name);
   el(panel,'p',Number(state.total.toFixed(3))+' mi traveled · '+state.visits.map(id=>towns.get(id).name).join(' → '));
   if(r){
    if(timer)button(panel,'Disconnect',()=>{stopMeter();draw()});
    else{
     button(panel,'Follow game mileage',connect,'primary');
     for(const n of [1,10])button(panel,'Travel '+n+' mi',()=>move(n));
     button(panel,'Finish road',()=>move(+r.miles))
    }
   }else{
    if(t.arrival)el(panel,'p',t.arrival);
    const choices=a.routes.filter(e=>e.from===t.id);
    if(!choices.length)el(panel,'strong','Trail complete');
    for(const e of choices)button(panel,(e.road||'Depart')+' → '+towns.get(e.to).name+' · '+e.miles+' mi',()=>{state.road=e.id;draw()},'primary')
   }
  }
  button(host,'Restart trip',()=>{if(confirm('Reset this Studio trip?')){stopMeter();state=fresh();draw()}});
  stopMeter();draw()
 },'primary');
 el(host,'p','Save your design before travel. Trip progress stays in this browser. Choose a road at each stop. Extra miles stop at arrival. Follow game mileage reads the active game while traveling. It does not redirect the native wagon.');
 const file=el(host,'input');file.type='file';file.accept='image/png,image/jpeg,image/webp';
 file.onchange=()=>{
  const img=file.files[0];if(!img)return;
  if(img.size>3000000)return showToast('Use an image under 3 MB.');
  const reader=new FileReader();reader.onload=()=>{if(p===a&&/^data:image\/(png|jpeg|webp);base64,/.test(reader.result)){a.map.image=reader.result;mark();render()}};reader.readAsDataURL(img)
 };
 button(host,'Clear background',()=>{a.map.image='';mark();render()})
}
let mapCatalog;
function branchPins(a){
 const m=a.nativeMap??={}, saved=m.towns??{};
 const xs=a.trail.map(t=>t.x),ys=a.trail.map(t=>t.y);
 const scale=(v,list)=>Math.max(...list)===Math.min(...list) ? 0.5 :(v-Math.min(...list))/(Math.max(...list)-Math.min(...list));
 const r=m.region||{left:-560,right:600,top:150,bottom:380};
 m.towns=Object.fromEntries(a.trail.map(t=>{
  const pin=saved[t.id]||{};
  const x=pin.x??(50+100*(r.left+scale(t.x,xs)*(r.right-r.left))/2048);
  const y=pin.y??(50+100*(r.top+scale(t.y,ys)*(r.bottom-r.top))/1336);
  return [t.id,{x:+x,y:+y,marker:pin.marker||'',...(pin.art?{art:pin.art}:{}),...(pin.bend?{bend:pin.bend}:{})}]
 }));
}
// Custom pin picture for one branch town: fitted inside 256 px, transparency kept, stored as RGBA.
// The compiler turns it into a texture, a sprite and a marker row (map-marker.mjs); it overrides Map marker.
function markerUpload(row,pin){
 const label=el(row,'label','Custom marker image · PNG or WebP, up to 256 px');
 const input=el(label,'input');input.type='file';input.accept='image/png,image/webp';
 const show=el(row,'div');show.style.cssText='display:flex;align-items:center;gap:8px';
 if(pin.art){
  const c=document.createElement('canvas');c.width=pin.art.width;c.height=pin.art.height;
  c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(pin.art.pixels),ch=>ch.charCodeAt(0)),pin.art.width,pin.art.height),0,0);
  c.style.cssText='max-width:64px;max-height:64px;background:#e8dcc0;border-radius:6px';show.append(c);
  el(show,'small',pin.art.width+' × '+pin.art.height+' px, replaces Map marker');
  button(show,'Remove image',()=>{delete pin.art;mark();render()})
 }
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  if(file.size>3000000)return showToast('Use an image under 3 MB.');
  try{
   const image=await createImageBitmap(file), k=Math.min(1,256/Math.max(image.width,image.height));
   const width=Math.max(16,Math.round(image.width*k)), height=Math.max(16,Math.round(image.height*k));
   const c=document.createElement('canvas');c.width=width;c.height=height;
   const ctx=c.getContext('2d');ctx.drawImage(image,0,0,width,height);image.close();
   if(!row.isConnected)return;
   const rgba=ctx.getImageData(0,0,width,height).data;let raw='';
   for(let i=0;i<rgba.length;i+=8192)raw+=String.fromCharCode(...rgba.subarray(i,i+8192));
   pin.art={width,height,pixels:btoa(raw)};mark();render()
  }catch{showToast('Could not read the marker image.')}
 }
}
function mapBackground(h,a,box){
 const input=el(el(h,'label','Leg 1 background · PNG, JPEG or WebP, fitted to 1024 × 668'),'input');
 input.type='file';input.accept='image/png,image/jpeg,image/webp';
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=668;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(a.nativeMap.pixels){
  const bytes=Uint8ClampedArray.from(atob(a.nativeMap.pixels),c=>c.charCodeAt(0));
  ctx.putImageData(new ImageData(bytes,1024,668),0,0);
  box.style.backgroundImage='url('+canvas.toDataURL()+')';
  button(h,'Restore game background',()=>{delete a.nativeMap.pixels;mark();render()})
 }else box.style.backgroundImage='url(/api/texture?path=TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_LegS01_Background)';
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  try{
   const image=await createImageBitmap(file);
   ctx.drawImage(image,0,0,1024,668);image.close();
   if(p!==a||!box.isConnected)return;
   const rgba=ctx.getImageData(0,0,1024,668).data;
   let raw='';
   for(let i=0;i<rgba.length;i+=8192)raw+=String.fromCharCode(...rgba.subarray(i,i+8192));
   a.nativeMap.pixels=btoa(raw);mark();render()
  }catch{showToast('Could not read the background image.')}
 }
}
function legBoard(host,a){
 branchPins(a);
 const pins=a.nativeMap.towns;
 const model={...a,map:{},trail:a.trail.map(t=>({...t,...pins[t.id]}))};
 let redraw=()=>{};
 map(host,null,model,t=>{Object.assign(pins[t.id],{x:t.x,y:t.y});redraw()});
 const box=host.firstChild;
 mapBackground(host,a,box);
 const notice=el(host,'p','Loading native map markers…');
 notice.style.color='#ffcf82';
 const ready=info=>{
  if(!host.isConnected)return;
  for(const select of ed.querySelectorAll('select[data-pin]')){
   for(const id of info.markers)select.add(new Option(id.replaceAll('_',' '),id));
   select.value=pins[select.dataset.pin].marker;
  }
  const {w,h}=info.canvas;
  for(const s of info.stock){
   const tag=el(box,'span',s.loc.replace(/([a-z])([A-Z])/g,'$1 $2'));
   tag.style.cssText='position:absolute;pointer-events:none;background:#39291fdf;color:white;font-size:10px;border-radius:5px;padding:3px;transform:translate(-50%,-50%);left:'+(50+s.pos.x*100/w)+'%;top:'+(50+s.pos.y*100/h)+'%';
  }
  const handles=new Map();
  const line=box.querySelector('path');
  redraw=()=>{
   const nodes=model.trail.map((t,i)=>({...info.custom,title:info.custom.TitlePoint,depart:info.custom.WagonDepartPoint,arrive:info.custom.WagonArrivePoint,pos:{x:(t.x-50)*w/100,y:(t.y-50)*h/100},loc:a.trail[i].name,id:t.id}));
   const byId=new Map(nodes.map(t=>[t.id,t]));
   const roads=a.routes.map(r=>[byId.get(r.from),byId.get(r.to)]);
   if(nodes.length)roads.push([info.stock[0],nodes[0]]);
   for(const t of nodes)if(!a.routes.some(r=>r.from===t.id))roads.push([t,info.stock.at(-1)]);
   // Road bends (map-curves.mjs): towns[id].bend is the control point (map percent) of the first road
   // into that town; it fixes the town's curve vector D, shared by every road into it.
   const pct=q=>({x:50+q.x*100/w,y:50+q.y*100/h}), canvasOf=b=>({x:(b.x-50)*w/100,y:(b.y-50)*h/100});
   const ends=([u,v])=>[{x:u.pos.x+u.depart.x+info.half.x,y:u.pos.y+u.depart.y+info.half.y},{x:v.pos.x+v.arrive.x,y:v.pos.y+v.arrive.y}];
   const live=roads.filter(([u,v])=>u&&v), D=new Map();
   for(const road of live){
    const v=road[1];if(!v.id||D.has(v.id))continue;
    const [s,e]=ends(road),bend=pins[v.id].bend;
    D.set(v.id,{road,d:bend?{x:s.x+e.x-2*canvasOf(bend).x,y:s.y+e.y-2*canvasOf(bend).y}:{x:0,y:0}});
   }
   const control=road=>{const [s,e]=ends(road),d=road[1].id&&D.get(road[1].id)?.d||{x:0,y:0};return {s,e,c:{x:(s.x+e.x-d.x)/2,y:(s.y+e.y-d.y)/2}}};
   line.setAttribute('d',live.map(road=>{const {s,e,c}=control(road),[a,q,b]=[s,c,e].map(pct);return 'M'+a.x+' '+a.y+' Q'+q.x+' '+q.y+' '+b.x+' '+b.y}).join(' '));
   // Keep the same element while dragging so pointer capture survives each redraw.
   for(const [id,{road}] of D){
    const knob=handles.get(id)||el(box,'span',null,'bend-handle'),t=road[1];
    handles.set(id,knob);
    knob.title='Drag to bend the road into '+t.loc+'. Double-click to straighten.';
    const q=pct(control(road).c);
    knob.style.cssText='position:absolute;width:12px;height:12px;margin:-6px;border-radius:50%;cursor:move;touch-action:none;border:2px solid #39291f;background:'+(pins[id].bend?'#ffcf82':'#ffffff99')+';left:'+q.x+'%;top:'+q.y+'%';
    knob.onpointerdown=e=>{e.stopPropagation();knob.setPointerCapture(e.pointerId)};
    knob.onclick=e=>e.stopPropagation();
    knob.onpointermove=e=>{
     if(!knob.hasPointerCapture(e.pointerId))return;
     const b=box.getBoundingClientRect();
     pins[id].bend={x:Math.max(0,Math.min(100,100*(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(100,100*(e.clientY-b.top)/b.height))};
     mark();redraw()
    };
    knob.ondblclick=e=>{e.stopPropagation();delete pins[id].bend;mark();redraw()};
   }
   const all=[...nodes,...info.stock],warnings=[];
   nodes.forEach((u,i)=>all.slice(i+1).forEach(v=>{const dx=u.pos.x-v.pos.x,dy=u.pos.y-v.pos.y;
    if(Math.hypot(dx,dy)<175||(Math.abs(dx+u.title.x-v.title.x)<96+8*(u.loc.length+v.loc.length)&&Math.abs(dy+u.title.y-v.title.y)<68))warnings.push(u.loc+' is close to '+v.loc)}));
   notice.textContent=warnings.slice(0,6).join('\n')
  };
  redraw()
 };
 mapCatalog??=fetch('/api/native-map').then(async res=>{const data=await res.json();if(!res.ok)throw Error(data.error);return data});
 mapCatalog.then(ready).catch(e=>{mapCatalog=null;notice.textContent='Map assets unavailable. '+e.message});
}
function branchTools(h,a){
 const box=sheet(h);
 el(box,'h3','Native branch · Oregon Trail, leg 1');
 el(box,'p','Independence → '+(a.trail[0]?.name||'first town')+' → your roads → Fort Kearny. Every town without an outgoing road rejoins the main trail. Each road runs directly between stops.');
 const row=fields(box);
 field(row,a,'entryName','Approach road');
 field(row,a,'entryMiles','Approach miles');
 field(row,a,'exitName','Return road');
 field(row,a,'exitMiles','Return miles');
 el(box,'p','Drag pins to position them on the in-game map. Gold lines show the wagon path. Dark labels mark original stops. Drag a small circle to curve incoming roads to a town. Double-click to straighten them. New towns use Fort Kearny scenery and services. Native shops use stack prices. The branch shares the game database with the original routes. Only one database pack can be active.');
 button(box,'Save draft',()=>save('save'));
 button(box,'Stage native branch',()=>{
  if(staged&&staged!==a.id&&!confirm('Change the staged journey to this branch? Staged native campaigns stay staged and are built with it.'))return;
  save('stage')
 },'primary');
 if(staged===a.id)button(box,'Unstage branch',()=>save('unstage'));
 button(box,'Make a copy',()=>copy(a));
 el(box,'p','Stage, then use Build & Install Mod. Start a new run. Keep this build for its saves. After building, make a copy before removing towns or redirecting roads. Restage after edits.');
}
function storeEditor(h,t){
 const card=sheet(h);
 const store=t.store??={type:'standard',percent:110,stock:[]};
 const row=fields(card);
 field(row,store,'type','Shop selection',[['standard','General store'],['custom','Custom inventory'],['none','No shop']]).onchange=render;
 if(store.type==='none')return;
 field(row,store,'name','Store name').placeholder=t.name+' Store';
 field(row,store,'percent','Price (% of base)');
 if(store.type!=='custom')return;
 const items={Flour:'Flour',Meat:'Meat',ItemAmmo:'Ammunition',ItemCoffee:'Coffee',ItemBait:'Bait',ItemClothes:'Clothes',ItemMedLarge:'Medicine',ItemToolbox:'Toolbox',ItemWheelGrease:'Wheel grease',WagonTongue:'Wagon tongue',WagonWheel:'Wagon wheel',ItemWagonAxle:'Axle'};
 store.stock??=[];
 store.stock.forEach((line,i)=>{
  const r=fields(card);
  field(r,line,'item','Stock item',Object.entries(items));
  field(r,line,'count','Stacks available');
  button(r,'Remove item',()=>{store.stock.splice(i,1);mark();render()});
 });
 button(card,'＋ Stock item',()=>{
  const item=Object.keys(items).find(k=>!store.stock.some(s=>s.item===k));
  if(!item)return showToast('All stock types added.');
  store.stock.push({item,count:3});mark();render()
 })
}
function atlasEditor(host){
 const branch=p.mode==="branch",independent=branch||p.mode==="independent",road=()=>independent?{id:uid(),miles:10}:{};
 const a=p,h=el(host,'section',null,'builder-section');
 a.geometry??={};
 field(fields(h),a,'title','Trail name');
 if(branch)branchTools(h,a);else if(independent)independentTools(h,a);else el(h,'p','Place towns in travel order. The first uses Independence. Town IDs belong to this project. Native names replace English labels across the game. The game controls mileage, activities and forks. The overview is a sketch. Edit the playable roads below.');
 const board=el(h,'div');
 if(branch)legBoard(board,a);else map(board,null,a,()=>{});
 const add=(x,y)=>{
  const prev=a.trail.at(-1),id=uid();
  if(branch)a.nativeMap.towns[id]={x,y,marker:'Leg1_AlcoveSprings'};
  a.trail.push({id,name:'Town '+(a.trail.length+1),x,y});
  if(prev)a.routes.push({...road(),from:prev.id,to:id});
  mark();render()
 };
 board.firstChild.style.cursor='crosshair';
 board.firstChild.onclick=e=>{
  if(e.target.closest('button'))return;
  const b=board.firstChild.getBoundingClientRect();
  add(Math.max(9,Math.min(91,(e.clientX-b.left)*100/b.width)),Math.max(9,Math.min(91,(e.clientY-b.top)*100/b.height)))
 };
 button(h,'＋ Town',()=>branch?add(74-(a.trail.length%3)*22,[29,80,13][Math.floor(a.trail.length/3)%3]):add(86-(a.trail.length%5)*18,28+(Math.floor(a.trail.length/5)%3)*22));
 el(h,'p','Click the map to add a town and connect it to the last one. Drag to reposition.');
 a.trail.forEach((t,i)=>{
  const row=fields(h);
  const nameInput=field(row,t,'name',i===0?'1 · Departure':'Town '+(i+1));if(!independent)nameInput.onchange=render;
  if(branch&&i===0){const sync=nameInput.oninput;nameInput.oninput=()=>{sync();h.querySelector('.sheet p').textContent='Independence → '+t.name+' → your roads → Fort Kearny. Every town without an outgoing road rejoins the main trail. Each road runs directly between stops.'}}
  if(branch){const pin=a.nativeMap.towns[t.id];const select=field(row,pin,'marker','Map marker',[['','Fort Kearny (default)']]);select.dataset.pin=t.id;markerUpload(row,pin);field(row,t,'arrival','Town description','long');storeEditor(h,t)}else if(independent){
   field(row,t,'arrival','Arrival text');
   field(row,t,'shopItem','Shop goods',[['','No shop'],['Flour','Flour'],['ItemCoffee','Coffee'],['ItemAmmo','Ammunition'],['ItemToolbox','Toolbox'],['ItemClothes','Clothes']]);
   field(row,t,'price','Price in dollars');
  }
  const id=el(row,'small','ID '+t.id);id.style.overflowWrap='anywhere';
  button(row,'Remove town',()=>{a.trail.splice(i,1);a.routes=a.routes.filter(e=>e.from!==t.id&&e.to!==t.id);mark();render()})
 });
 const options=choices(a.trail,'').slice(1);
 if(options.length>=2)button(h,'＋ Connection',()=>{a.routes.push({...road(),from:a.trail[0].id,to:a.trail.at(-1).id});mark();render()});
 a.routes.forEach((e,i)=>{
  const row=fields(h);
  field(row,e,'from','From',options).onchange=render;
  field(row,e,'to','To',options).onchange=render;
  if(independent){field(row,e,'miles','Road miles');el(row,'small','ID '+e.id).style.overflowWrap='anywhere'}
  field(row,e,'road',independent?'Road name':'Optional route ID').onchange=render;
  button(row,'Remove connection',()=>{a.routes.splice(i,1);mark();render()});
 });
 if(independent)return;
 button(h,'Save & stage for build',()=>save('stage'),'primary');
 if(staged)button(h,'Unstage journey',()=>save('unstage'));
 button(h,'Make a copy',()=>copy(a));
 const result=sheet(h);
 if(!a.routes.length)return void el(result,'p','Add two towns to see the first playable road.');
 el(result,'p','Checking roads…');
 fetch('/api/atlas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)}).then(r=>r.json()).then(data=>{
  if(!result.isConnected)return;
  result.replaceChildren();
  if(data.error)return void el(result,'p',data.error);
  el(result,'h3','Playable roads');
  el(result,'p',data.towns.map(t=>t.name+' → '+t.gameId).join('\n'));
  for(const warning of data.warnings)el(result,'p',warning);
  const sel=el(result,'select'),view=el(result,'div');
  data.legs.forEach((l,i)=>sel.add(new Option(l.road+' · '+l.trail.find(x=>x.id==='Node_LocStart').name+' → '+l.trail.find(x=>x.id==='Node_LocEnd').name+' · '+l.miles+' mi',i)));
  function show(){
   const leg=data.legs[sel.selectedIndex];view.replaceChildren();
   el(view,'p','Drag native stops to change this layout. Shared by '+leg.shared.join(', '));
   const points=a.geometry[leg.layout]||{};
   const trail=leg.trail.map(l=>({...l,...points[l.id]}));
   map(view,null,{mode:'native',map:{},trail,routes:leg.routes},l=>{
    a.geometry[leg.layout]??={};a.geometry[leg.layout][l.id]={x:l.x,y:l.y};
   });
   button(view,'Restore original positions',()=>{delete a.geometry[leg.layout];mark();render()})
  }
  sel.onchange=show;show()
 }).catch(e=>{result.textContent=e.message})
}


function nativeEditor(h){
 el(h,'p','Move the actual wagon stops on a game layout. The game keeps the original forks, distances, activities and destination services. Shared layouts change on every listed road. English endpoint names apply wherever those locations appear.');
 const select=el(h,'select');
 const owner=p;
 select.add(new Option('Select a game road',''));
 fetch('/api/route-templates').then(r=>r.json()).then(ts=>{
  for(const t of ts)for(const road of t.details||[]){
   if(!t.positions||t.links.flat().some(k=>!t.positions[k]))continue;
   const opt=new Option(road.id+' · '+road.Start+' → '+road.End+' · '+t.id,road.id+'#'+t.id);
   opt.info={t,road};select.add(opt);
   if(owner===p&&p.mode==='native'&&road.id===p.road&&t.id===p.layout&&h.isConnected)placeEditor(h,road.activities)
  }
 }).catch(()=>showToast('Could not load native layouts'));
 button(h,'Create native road',()=>{
  const info=select.selectedOptions[0]?.info;if(!info)return showToast('Select a road');
  const {t,road}=info;
  const names=['Node_LocStart',...Object.keys(t.positions).filter(n=>!n.startsWith('Node_Loc')).sort(),'Node_LocEnd'];
  const trail=names.map(n=>({id:n,nativeNode:n,name:n==='Node_LocStart'?road.Start:n==='Node_LocEnd'?road.End:n,x:t.positions[n].x,y:t.positions[n].y}));
  const a=normalize({id:uid(),title:road.Start+' to '+road.End,mode:'native',layout:t.id,road:road.id,description:'Shared layout · '+t.roads.join(', ')+' · '+road.Distance+' miles on '+road.id,start:road.Start,destination:road.End,trail,scenes:[],story:[],routes:t.links.map(([from,to])=>({from,to}))});
  projects.unshift(a);p=a;dirty.add(a);render()
 });
 if(p.mode!=='native')return;
 el(h,'p',p.road+' · '+p.layout+'\n'+p.description);
 const row=fields(h);
 for(const l of p.trail.filter(l=>l.nativeNode?.startsWith('Node_Loc'))){
  const k=l.nativeNode==='Node_LocStart'?'start':'destination';
  field(row,l,'name',k==='start'?'Departure':'Arrival').onchange=()=>{p[k]=l.name;render()}
 }
 map(h);
 button(h,'Save & stage for build',()=>save('stage'),'primary');
 if(staged)button(h,'Unstage journey',()=>save('unstage'));
}
function roads(host){
 el(host,'p','Start at stop 1. Draw one-way roads with up to four exits per stop. A stop with no exits ends the journey. Edit names, encounters and positions in Trail. In game, road choices run as daily events. Miles describe each road and do not move the native wagon.');
 const project=p;
 const picker=el(host,'select');
 picker.add(new Option('Choose a game layout',''));
 fetch('/api/route-templates').then(r=>r.json()).then(data=>{
  for(const t of data){
   const opt=new Option(t.id+' · '+t.links.length+' roads',t.id);
   opt.template=t;picker.add(opt)
  }
 }).catch(()=>showToast('Game layouts unavailable'));
 button(host,'Create new journey from layout',()=>{
  const t=picker.selectedOptions[0]?.template;
  if(!t)return showToast('Choose a layout first');
  const names=[...new Set(t.links.flat())].filter(x=>!['Node_LocStart','Node_LocEnd'].includes(x)).sort();
  names.unshift('Node_LocStart');names.push('Node_LocEnd');
  const groups=[...new Set(names.map(n=>n.replace(/[abc]$/,'')))];
  const stops=names.map((n,i)=>{
   const g=n.replace(/[abc]$/,''),siblings=names.filter(x=>x.replace(/[abc]$/,'')===g);
   return {id:uid(),nativeNode:n,name:i===0?project.start:i===names.length-1?project.destination:'Stop '+i,
    x:90-80*groups.indexOf(g)/(groups.length-1),y:100*(1+siblings.indexOf(n))/(siblings.length+1)}
  });
  const a=normalize({id:uid(),title:t.id,start:project.start,destination:project.destination,
   description:'Based on '+t.visual+' · '+t.roads.join(', '),mode:'routes',trail:stops,story:[],scenes:[],
   routes:t.links.map(([x,y])=>({from:stops[names.indexOf(x)].id,to:stops[names.indexOf(y)].id,miles:10}))});
  projects.unshift(a);dirty.add(a);p=a;history=[];current=null;render()
 });
 if(p.trail.length<2)return void el(host,'p','Add two stops in Trail or choose a layout above.');
 if(p.mode!=='routes')button(host,'Use road choices for playback',()=>{p.mode='routes';mark();render()});
 map(host);
 button(host,'＋ Road',()=>{p.routes.push({from:p.trail[0].id,to:p.trail[1].id,miles:10});mark();render()});
 const opts=choices(p.trail,'').slice(1);
 p.routes.forEach((e,i)=>{
  const row=fields(sheet(host));
  field(row,e,'from','From',opts).onchange=render;field(row,e,'to','To',opts).onchange=render;
  field(row,e,'miles','Miles');field(row,e,'label','Choice text (optional)');
  button(row,'Remove road',()=>{p.routes.splice(i,1);mark();render()})
 })
}
function playable(){
 if(p.mode==='routes')return routeScenes(p);
 if(p.mode!=='trail')return p.scenes;
 return p.trail.map((l,i)=>({id:l.id,stop:l.id,title:l.terrain||'On the trail',setup:l.choice||'You reach '+l.name+'.',options:p.trail[i+1]?[{label:'Continue toward '+p.trail[i+1].name,to:p.trail[i+1].id,morale:0}]:[]}))
}
function render(){
 stopMeter();stopMeter=()=>{};
 for(const e of [ed.parentElement,ed.parentElement.parentElement])e.classList.remove('sb-wide');
 list.replaceChildren();ed.replaceChildren();
 button(list,'＋ Native branch',()=>{create();Object.assign(p,{mode:'branch',title:'New native branch',entryName:'Camp approach',exitName:'Fort approach',entryMiles:10,exitMiles:10});render()},'primary');
 button(list,'＋ Native campaign',()=>{create();Object.assign(p,campaignEditor.starter(uid));render()},'primary');
 button(list,'＋ Story from a script',()=>{importing=true;render()},'primary');
 button(list,'＋ Independent trail',()=>{create();p.mode='independent';p.title='New independent trail';render()});
 button(list,'＋ Build a trail',()=>{create();p.mode='atlas';p.geometry={};p.title='New trail';render()});
 button(list,'＋ Playable example',()=>create(true));
 projects.forEach(a=>button(list,(a.id===staged||stagedCampaigns.includes(a.id)?'◆ ':'')+a.title+(dirty.has(a)?' •':''),()=>open(a),'journey-project'+(a===p?' active':'')));
 if(importing)return storyImport(ed,{done:addImported,cancel:()=>{importing=false;render()}});
 if(!p)return;
 $j('saveJourneyBtn').textContent=dirty.has(p)?'Save Journey •':'Save Journey';
 el(ed,'h3',p.title);
 if(p.mode==='campaign')return campaignEditor(ed,{p,el,button,field,fields,sheet,mark,render,save,copy,storeEditor,markerUpload,uid,staged:()=>staged,campaigns:()=>stagedCampaigns,projects:()=>projects,current:()=>p,toast:showToast,before:()=>savedCopies.has(p.id)?{project:JSON.parse(savedCopies.get(p.id)),label:'last save'}:null});
 if(['independent','atlas','branch'].includes(p.mode))return atlasEditor(ed);
 for(const t of (p.mode==='native'?['Native']:['Overview','Story map','Acts','Trail','Roads','Native','Scenes','Preview']))button(ed,t,()=>{tab=t;current=null;history=[];render()},tab===t?'primary':'');
 const h=el(ed,'section',null,'builder-section');
 if(tab==='Story map')return storyBoard(h,{p,uid,mark,render,toast:showToast,goTab:t=>{tab=t;render()},before:()=>{
  if(stagedJourney?.id===p.id)return {project:normalize(structuredClone(stagedJourney)),label:'staged build'};
  return savedCopies.has(p.id)?{project:JSON.parse(savedCopies.get(p.id)),label:'last save'}:null;
 }});
 if(tab==='Native'||p.mode==='native'){tab='Native';return nativeEditor(h)}
 if(tab==='Roads')return roads(h);
 if(tab==='Overview'){
 const f=fields(h);
 for(const [k,t] of [['title','Journey title'],['start','Departure'],['destination','Destination'],['description','Premise']])field(f,p,k,t,k==='description'?'long':null);
 el(h,'p',p.story.length+' acts  ·  '+p.trail.length+' stops  ·  '+p.scenes.length+' scenes');
 field(f,p,'mode','In-game playback',[['routes','Oregon Trail · road choices'],['daily','Daily scenes · except Winter Migration'],['trail','Oregon Trail · travel stops in order'],['miles','Oregon Trail · branching scenes by mileage']]).onchange=render;
 el(h,'p','Daily plays your Scenes in order of choices. Travel stops uses Trail entries and their encounter text instead. Branching uses Scenes and waits for the linked stop’s mileage. Unlinked scenes are available immediately. Start a standard Oregon Trail run for either mileage mode. Stops appear on the next eligible morning, at most one per day. Leave room before Oregon City. Roads, forks and native icons follow the original game.');
 el(h,'p','Staged for this profile · '+(projects.find(a=>a.id===staged)?.title||'None')+(stagedCampaigns.length?'\nNative campaigns built with it · '+stagedCampaigns.map(id=>projects.find(a=>a.id===id)?.title||id).join(', '):'')+'\nStage again after edits. Build & Launch uses the last staged copy. Use a fresh run for each campaign. Custom daily events are disabled in Winter Migration to keep its progress separate. Older campaign saves do not migrate.');
 button(h,'Save & stage for build',()=>save('stage'),'primary');
 if(staged)button(h,'Unstage journey',()=>save('unstage'));
 button(h,'Make a copy',()=>copy(p));
 return
 }
 if(tab==='Preview'){
 const scenes=playable(),s=scenes.find(x=>x.id===current)||scenes[0];
 if(!s)return void el(h,'p','Add a scene to begin.');
 const card=el(h,'div',null,'reading');
 if(p.trail.length)map(card,s.stop);
 if(['trail','miles'].includes(p.mode)&&s.stop)el(card,'p','Earliest mile '+p.trail.slice(0,p.trail.findIndex(l=>l.id===s.stop)+1).reduce((n,l)=>n+Number(l.distance||0),0));
 el(card,'p','Turn '+(history.length+1)+' · '+(p.trail.find(l=>l.id===s.stop)?.name||s.location||p.start)+' · Morale change '+history.reduce((n,x)=>n+x.morale,0));
 if(current==='end')el(card,'h2','The end');
 else{
 el(card,'h2',s.title);el(card,'p',s.setup);
 if(!s.options.length)el(card,'p','The end');
 // A choice with a chance offers both ways it can turn out.
 s.options.forEach(o=>{const ways=sceneRules.outcomes(o);ways.forEach((w,i)=>button(card,o.label+(ways.length<2?'':i?' · it does not work':' · it works'),()=>{history.push({id:s.id,morale:w.morale});current=w.to||'end';render()}));const does=sceneRules.choiceText(o,p.facts,sceneRules.partyOf(p));if(does)el(card,'p',does)})
 }
 if(history.length)button(card,'Back',()=>{current=history.pop().id;render()});
 button(card,'Restart',()=>{history=[];current=null;render()});return
 }
 const arr=tab==='Acts'?p.story:tab==='Trail'?p.trail:p.scenes;
 if(tab==='Trail'){
 el(h,'p',p.start+' → '+p.destination+' · '+arr.reduce((n,l)=>n+(parseFloat(l.distance)||0),0)+' miles. Drag pins to move them. Reorder stops below.');
 const settings=fields(h);
 field(settings,p.map,'slot','Replace map background in game',[['','Studio only'],['Global','Oregon · global map'],...[1,2,3,4,5].map(i=>['LegS0'+i,'Oregon · leg '+i])]).onchange=render;
 field(settings,p.map,'lines','Artwork',[['on','Draw route and labels'],['off','Background only']]);
 if(p.map.slot){
 el(h,'p','This slot replaces any other edit to the same background during build. Leave the image blank to draw on the original map.');
 button(h,'Preview game artwork',async()=>{try{const canvas=await artwork(p);canvas.style.width='100%';h.querySelector('canvas')?.remove();settings.after(canvas)}catch(e){showToast(e.message)}});
 }
 const file=el(h,'input');file.type='file';file.accept='image/png,image/jpeg,image/webp';
 file.onchange=()=>{const img=file.files[0];if(!img)return;if(img.size>5000000)return showToast('Choose an image under 5 MB');const a=p,reader=new FileReader();reader.onload=()=>{a.map.image=reader.result;dirty.add(a);render()};reader.readAsDataURL(img)};
 if(p.map.image)button(h,'Clear background',()=>{p.map.image='';mark();render()});
 map(h)
 }
 if(tab==='Scenes'&&arr.length){
 const outline=el(h,'details');el(outline,'summary','Branch outline · jump to a scene');
 arr.forEach((s,i)=>{
 const row=el(outline,'div');button(row,(i+1)+' · '+s.title,()=>h.querySelectorAll('.sheet')[i].scrollIntoView({block:'center'}));
 el(row,'span',s.options.map(o=>o.label+' → '+(o.to?arr.find(x=>x.id===o.to)?.title||'Missing':'End')).join('  /  ')||' → End')
 });
 }
 if(tab==='Scenes')el(h,'p','First scene opens the journey. Link up to four choices per scene. Morale affects the first living traveler. Money, items, luck and requirements are set in the Story map tab.');
 arr.forEach((r,i)=>{
 const card=sheet(h);el(card,'strong',(i+1)+' · '+(r.title||r.name||tab)+'  ');controls(card,arr,r,i);
 const f=fields(card);
 if(tab==='Acts'){
 field(f,r,'title','Act title');field(f,r,'trigger','When it happens (notes)');field(f,r,'summary','What this act is about (notes)','long');
 button(card,'Create scene in this act',()=>{p.scenes.push({id:uid(),title:r.title,setup:r.summary,beat:r.id,options:[]});tab='Story map';mark();render()});
 }else if(tab==='Trail'){
 field(f,r,'name','Stop');field(f,r,'terrain','Terrain');field(f,r,'distance','Miles to stop');field(f,r,'choice','Hazard or decision','long');
 button(card,'Create encounter here',()=>{p.scenes.push({id:uid(),title:r.name,setup:r.choice,stop:r.id,options:[]});tab='Scenes';mark();render()});
 }else{
 field(f,r,'title','Scene title');field(f,r,'beat','Act',choices(p.story,'Not in an act'));field(f,r,'stop','Map location',choices(p.trail,'Custom location'));
 if(!r.stop)field(f,r,'location','Custom location');
 field(f,r,'setup','Narration and dialogue','long');
 r.options.forEach((o,j)=>{
 const row=fields(card);field(row,o,'label','Choice '+(j+1));field(row,o,'to','Next morning',choices(p.scenes,'End journey'));field(row,o,'morale','Morale',[-2,-1,0,1,2].map(n=>[n,n]));
 button(row,'Remove choice',()=>{r.options.splice(j,1);mark();render()})
 });
 if(r.options.length<4)button(card,'＋ Choice',()=>{r.options.push({label:'Continue',to:arr[i+1]?.id||'',morale:0});mark();render()})
 }
 });
 button(h,'＋ Add '+({Trail:'stop',Scenes:'scene',Acts:'act'}[tab]),()=>{
 arr.push({id:uid(),...(tab==='Trail'?{name:'New stop',x:15+arr.length%6*14,y:35+arr.length%3*15}:{title:'Untitled',options:[]})});mark();render();ed.lastElementChild.lastElementChild.scrollIntoView({block:'nearest'})
 },'primary')
}
// A campaign read from a script: a project of its own, not saved until the owner saves it.
function addImported(a){
 const title=a.title;a.id=uid();
 for(let n=2;projects.some(x=>x.title===a.title);n++)a.title=title+' ('+n+')';
 projects.unshift(normalize(a));dirty.add(a);open(a);$j('journeyPanel').scrollTop=0;
 showToast(a.title+' is ready. Press Save Journey to keep it.')
}
function copy(a){const b=normalize(structuredClone(a));b.id=uid();b.title+=' (copy)';projects.unshift(b);dirty.add(b);open(b)}
async function save(action){
 if(!p)return;
 try{
 const a=p,oldProfile=profile,body=JSON.stringify({...a,profile,action});
 let payload=body;
 if(action==='stage'&&a.map.slot){
 const canvas=await artwork(JSON.parse(body));
 const bytes=canvas.getContext('2d').getImageData(0,0,1024,668).data;
 let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 payload=JSON.stringify({...JSON.parse(body),pixels:btoa(binary)});
 }
 const res=await fetch('/api/studio-projects',{method:'POST',headers:{'Content-Type':'application/json'},body:payload});
 const data=await res.json();if(!res.ok)throw Error(data.error);
 if(profile!==oldProfile)return;
 if(action!=='unstage'&&body===JSON.stringify({...a,profile,action})){dirty.delete(a);savedCopies.set(a.id,JSON.stringify(a))}
 if(action==='stage'&&a.mode!=='campaign')stagedJourney=JSON.parse(body);else if(action==='unstage'&&stagedJourney?.id===a.id)stagedJourney=null;
 // The server answers with what is staged now: the main journey and the campaigns staged with it.
 if('staged' in data){staged=data.staged;stagedCampaigns=data.campaigns||[]}
 else if(action==='unstage')staged=null;else if(action==='stage')staged=a.id;
 const what=a.mode==='campaign'?'Campaign':'Journey';
 render();await loadConfig();showToast(action==='stage'?what+' staged':action==='unstage'?what+' unstaged':'Journey saved')
 }catch(e){showToast(e.message)}
}
$j('newJourneyBtn').onclick=()=>create();
$j('saveJourneyBtn').onclick=()=>save('save');
$j('exportJourneyBtn').onclick=()=>{
 if(!p)return;
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));link.download=p.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
};
$j('importJourneyBtn').onclick=()=>$j('importJourneyInput').click();
$j('importJourneyInput').onchange=async e=>{
 try{const file=e.target.files[0];if(file)copy(JSON.parse(await file.text()))}catch(err){showToast(err.message)}finally{e.target.value=''}
};
window.addEventListener('beforeunload',e=>{if(dirty.size){e.preventDefault();e.returnValue=''}});
const sessions=new Map();
return async function(){
 try{
 if(profile===config.activeProfile&&p)return render();
 if(profile)sessions.set(profile,{projects,p,tab,current,history});
 const data=await (await fetch('/api/studio-projects')).json();
 if(data.profile!==config.activeProfile)throw Error('Refresh to load the current profile.');
 profile=data.profile;staged=data.staged;stagedCampaigns=data.campaigns||[];stagedJourney=data.stagedJourney||null;
 if(!sessions.has(profile))for(const a of data.projects)savedCopies.set(a.id,JSON.stringify(normalize(structuredClone(a))));
 const old=sessions.get(profile);projects=old?.projects||data.projects.map(normalize);
 if(old){({p,tab,current,history}=old);render()}else if(projects.length)open(projects[0]);else{create();dirty.delete(p);render()}
 }catch(e){showToast(e.message)}
}
})();
