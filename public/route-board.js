// Journey flow for native campaigns: the visual overview at the top of the campaign editor.
// Legs are columns (Leg 1 starts at the starting town; each later leg starts where the one before
// it ends, as legMembers() in campaign-editor.js and campaignLegs() in native-campaign.mjs find
// them), towns are cards laid out by road distance from the leg start, roads are arrows labelled
// with their miles. Towns no leg reaches sit in a last column.
//  - Drag a town's dot onto another town to add a road, or onto empty space in a leg to add a new
//    town with a road to it.
//  - Click a town, a road label or a leg title to edit it beside the board.
// Positions are automatic; pins on the real leg maps are placed in the "Legs and maps" section.
// Every change goes through the editor's mark() and render(), so the campaign check reruns.
// campaignEditor calls routeBoard(host, ui) with its project, helpers and legMembers().
const routeBoard=(()=>{
// GAP_X leaves room for a road label ("12 mi · River Road") between columns.
const W=214,GAP_X=136,GAP_Y=18,HEAD=70,PAD=22,MIN_LANE=270;
const COLORS=['#d98a36','#5ea3f8','#4caf73','#b589ff','#e0c341','#ef6f6c','#45c4c0','#c9a27a'];
const state={sel:null,scroll:new Map()};
const css=document.createElement('style');css.textContent=`
.rb-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:12px;align-items:start;margin-top:8px}
@media(max-width:1180px){.rb-wrap{grid-template-columns:1fr}}
.rb-wrap .sb-scroll{height:auto;min-height:300px;max-height:560px}
.rb-lane-bg{position:absolute;right:8px;top:6px;width:64px;height:42px;border-radius:5px;background:center/cover;opacity:.85;border:1px solid #3a3226}
.rb-label{position:absolute;transform:translate(-50%,-50%);padding:2px 8px;border-radius:99px;background:#2a251e;border:1px solid #6b5a40;font-size:11px;white-space:nowrap;cursor:pointer;z-index:3;color:var(--text)}
.rb-label:hover{border-color:var(--accent)}
.rb-label.sel{background:var(--accent);color:#1b1206;border-color:var(--accent)}
.rb-town .sb-text{max-height:2.9em}
.rb-shop{padding:0 10px 7px;font-size:11px;color:#9be3b4}
.rb-port{position:absolute;right:-9px;top:15px;width:16px;height:16px;border-radius:50%;background:#d98a36;border:3px solid #14120f;box-sizing:border-box;cursor:crosshair;touch-action:none}
.rb-port:hover{transform:scale(1.25)}
.rb-tag-finish{background:#e0c341}.rb-tag-end{background:#45c4c0}.rb-tag-store{background:#9be3b4}
`;document.head.append(css);
const h=(parent,tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e};
const btn=(parent,text,fn,cls)=>{const b=h(parent,'button',cls,text);b.type='button';b.onclick=fn;return b};
const svgNS='http://www.w3.org/2000/svg';

return function routeBoard(host,ui){
 const {p:a,uid,mark,render}=ui,c=a.campaign,towns=a.trail;
 if(state.sel&&state.sel.pid!==a.id)state.sel=null;
 const sel=state.sel;
 const legs=ui.legMembers(a);
 const town=id=>towns.find(t=>t.id===id);
 const name=id=>town(id)?.name||'(missing town)';
 const commit=(next)=>{state.sel=next===undefined?state.sel:next&&{pid:a.id,...next};mark();render()};
 const color=i=>i<a.legs.length?COLORS[i%COLORS.length]:'#6f675b';

 // Lane of each town: the first leg that reaches it (a leg's end is drawn in that leg, not the next).
 const lane=new Map();legs.forEach((l,i)=>l.members.forEach(id=>{if(!lane.has(id))lane.set(id,i)}));
 // Column: road distance from the leg start (a later leg's start sits in the leg before).
 const col=new Map();
 legs.forEach((l,i)=>{
  const dist=new Map([[l.start,0]]),queue=[l.start];
  while(queue.length){const x=queue.shift();for(const r of l.roads)if(r.from===x&&!dist.has(r.to)){dist.set(r.to,dist.get(x)+1);queue.push(r.to)}}
  for(const id of l.members)if(lane.get(id)===i&&!col.has(id))col.set(id,Math.max(0,dist.get(id)-(i>0?1:0)));
 });
 const lanes=[...a.legs.map((leg,i)=>({i,leg})),{i:a.legs.length,leg:null}].map(l=>({...l,towns:towns.filter(t=>(lane.has(t.id)?lane.get(t.id):a.legs.length)===l.i)}));
 for(const t of lanes.at(-1).towns)col.set(t.id,0);
 let x=0;
 for(const l of lanes){l.cols=Math.max(1,...l.towns.map(t=>col.get(t.id)+1));l.x=x;l.w=Math.max(MIN_LANE,PAD+l.cols*(W+GAP_X)+40);x+=l.w}

 const wrap=h(host,'div','rb-wrap');
 const scroller=h(wrap,'div','sb-scroll');scroller.tabIndex=0;
 const sizer=h(scroller,'div','sb-sizer'),board=h(sizer,'div','sb-board');
 h(scroller,'div','sb-hint','Drag a town’s orange dot to another town to add a road · drop it on empty space to add a town');
 const insp=h(wrap,'aside','sb-insp');
 const saved=state.scroll.get(a.id);scroller.onscroll=()=>state.scroll.set(a.id,[scroller.scrollLeft,scroller.scrollTop]);

 for(const l of lanes){
  const e=h(board,'div','sb-lane'+(l.i%2?' alt':''));e.dataset.i=l.i;
  Object.assign(e.style,{left:l.x+'px',width:l.w+'px'});e.style.setProperty('--act',color(l.i));
  const head=h(e,'div','sb-lane-head');
  if(l.leg){
   head.dataset.id=l.leg.id;
   h(head,'small',null,'Leg '+(l.i+1)+' · '+name(legs[l.i].start)+' → '+name(l.leg.end));
   h(head,'b',null,l.leg.name||'Leg '+(l.i+1));
   const bg=h(head,'div','rb-lane-bg');bg.style.backgroundImage=l.leg.map?.pixels?'none':'url(/api/texture?path=TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_'+(l.leg.map?.base||'LegS01')+'_Background)';
   head.style.paddingRight='80px';
   head.classList.toggle('sel',sel?.kind==='leg'&&sel.id===l.leg.id);
   head.onclick=()=>{state.sel={pid:a.id,kind:'leg',id:l.leg.id};render()};
  }else{h(head,'small',null,'Not on the route');h(head,'b',null,l.towns.length?l.towns.length+' town'+(l.towns.length>1?'s':'')+' no leg reaches':'Drop here for a new town')}
 }
 const edges=document.createElementNS(svgNS,'svg');edges.setAttribute('class','sb-edges');board.append(edges);
 edges.innerHTML='<defs><marker id="rb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c9b48f"/></marker><marker id="rb-arrow-hot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d98a36"/></marker></defs>';
 const cards=new Map();
 const ends=new Set(a.legs.slice(0,-1).map(l=>l.end));
 for(const l of lanes){
  const order=legs[l.i]?.members||[];
  for(const t of [...l.towns].sort((p,q)=>col.get(p.id)-col.get(q.id)||order.indexOf(p.id)-order.indexOf(q.id))){
   const n=h(board,'div','sb-node rb-town'+(sel?.kind==='town'&&sel.id===t.id?' sel':'')+(l.leg?'':' bad'));n.dataset.id=t.id;
   n.style.width=W+'px';n.style.setProperty('--act',color(l.i));
   h(n,'div','sb-in');
   const head=h(n,'div','sb-head');head.style.cursor='pointer';h(head,'span',null,t.name||'Unnamed town');
   if(t.id===c.start)h(head,'b','sb-tag start','Start');
   if(t.id===c.finish)h(head,'b','sb-tag rb-tag-finish','Finish');
   if(ends.has(t.id))h(head,'b','sb-tag rb-tag-end','Leg end');
   h(n,'div','sb-text'+(t.arrival?.trim()?'':' empty'),t.arrival?.trim()||'No arrival text');
   const shop=t.store?.type&&t.store.type!=='none';
   h(n,'div','rb-shop',(t.id===c.store?'Starting store · ':'')+(shop?'Shop · '+(t.store.percent??100)+'% prices':'No shop')).style.color=shop?'':'var(--muted)';
   h(n,'i','rb-port').title='Drag to another town to add a road';
   cards.set(t.id,{n,lane:l,col:col.get(t.id)});
  }
 }
 // Stack each column with the cards' real heights.
 const next=new Map();let bottom=0;
 for(const {n,lane:l,col:k} of cards.values()){
  const key=l.i+':'+k,y=next.get(key)||HEAD+PAD;
  n.style.left=l.x+PAD+k*(W+GAP_X)+'px';n.style.top=y+'px';next.set(key,y+n.offsetHeight+GAP_Y);bottom=Math.max(bottom,y+n.offsetHeight);
 }
 const width=x,height=Math.max(300,bottom+90);
 board.style.width=width+'px';board.style.height=height+'px';sizer.style.width=width+'px';sizer.style.height=height+'px';
 for(const e of board.querySelectorAll('.sb-lane'))e.style.height=height+'px';
 edges.setAttribute('width',width);edges.setAttribute('height',height);

 const at=e=>{let x=0,y=0;for(let n=e;n&&n!==board;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}return {x,y}};
 const curve=(p,q)=>{const d=Math.max(50,Math.abs(q.x-p.x)/2);return [p,{x:p.x+d,y:p.y},{x:q.x-d,y:q.y},q]};
 const pathOf=([p,c1,c2,q])=>'M'+p.x+' '+p.y+'C'+c1.x+' '+c1.y+' '+c2.x+' '+c2.y+' '+q.x+' '+q.y;
 const mid=([p,c1,c2,q])=>({x:(p.x+3*c1.x+3*c2.x+q.x)/8,y:(p.y+3*c1.y+3*c2.y+q.y)/8});
 for(const r of a.routes){
  const from=cards.get(r.from),to=cards.get(r.to);if(!from||!to)continue;
  const p=at(from.n.querySelector('.rb-port'));p.x+=8;p.y+=8;
  const q=at(to.n.querySelector('.sb-in'));q.x+=1;q.y+=7;
  const pts=curve(p,q),hot=sel?.kind==='road'&&sel.id===r.id||sel?.kind==='town'&&(sel.id===r.from||sel.id===r.to);
  const path=document.createElementNS(svgNS,'path');path.setAttribute('d',pathOf(pts));
  path.setAttribute('stroke',hot?'#d98a36':'#c9b48f');path.setAttribute('marker-end','url(#rb-arrow'+(hot?'-hot':'')+')');if(hot)path.setAttribute('class','hot');
  edges.append(path);
  const m=mid(pts),label=h(board,'div','rb-label'+(sel?.kind==='road'&&sel.id===r.id?' sel':''),(r.miles||'?')+' mi'+(r.road?' · '+r.road:''));
  label.style.left=m.x+'px';label.style.top=m.y+'px';label.dataset.road=r.id;label.title='Click to edit this road';
 }

 // ---- pointer ----------------------------------------------------------------------------------
 const toBoard=e=>{const r=board.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
 const laneAt=px=>lanes.find(l=>px>=l.x&&px<l.x+l.w)||lanes.at(-1);
 const under=(e,s)=>{for(const el of document.elementsFromPoint(e.clientX,e.clientY)){const m=el.closest(s);if(m)return m}return null};
 function drag(e,onMove,onUp){
  const id=e.pointerId;e.preventDefault();
  const mv=m=>{if(m.pointerId===id)onMove(m)},up=u=>{if(u.pointerId!==id)return;removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);onUp(u)};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
 }
 board.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const port=e.target.closest('.rb-port'),card=e.target.closest('.sb-node'),label=e.target.closest('.rb-label');
  if(port)return connect(e,card.dataset.id,port);
  if(label){state.sel={pid:a.id,kind:'road',id:label.dataset.road};return render()}
  if(card){state.sel={pid:a.id,kind:'town',id:card.dataset.id};return render()}
  if(e.target.closest('.sb-lane-head'))return;
  const sx=e.clientX,sy=e.clientY,l0=scroller.scrollLeft,t0=scroller.scrollTop;let moved=false;
  drag(e,m=>{moved=true;scroller.scrollLeft=l0-(m.clientX-sx);scroller.scrollTop=t0-(m.clientY-sy)},()=>{if(!moved&&state.sel){state.sel=null;render()}});
 });
 function connect(e,from,port){
  const p=at(port);p.x+=8;p.y+=8;
  const temp=document.createElementNS(svgNS,'path');temp.setAttribute('stroke','#d98a36');temp.setAttribute('stroke-dasharray','6 4');temp.setAttribute('class','hot');edges.append(temp);
  let over=null;
  drag(e,m=>{
   temp.setAttribute('d',pathOf(curve(p,toBoard(m))));
   const t=under(m,'.sb-node');if(t!==over){over?.classList.remove('drop');over=t;t?.classList.add('drop')}
  },u=>{
   temp.remove();over?.classList.remove('drop');
   const t=under(u,'.sb-node');
   if(t){
    const to=t.dataset.id;if(to===from)return;
    const old=a.routes.find(r=>r.from===from&&r.to===to);
    if(old)return void(state.sel={pid:a.id,kind:'road',id:old.id},render());
    if(a.routes.length>=1200)return showToast('A campaign can have up to 1200 roads.');
    const r={id:uid(),from,to,miles:10,road:'Trail'};a.routes.push(r);
    return commit({kind:'road',id:r.id});
   }
   if(!under(u,'.sb-board'))return;
   const fresh={id:uid(),name:'Town '+(towns.length+1),arrival:'',store:{type:'standard',percent:110,stock:[]},x:50,y:50};
   towns.push(fresh);a.routes.push({id:uid(),from,to:fresh.id,miles:10,road:'Trail'});
   commit({kind:'town',id:fresh.id});
   requestAnimationFrame(()=>document.querySelector('.rb-wrap .sb-insp input')?.select());
  });
 }

 // ---- inspector --------------------------------------------------------------------------------
 const input=(parent,label,obj,k,{type='input',number=false,redraw=false}={})=>{
  const l=h(parent,'label',null,label),e=h(l,type==='long'?'textarea':'input');
  if(number){e.type='number';e.step='1';e.min='1'}
  e.value=obj[k]??'';
  e.oninput=()=>{obj[k]=number?(e.value===''?'':Number(e.value)):e.value;mark()};
  if(redraw)e.onchange=()=>render();
  return e;
 };
 if(sel?.kind==='town'&&town(sel.id)){
  const t=town(sel.id),li=lane.has(t.id)?lane.get(t.id):-1;
  h(insp,'h4',null,t.name||'Unnamed town');
  input(insp,'Town name',t,'name',{redraw:true});
  input(insp,'Arrival text',t,'arrival',{type:'long',redraw:true});
  const into=a.routes.filter(r=>r.to===t.id),out=a.routes.filter(r=>r.from===t.id);
  h(insp,'p',null,(li<0?'No leg reaches this town yet. Drag a dot from a town on the route onto it.':'Leg '+(li+1)+(t.id===legs[li]?.start?' start':''))+' · '+into.length+' road'+(into.length===1?'':'s')+' in, '+out.length+' out.');
  const row=h(insp,'div','sb-row');
  if(t.id!==c.start)btn(row,'Make starting town',()=>{c.start=t.id;commit()});
  if(t.id!==c.finish)btn(row,'Make final town',()=>{c.finish=t.id;commit()});
  const i=li,leg=a.legs[i];
  if(leg&&t.id!==leg.end&&t.id!==legs[i].start&&a.legs.length<8)btn(row,'End leg '+(i+1)+' here',()=>{
   a.legs.splice(i+1,0,{id:uid(),name:'Leg '+(i+2),end:leg.end,map:{base:leg.map?.base||'LegS01',towns:{}}});leg.end=t.id;commit();
  }).title='Split the leg: the next leg starts here, on a map of its own';
  if(ends.has(t.id)){const k=a.legs.findIndex(l=>l.end===t.id);btn(row,'Join legs '+(k+1)+' and '+(k+2),()=>{
   if(!confirm('Join leg '+(k+1)+' and leg '+(k+2)+'? Leg '+(k+2)+'’s map settings are removed.'))return;
   a.legs[k].end=a.legs[k+1].end;a.legs.splice(k+1,1);commit();
  })}
  btn(row,'Remove town',()=>{
   if([c.start,c.finish,c.store,...a.legs.map(l=>l.end)].includes(t.id))return showToast('This town starts, ends or supplies the journey.');
   const n=into.length+out.length;
   if(!confirm('Remove '+(t.name||'this town')+(n?' and its '+n+' road'+(n>1?'s':''):'')+'?'))return;
   a.routes=a.routes.filter(r=>r.from!==t.id&&r.to!==t.id);towns.splice(towns.indexOf(t),1);for(const l of a.legs)delete l.map?.towns?.[t.id];commit(null);
  });
  h(insp,'p',null,'Look, leaving text, shop and prices are in the Towns section below.');
 }else if(sel?.kind==='road'&&a.routes.some(r=>r.id===sel.id)){
  const r=a.routes.find(x=>x.id===sel.id);
  h(insp,'h4',null,name(r.from)+' → '+name(r.to));
  input(insp,'Miles',r,'miles',{number:true,redraw:true});
  input(insp,'Road name',r,'road',{redraw:true});
  h(insp,'p',null,'Roads are one-way. A town with several roads out lets the player choose on the map.');
  const row=h(insp,'div','sb-row');
  btn(row,'Reverse',()=>{[r.from,r.to]=[r.to,r.from];commit()});
  btn(row,'Remove road',()=>{a.routes.splice(a.routes.indexOf(r),1);commit(null)});
 }else if(sel?.kind==='leg'&&a.legs.some(l=>l.id===sel.id)){
  const leg=a.legs.find(l=>l.id===sel.id),i=a.legs.indexOf(leg);
  const head=h(insp,'h4',null,'Leg '+(i+1));head.style.borderLeft='5px solid '+color(i);head.style.paddingLeft='8px';
  input(insp,'Leg name',leg,'name',{redraw:true});
  h(insp,'p',null,name(legs[i].start)+' → '+name(leg.end)+' · '+legs[i].members.length+' towns, '+legs[i].roads.length+' roads. Each leg has its own map; place its pins and background in Legs and maps below.');
  const pic=h(insp,'div');pic.style.cssText='aspect-ratio:1024/668;border-radius:8px;background:center/100% 100%;border:1px solid var(--border)';
  pic.style.backgroundImage=leg.map?.pixels?'none':'url(/api/texture?path=TheOregonTrail/Content/UI/Map/Backgrounds/T_Map_'+(leg.map?.base||'LegS01')+'_Background)';
 }else{
  h(insp,'h4',null,'Journey flow');
  for(const t of ['Each column is a leg with its own map. Towns line up by how many roads they are from the leg start.','Drag a town’s orange dot onto another town to add a road, or onto empty space to add a new town.','Click a town, a road’s miles or a leg title to edit it here.','To split a leg, click a town and choose “End leg here”.'])h(insp,'p',null,'• '+t);
 }
 if(saved)requestAnimationFrame(()=>{scroller.scrollLeft=saved[0];scroller.scrollTop=saved[1]});
 return wrap;
};
})();
