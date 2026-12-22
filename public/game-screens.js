// In-game screen previews for the Studio, drawn at the game's 1280×720 layout and scaled to fit.
// gameScreens.morning(opts) is the morning event ("A NEW DAY"), the screen a journey scene plays
// on: compileJourney (journeys.mjs) turns a scene into a MenuSelect page (text = place, title and
// narration on separate lines; one button per choice) or a single "Continue" when it has no choices.
// Measured from a native capture of that screen (work/family-release/captures). Fonts are the
// game's own (Exo 2 Bold, Press Start 2P) read from the player's install by /api/game-font; the
// ESC key and HUD icons are game textures from /api/texture. Morale and links are studio-only.
// gameScreens.compare(host, before, after, labels) shows two screens with a Before / After /
// wipe-slider switch. gameScreens.note(text) is a plain screen-sized message for a missing side.
// gameScreens.journeys(menu, campaign) is Journeys -> Travel (1280×800, measured from the lab capture
// work/campaign-shots/menu-1.png), from the game's own card list (journey-menu.mjs). With a campaign
// card it is focused at the left as when the player selects it; without, the same scroll position.
// gameScreens.legMap({background, pins}) is a leg map at the map's own 1024:668 shape: the background
// image and each town's pin picture with its name banner (as in work/campaign-shots/travel-1.png).
const gameScreens=(()=>{
const T=p=>'/api/texture?path=TheOregonTrail/Content/'+p;
document.head.append(Object.assign(document.createElement('style'),{textContent:`
@font-face{font-family:"OT Exo";font-weight:700;src:url(/api/game-font?name=Exo2) format("truetype")}
@font-face{font-family:"OT Pixel";src:url(/api/game-font?name=PressStart2P) format("truetype")}
.gs-frame{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:8px;background:#0b1024;container-type:inline-size}
.gs-screen{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0;font:700 22px "OT Exo","Exo 2",system-ui,sans-serif;color:#f4f1ea;user-select:none}
.gs-head{position:absolute;inset:0 0 auto 0;height:96px;background:linear-gradient(#0a1230,#18213f);border-bottom:2px solid #3b4565}
.gs-esc{position:absolute;left:24px;top:22px;width:50px;height:50px;background:center/contain no-repeat}
.gs-esc+i{position:absolute;left:99px;top:0;bottom:0;border-left:2px solid #3b4565}
.gs-title{position:absolute;left:0;right:0;top:20px;text-align:center;font:30px/1 "OT Pixel",monospace;letter-spacing:1px;color:#fff}
.gs-date{position:absolute;left:0;right:0;top:58px;text-align:center;color:#b9bdcb;font-size:22px}
.gs-stat{position:absolute;top:18px;width:120px;text-align:center;color:#c7cbd6;font-size:21px}
.gs-stat b{display:block;height:36px;margin:0 auto 4px;background:#3fd06c;-webkit-mask:var(--icon) center/contain no-repeat;mask:var(--icon) center/contain no-repeat}
.gs-page{position:absolute;left:0;right:0;top:98px;height:414px;background:radial-gradient(120% 140% at 82% 62%,#f2e9d6 0,#e9dfc8 30%,#c9c0ae 52%,#7e8091 74%,#3d4562 100%);box-shadow:inset 0 0 90px rgba(10,16,40,.45)}
.gs-text{position:absolute;left:80px;right:110px;top:24px;font-size:22px;line-height:1.45;white-space:pre-wrap;text-shadow:0 2px 3px rgba(0,0,0,.65);overflow:hidden;max-height:370px}
.gs-text .gs-place{color:#ffe6a8}
.gs-pack{position:absolute;right:76px;bottom:18px;width:78px;height:78px;background:#2b2b2b;border:3px solid #151515;border-radius:4px}
.gs-foot{position:absolute;left:0;right:0;top:512px;bottom:0;background:linear-gradient(#202a47,#262c4a 60%,#2d3250);border-top:2px solid #3b4565}
.gs-btn{position:absolute;width:366px;height:70px;box-sizing:border-box;padding:0 26px;display:flex;align-items:center;color:#9df3a6;font-size:22px;line-height:1.05;background:linear-gradient(90deg,#11552c,#1d7a3b 60%,#22894a);border:3px solid #2c8f4c;clip-path:polygon(6px 0,calc(100% - 6px) 0,100% 6px,100% calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,0 calc(100% - 6px),0 6px);text-shadow:0 2px 2px rgba(0,0,0,.45);overflow:hidden}
.gs-btn.focus{background:linear-gradient(90deg,#1b8d3b,#25a443);border-color:#71e27a;color:#c9ffcb}
.gs-btn small{position:absolute;right:10px;top:6px;font-size:14px;color:#e8ffd9;opacity:.85}
.gs-note{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:80px;box-sizing:border-box;background:linear-gradient(#141a33,#202641);color:#c9cbd6;font-size:30px;line-height:1.5}
.gs-note strong{display:block;font:24px/1.4 "OT Pixel",monospace;color:#fff;margin-bottom:18px}
.gs-compare{margin:8px 0}
.gs-switch{display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap}
.gs-switch button{padding:4px 10px!important;margin:0!important;font-size:12px}
.gs-switch button.on{background:var(--accent);color:#1b1206;border-color:var(--accent)}
.gs-stack{position:relative}
.gs-stack>.gs-frame+.gs-frame{position:absolute;inset:0}
.gs-label{position:absolute;top:8px;z-index:2;padding:2px 8px;border-radius:99px;font:600 11px system-ui;background:rgba(0,0,0,.65);color:#fff;pointer-events:none}
.gs-handle{position:absolute;top:0;bottom:0;width:0;border-left:2px solid #fff;z-index:3;cursor:ew-resize;touch-action:none}
.gs-handle::after{content:"⇆";position:absolute;top:50%;left:-15px;width:28px;height:28px;margin-top:-14px;border-radius:50%;background:#fff;color:#222;display:grid;place-items:center;font:14px system-ui}
.gs-diff{font-size:12px;color:var(--muted);margin:4px 0 0;line-height:1.5}
.gs-diff b{color:var(--accent)}
.gs-jm{background:radial-gradient(ellipse 34% 9% at 56% 100%,#ffe3f2 0,rgba(255,200,235,0) 100%),radial-gradient(ellipse 70% 16% at 18% 98%,rgba(226,150,226,.95) 0,rgba(226,150,226,0) 100%),radial-gradient(ellipse 70% 16% at 86% 97%,rgba(206,128,220,.95) 0,rgba(206,128,220,0) 100%),radial-gradient(circle,rgba(255,255,255,.85) 0 1px,transparent 1.6px) 0 0/43px 37px,radial-gradient(circle,rgba(220,220,255,.6) 0 .8px,transparent 1.3px) 19px 11px/61px 53px,linear-gradient(#0b0b36 0,#1c0f58 38%,#3a1580 66%,#6a2aa6 86%,#b35fc8 100%)}
.gs-jm .gs-head{height:84px;background:rgba(6,8,30,.82);border-bottom:2px solid #3b4565}
.gs-jm .gs-esc{top:17px}
.gs-jm-title{position:absolute;left:146px;top:27px;font:31px/1 "OT Pixel",monospace;color:#fff;letter-spacing:1px}
.gs-jm-title b{color:#7cf08a;font-weight:400}
.gs-jm-key{position:absolute;top:22px;width:46px;height:40px;border:3px solid #2f6b47;border-radius:6px;background:#3f9f62;color:#0d2a18;font:24px/40px "OT Pixel",monospace;text-align:center}
.gs-jm-count{position:absolute;left:124px;top:122px;font-size:34px;color:#f4f1ea}
.gs-jm-blurb{position:absolute;right:45px;top:126px;font-size:22px;color:#d9d0c2}
.gs-card{position:absolute;top:240px;width:338px;height:470px;box-sizing:border-box;border:5px solid #2b2340;background:#1d1830 center/cover no-repeat;overflow:hidden;clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 12px,100% calc(100% - 12px),calc(100% - 12px) 100%,12px 100%,0 calc(100% - 12px),0 12px)}
.gs-card::before{content:"";position:absolute;inset:0 0 auto 0;height:150px;background:linear-gradient(rgba(10,8,25,.78),rgba(10,8,25,0))}
.gs-card.focus{border:6px solid #5fe36a;box-shadow:0 0 0 3px #1f6d2d}
.gs-card.locked::after{content:"";position:absolute;inset:0;background:rgba(8,6,20,.6)}
.gs-card>*{position:absolute;z-index:1}
.gs-card-title{left:26px;right:14px;top:28px;font-size:26px;color:#7cf08a;text-transform:uppercase;white-space:nowrap;overflow:hidden}
.gs-card-pct{left:26px;top:72px;font-size:28px}
.gs-card-bar{left:26px;top:110px;width:100px;height:7px;background:#111}
.gs-card-goal{left:0;right:0;bottom:24px;text-align:center;font-size:22px;color:#fff;z-index:2}
.gs-card-lock{left:50%;top:44%;width:34px;height:26px;margin-left:-17px;background:#d8d8d8;border-radius:3px;z-index:2;opacity:.8}
.gs-card-lock::before{content:"";position:absolute;left:6px;top:-18px;width:16px;height:18px;border:5px solid #d8d8d8;border-bottom:0;border-radius:12px 12px 0 0}
.gs-card-diff{right:18px;bottom:20px;font-size:22px;text-shadow:0 2px 2px #000,0 0 6px #000}
.gs-card-legs{left:12px;bottom:52px;width:150px;height:70px;background:left bottom/contain no-repeat}
.gs-card-new{right:-2px;top:-4px;width:38px;height:30px;background:#d06a2c;border-radius:4px;z-index:3;color:#fff;font:12px/26px "OT Pixel",monospace;text-align:center}
.gs-map{background:#0b1024 center/100% 100% no-repeat}
.gs-pin{position:absolute;width:350px;height:255px;margin:-135px 0 0 -175px;background:center/contain no-repeat}
.gs-pin span{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);padding:3px 14px;background:#efe6cf;color:#1c1a17;font-size:23px;white-space:nowrap;box-shadow:0 2px 0 #9b8f74;clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%)}
.gs-pin.here span{background:#ffe79a}
`}));

// A 1280×720 screen scaled to the width of its frame. One observer for all frames; a frame
// leaves it when it is taken off the page.
const fits=new ResizeObserver(list=>{for(const {target:f} of list){
 if(!f.isConnected){fits.unobserve(f);continue}
 if(f.clientWidth)f.firstChild.style.transform='scale('+f.clientWidth/1280+')';
}});
function frame(build,height=720){
 const f=document.createElement('div');f.className='gs-frame';
 const s=document.createElement('div');s.className='gs-screen';f.append(s);
 if(height!==720){f.style.aspectRatio='1280 / '+height;s.style.height=height+'px'}
 build(s);
 fits.observe(f);
 return f;
}
function put(host,cls,text,style){
 const e=document.createElement('div');e.className=cls;if(text!=null)e.textContent=text;if(style)Object.assign(e.style,style);host.append(e);return e;
}
// Button slots as measured: three per row, two rows.
const SLOTS=[[78,527],[457,527],[838,527],[78,612],[457,612],[838,612]];
function morning({place='',title='',text='',options=[],date='',food='',money='',hints=true,heading='A NEW DAY'}={}){
 return frame(s=>{
  const head=put(s,'gs-head');
  put(head,'gs-esc',null,{backgroundImage:'url('+T('UI/Main/Buttons/PC/T_Esc')+')'});head.append(document.createElement('i'));
  put(head,'gs-title',heading);put(head,'gs-date',date||'May 2, 1849');
  const stat=(x,icon,value)=>{
   const e=put(head,'gs-stat',null,{left:x+'px'}),b=document.createElement('b');
   b.style.setProperty('--icon','url('+T('UI/Common/Icons_Atlas_01/'+icon)+')');e.append(b,value);
  };
  stat(918,'T_Common_Icon_Food_Shadow',food||'— lb');stat(1084,'T_Common_Icon_Cash_Shadow',money||'$ —');
  const page=put(s,'gs-page'),body=put(page,'gs-text');
  // compileJourney joins place, title and narration with line breaks.
  if(place)put(body,'gs-place',place);
  body.append([title,text].filter(Boolean).join('\n'));
  put(page,'gs-pack');
  put(s,'gs-foot');
  const list=options.length?options:[{label:'Continue',page:true}];
  list.slice(0,6).forEach((o,i)=>{
   const b=put(s,'gs-btn'+(i===0?' focus':''),o.label||' ',{left:SLOTS[i][0]+'px',top:SLOTS[i][1]+'px'});
   const hint=[o.morale?(o.morale>0?'+':'')+o.morale+' morale':'',o.hint].filter(Boolean).join(' · ');
   if(hints&&hint){const m=document.createElement('small');m.textContent=hint.length>44?hint.slice(0,43)+'…':hint;b.append(m)}
  });
 });
}
function note(title,text){
 return frame(s=>{const w=document.createElement('div'),t=document.createElement('strong');t.textContent=title;w.append(t,text||'');put(s,'gs-note').append(w)});
}

// Before / After / Slide. before may be null (nothing to compare with): the switch is hidden.
function compare(host,before,after,{before:bl='Before',after:al='After',mode}={}){
 const box=document.createElement('div');box.className='gs-compare';host.append(box);
 let view=before?(mode||compare.last||'after'):'after';
 const bar=document.createElement('div');bar.className='gs-switch';
 const stack=document.createElement('div');stack.className='gs-stack';
 const tag=(f,t,side)=>{const l=document.createElement('span');l.className='gs-label';l.textContent=t;l.style[side]='8px';f.append(l)};
 if(before){box.append(bar);tag(before,bl,'left')}tag(after,al,'right');
 box.append(stack);
 const handle=document.createElement('div');handle.className='gs-handle';
 let cut=50;
 function show(){
  stack.replaceChildren();
  for(const b of bar.children)b.classList.toggle('on',b.dataset.v===view);
  after.style.clipPath='';
  if(view==='before'&&before)stack.append(before);
  else if(view==='slide'&&before){stack.append(before,after,handle);after.style.clipPath='inset(0 0 0 '+cut+'%)';handle.style.left=cut+'%'}
  else stack.append(after);
 }
 for(const [v,t] of [['before',bl],['after',al],['slide','Compare ⇆']]){
  const b=document.createElement('button');b.type='button';b.textContent=t;b.dataset.v=v;
  b.onclick=()=>{view=compare.last=v;show()};bar.append(b);
 }
 handle.onpointerdown=e=>{
  handle.setPointerCapture(e.pointerId);
  handle.onpointermove=m=>{const r=stack.getBoundingClientRect();cut=Math.max(0,Math.min(100,(m.clientX-r.left)/r.width*100));after.style.clipPath='inset(0 0 0 '+cut+'%)';handle.style.left=cut+'%'};
  handle.onpointerup=()=>{handle.onpointermove=null};
 };
 show();
 return box;
}
// menu: journeyMenu() from /api/journey-menu. campaign: {title, image (texture path or data URL),
// legs, difficulty:{label,color}} or null. The campaign card sits after the unlocked stock cards.
function journeys(menu,campaign){
 const src=i=>/^(data:|blob:|\/)/.test(i)?i:T(i);
 const cards=menu.cards.slice(),at=cards.filter(c=>c.unlocked).length;
 if(campaign)cards.splice(at,0,{...campaign,unlocked:true,mine:true});
 return frame(s=>{
  s.classList.add('gs-jm');
  const head=put(s,'gs-head');
  put(head,'gs-esc',null,{backgroundImage:'url('+T('UI/Main/Buttons/PC/T_Esc')+')'});head.append(document.createElement('i'));
  const [a,b]=String(menu.title).split(' - '),t=put(head,'gs-jm-title');
  const hl=document.createElement('b');hl.textContent=a;t.append(hl,b?' - '+b:'');
  put(head,'gs-jm-key','Q',{left:'817px'});put(head,'gs-jm-key','E',{left:'1177px'});
  put(s,'gs-jm-count',cards.filter(c=>c.unlocked).length+'/'+cards.length);
  put(s,'gs-jm-blurb',menu.blurb);
  // Scroll position: the campaign's slot (or the card that would follow it) at the left, focused.
  cards.slice(at,at+4).forEach((c,i)=>{
   const e=put(s,'gs-card'+(i===0?' focus':'')+(c.unlocked?'':' locked'),null,{left:(8+i*375)+'px',backgroundImage:'url('+src(c.image)+')'});
   put(e,'gs-card-title',c.title);
   if(c.unlocked){
    put(e,'gs-card-pct','0%');put(e,'gs-card-bar');
    if(c.legs)put(e,'gs-card-legs',null,{backgroundImage:'url('+T('UI/Common/Icons_Atlas_01/T_Common_MapLegs'+Math.min(5,c.legs)+'_Icon')+')'});
    put(e,'gs-card-diff',c.difficulty?.label??c.difficulty,{color:c.difficulty?.color||c.color});
   }else{put(e,'gs-card-lock');put(e,'gs-card-goal',c.goal)}
   if(c.mine)put(e,'gs-card-new','•••');
  });
 },800);
}
// background: texture path or data URL. pins: [{name, x, y (percent of the map), image (texture path
// or data URL), here}].
function legMap({background,pins=[]}={}){
 const src=i=>/^(data:|blob:|\/)/.test(i)?i:T(i);
 return frame(s=>{
  s.classList.add('gs-map');if(background)s.style.backgroundImage='url('+src(background)+')';
  for(const p of pins){
   const e=put(s,'gs-pin'+(p.here?' here':''),null,{left:p.x*12.8+'px',top:p.y*8.35+'px',backgroundImage:p.image?'url('+src(p.image)+')':''});
   const l=document.createElement('span');l.textContent=p.name;e.append(l);
  }
 },835);
}
return {morning,note,compare,journeys,legMap};
})();
