// The Items section of the campaign editor: a story's own items (item-rules.mjs, compiled by
// own-items.mjs). campaign-editor.js calls itemsEditor(host, {p, ui, catalog}).
// catalog.looks: the game's item pictures an own item can borrow, as places in the game's picture sheet.
const itemsEditor=(()=>{
const open=new Set(); // items unfolded, by id
const sources=new Map(); // the pictures chosen since the page was opened, by item id, so another room in the bag stays sharp
const words=s=>String(s).replace(/^Item(?=[A-Z])/,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ');
const lookName=id=>window.sceneRules.ITEMS[id]||words(id);
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.it-card{border:1px solid var(--line,#555);border-radius:10px;margin:10px 0;padding:0 12px}
.it-card>summary{display:flex;align-items:center;gap:12px;padding:8px 0;cursor:pointer;list-style:none}
.it-card>summary::-webkit-details-marker{display:none}.it-card>summary::before{content:"▸";opacity:.6}.it-card[open]>summary::before{content:"▾"}
.it-card>summary strong{display:block}.it-card>summary small{opacity:.75;font-weight:400}
.it-body{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:4px 26px;padding-bottom:12px}
.it-body h5{margin:12px 0 4px}.it-body .cp-row{flex-wrap:wrap}
.it-pic{position:relative;flex:none;display:block;background:#0003;border-radius:4px;overflow:hidden}
.it-pic i,.it-pic canvas{position:absolute;inset:0;width:100%;height:100%;background-repeat:no-repeat;display:block}
.it-pic.cells{background-image:linear-gradient(#fff3 1px,transparent 1px),linear-gradient(90deg,#fff3 1px,transparent 1px);border:1px solid #fff3}
.it-slot{width:52px;height:52px;display:flex;align-items:center;justify-content:center;flex:none}
.it-towns label{display:flex;align-items:center;gap:8px;margin:4px 0}.it-towns input[type=number]{width:70px}
.it-card .check,.it-towns label{font-size:13px}.it-card .check{display:block;margin:4px 0}.it-wrong{color:#ffb37a;margin:0 0 10px}
`}));

function canvasOf(art){
 const c=document.createElement('canvas');c.width=art.width;c.height=art.height;
 c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(art.pixels),x=>x.charCodeAt(0)),art.width,art.height),0,0);
 return c;
}
// A picture made to fit w x h without cutting anything off; the rest stays clear.
function artFrom(image,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d'),k=Math.min(w/image.width,h/image.height),dw=image.width*k,dh=image.height*k;
 x.imageSmoothingQuality='high';x.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);
 const data=x.getImageData(0,0,w,h).data;let raw='';
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192));
 return {width:w,height:h,pixels:btoa(raw)};
}
// The item's picture, with one square of the bag px wide.
function picture(el,host,it,looks,px,cells){
 const I=window.itemRules,look=it.art?null:looks[it.looks],box=el(host,'span',null,'it-pic'+(cells?' cells':''));
 const [w,h]=it.art?[it.art.width,it.art.height]:look?[look.w,look.h]:[I.SQUARE,I.SQUARE];
 box.style.width=w/I.SQUARE*px+'px';box.style.height=h/I.SQUARE*px+'px';if(cells)box.style.backgroundSize=px+'px '+px+'px';
 if(it.art?.pixels)box.append(canvasOf(it.art));
 else if(look){
  const i=el(box,'i'),W=look.x1-look.x0,H=look.y1-look.y0;
  i.style.backgroundImage='url(/api/texture?path='+encodeURIComponent('TheOregonTrail/Content/'+look.sheet)+')';
  i.style.backgroundSize=100/W+'% '+100/H+'%';i.style.backgroundPosition=(W<1?look.x0/(1-W)*100:0)+'% '+(H<1?look.y0/(1-H)*100:0)+'%';
 }
 return box;
}

return (host,{p,ui,catalog})=>{
 const I=window.itemRules,R=window.sceneRules,{el,button,fields,field,mark,render,uid}=ui,looks=catalog.looks||{};
 const items=p.items??=[],shops=p.trail.filter(t=>t.store?.type!=='none');
 const known={stats:R.STATS,looks:Object.keys(looks)};
 el(host,'h3','Items of this story');
 el(host,'p','Things that only exist in this journey, next to everything the game already has. They can be sold in this story’s shops, start in the bag, and be given, taken or asked for by the choices in the Story map. Other journeys never see them.');
 // Towns that lost their shop, or were removed, no longer sell anything.
 for(const it of items){const keep=(it.shops||[]).filter(s=>shops.some(t=>t.id===s.town));if(keep.length!==(it.shops||[]).length)it.shops=keep}
 const num=(h,title,get,set,{min,max,step=1})=>{const l=el(h,'label',title),n=el(l,'input');n.type='number';n.min=min;n.max=max;n.step=step;n.value=get();n.oninput=()=>{set(n.value===''?0:Number(n.value));mark();redo()};return n};
 const tick=(h,title,get,set)=>{const l=el(h,'label',null,'check'),c=el(l,'input');c.type='checkbox';c.checked=!!get();l.append(' '+title);c.onchange=()=>{set(c.checked);mark();redo()};return c};
 const pick=(h,value,list,set,label)=>{const s=el(h,'select');s.setAttribute('aria-label',label);for(const [v,t] of list){const o=el(s,'option',t);o.value=v}s.value=value;s.onchange=()=>{set(s.value);mark();render()};return s};
 let redo=()=>{};const updates=[];redo=()=>updates.forEach(f=>f());

 items.forEach((it,i)=>{
  const card=el(host,'details',null,'it-card'),head=el(card,'summary'),slot=el(head,'span',null,'it-slot'),title=el(head,'span'),name=el(title,'strong'),line=el(title,'small');
  card.dataset.item=it.id;card.open=open.has(it.id);card.ontoggle=()=>card.open?open.add(it.id):open.delete(it.id);
  const [w,h]=it.art?[it.art.width,it.art.height]:looks[it.looks]?[looks[it.looks].w,looks[it.looks].h]:[84,84];
  picture(el,slot,it,looks,Math.min(48/(w/84),48/(h/84),40));
  const wrong=el(card,'p',null,'it-wrong');
  updates.push(()=>{
   name.textContent=it.name||'(no name)';
   line.textContent='$'+(+it.price||0).toFixed(2)+(it.stack>1?' each · '+it.stack+' in a stack':'')+' · '+(it.shops.length?'sold in '+it.shops.map(s=>p.trail.find(t=>t.id===s.town)?.name).join(', '):'not sold')+(it.use?' · '+I.useText(it.use,{stats:R.STATS,facts:p.facts||[]}):'');
   const mine=I.itemProblems(p,known).filter(m=>m.startsWith((it.name?.trim()||'An item')+': ')).map(m=>m.slice(m.indexOf(': ')+2));
   wrong.textContent=mine.length?'To fix: '+mine.join(' '):'';wrong.hidden=!mine.length;
  });
  const body=el(card,'div',null,'it-body'),a=el(body,'div'),b=el(body,'div'),c=el(body,'div');

  // What it is.
  el(a,'h5','What it is');
  const f=fields(a);
  const nm=field(f,it,'name','Name');nm.maxLength=I.ITEM_LIMITS.name;nm.onchange=render;
  field(f,it,'plural','More than one (optional)').placeholder=it.name;
  field(f,it,'text','Description','long').maxLength=I.ITEM_LIMITS.text;
  pick(el(f,'label','Kind'),it.kind,Object.entries(I.KINDS),v=>{it.kind=v},'Kind');
  num(f,'Price for one ($)',()=>it.price,v=>{it.price=v},{min:.01,max:I.ITEM_LIMITS.price,step:.01});
  num(f,'How many fit in one stack',()=>it.stack,v=>{it.stack=v},{min:1,max:I.ITEM_LIMITS.stack});

  // How it looks.
  el(b,'h5','Picture and room in the bag');
  picture(el,b,it,looks,42,true).style.margin='4px 0 8px';
  const row=el(b,'div',null,'cp-row');
  const choose=button(row,it.art?'Use a picture from the game':'Choose another picture from the game',()=>{
   const d=el(document.body,'dialog',null,'looks'),top=el(d,'div',null,'looks-top');
   el(top,'h3','Which picture should '+(it.name||'this item')+' have?');const x=el(top,'button','Close');x.type='button';x.onclick=()=>d.close();
   el(d,'p','The item takes up the same room in the bag as the one in the picture.');
   const grid=el(d,'div',null,'looks-grid');grid.style.gridTemplateColumns='repeat(auto-fill,minmax(130px,1fr))';
   const seen=new Set(),same=id=>[looks[id].sheet,looks[id].x0,looks[id].y0].join(); // some game items share a picture
   for(const id of Object.keys(looks).sort((m,n)=>lookName(m).localeCompare(lookName(n)))){
    if(seen.has(same(id))&&it.looks!==id)continue;seen.add(same(id));
    const k=el(grid,'button',null,'look-card'+(!it.art&&it.looks===id?' on':''));k.type='button';k.dataset.id=id;
    const at=el(k,'span',null,'it-slot');at.style.cssText='width:100%;height:84px';picture(el,at,{looks:id},looks,Math.min(28,80/(looks[id].h/84),112/(looks[id].w/84)));el(k,'span',lookName(id));
    k.onclick=()=>{it.looks=id;delete it.art;delete it.shape;sources.delete(it.id);d.close();mark();render()};
   }
   d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>d.remove();d.showModal();
  });choose.dataset.pick='look';
  const up=el(row,'label','Or your own picture: PNG, JPEG or WebP'),file=el(up,'input');file.type='file';file.accept='image/png,image/jpeg,image/webp';
  file.onchange=async()=>{
   const one=file.files[0];if(!one)return;
   try{
    if(one.size>8000000)throw Error('Use an image under 8 MB.');
    const image=await createImageBitmap(one),k=Math.min(1,1024/Math.max(image.width,image.height)),r=image.width/image.height;
    const source=document.createElement('canvas');source.width=Math.max(1,Math.round(image.width*k));source.height=Math.max(1,Math.round(image.height*k));
    source.getContext('2d').drawImage(image,0,0,source.width,source.height);image.close();
    if(ui.current()!==p)return;
    sources.set(it.id,source);
    it.shape=it.art&&I.SHAPES[it.shape]?it.shape:r>1.4?'Box1x2':r<.72?'Box2x1':'Box1x1';
    const {width,height}=I.artSize(it.shape);it.art=artFrom(source,width,height);mark();render();
   }catch(e){showToast(e.message||'Could not read the image.')}
  };
  if(it.art){
   const l=el(fields(b),'label','Room it takes in the bag');
   pick(l,it.shape,Object.entries(I.SHAPES).map(([k,v])=>[k,v[0]]),v=>{const {width,height}=I.artSize(v);it.art=artFrom(sources.get(it.id)||canvasOf(it.art),width,height);it.shape=v},'Room in the bag').dataset.shape='1';
   el(b,'small','The whole picture is fitted into that room. Clear parts of a PNG stay clear.'+(sources.has(it.id)?'':' After changing the room, choose the file again for a sharp picture.'));
  }
  tick(b,'It cannot break or get lost in rivers and accidents',()=>it.safe,v=>{if(v)it.safe=true;else delete it.safe});
  tick(b,'Traders may ask for it',()=>it.trade,v=>{if(v)it.trade=true;else delete it.trade});

  // Where it is sold.
  el(c,'h5','Sold in');
  const list=el(c,'div',null,'it-towns');
  if(!shops.length)el(list,'p','No town of this campaign has a shop.');
  for(const t of shops){
   const l=el(list,'label'),k=el(l,'input'),at=()=>it.shops.find(s=>s.town===t.id);k.type='checkbox';k.checked=!!at();k.dataset.town=t.id;l.append(t.name);
   const n=el(l,'input');n.type='number';n.min=1;n.max=I.ITEM_LIMITS.shop;n.value=at()?.count??3;n.hidden=!at();n.setAttribute('aria-label','Stacks in '+t.name);
   const unit=el(l,'span');updates.push(()=>{const s=at();unit.hidden=!s;if(s)unit.textContent=(s.count===1?'stack':'stacks')+(it.stack>1?' of '+it.stack:'')+', $'+I.stackPrice(it,t.store)+(s.count===1?'':' each')});
   k.onchange=()=>{if(k.checked)it.shops.push({town:t.id,count:+n.value||1});else it.shops=it.shops.filter(s=>s.town!==t.id);n.hidden=!k.checked;mark();redo()};
   n.oninput=()=>{const s=at();if(s)s.count=Number(n.value);mark();redo()};
  }
  el(list,'small','Shops sell whole stacks, for whole dollars. The price includes the shop’s own percentage.');

  // Using it.
  el(c,'h5','Using it from the bag');
  const u=it.use,ur=el(c,'div',null,'cp-row');
  pick(ur,u?.who||'',[['','It has no use of its own'],...Object.entries(I.USERS).map(([k,v])=>[k,'Works for '+v])],v=>{if(!v)it.use=null;else if(it.use)it.use.who=v;else it.use={...I.newUse(it.name),who:v}},'Who uses it').dataset.use='1';
  if(u){
   u.stats.forEach((s,k)=>{
    const r=el(c,'div',null,'cp-row');
    pick(r,s.value<0?'-':'+',[['+','raises'],['-','lowers']],v=>{s.value=Math.abs(s.value||1)*(v==='-'?-1:1)},'Raises or lowers');
    pick(r,s.stat,Object.entries(R.STATS),v=>{s.stat=v},'What it changes');
    el(r,'span','by');const n=el(r,'input');n.type='number';n.min=1;n.max=I.ITEM_LIMITS.stat;n.value=Math.abs(s.value);n.setAttribute('aria-label','By how much');n.oninput=()=>{s.value=(s.value<0?-1:1)*Number(n.value);mark();redo()};
    const x=el(r,'button','✕','cp-x');x.type='button';x.title='Remove';x.onclick=()=>{u.stats.splice(k,1);mark();render()};
   });
   const free=Object.keys(R.STATS).filter(k=>!u.stats.some(s=>s.stat===k));
   if(u.stats.length<I.ITEM_LIMITS.stats)button(c,'＋ Another change',()=>{u.stats.push({stat:['Morale','Stamina','Health','Hygiene'].find(k=>free.includes(k))||free[0],value:1});mark();render()});
   if((p.scenes||[]).length){
    const r=el(c,'div',null,'cp-row'),facts=p.facts||[];
    pick(r,u.fact?.fact||'',[['','The story does not remember it'],...facts.map(x=>[x.id,'Remember it in “'+x.name+'”']),['+','＋ Remember it in something new…']],v=>{
     if(!v){u.fact=null;return}
     if(v==='+'){p.facts??=[];const x={id:uid(),name:(it.name||'Item')+' used'};p.facts.push(x);v=x.id}
     u.fact={fact:v,op:u.fact?.op||'add',value:u.fact?.value??1};
    },'What the story remembers').dataset.fact='1';
    if(u.fact){
     pick(r,u.fact.op,[['add','changes by'],['set','becomes']],v=>{u.fact.op=v},'How');
     const n=el(r,'input');n.type='number';n.value=u.fact.value;n.setAttribute('aria-label','Number');n.oninput=()=>{u.fact.value=Number(n.value);mark();redo()};
    }
   }
   const q=fields(c);
   const ask=field(q,u,'title','Question when it is used');ask.maxLength=I.ITEM_LIMITS.title;ask.onchange=null;
   field(q,u,'text','What the player reads about it','long').placeholder=it.text||'';
   el(c,'small','One is used up each time.');
  }
  const foot=el(card,'div',null,'cp-row');foot.style.paddingBottom='12px';
  button(foot,'Remove this item',()=>{
   const at=I.itemUses(p,it.id);if(at.length)return showToast((it.name||'This item')+' is still used in '+at.join(', ')+'.');
   items.splice(i,1);if(!items.length)delete p.items;mark();render();
  });
  button(foot,'Make a copy',()=>{const n={...structuredClone(it),id:'own-'+uid()};for(let k=2;;k++){n.name=(it.name||'Item').slice(0,26)+' '+k;if(!items.some(x=>x.name===n.name))break}items.splice(i+1,0,n);open.add(n.id);mark();render()});
 });
 redo();
 // Typing in a text field updates the line on top as well.
 host.addEventListener('input',()=>redo());
 if(items.length<I.ITEM_LIMITS.items)button(host,'＋ Item',()=>{
  let k=items.length+1;while(items.some(x=>x.name==='Item '+k))k++;
  const it=I.newItem('own-'+uid(),'Item '+k);if(shops[0])it.shops=[{town:shops[0].id,count:3}];(p.items??=[]).push(it);open.add(it.id);mark();render();
 },'primary').dataset.add='item';
 if(!items.length)delete p.items;
};
})();
