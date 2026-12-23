// Story map for scene journeys: the visual editor behind the workshop's "Story map" tab.
// Acts are the project's story beats (p.story), drawn as columns in order, plus a last column for
// scenes in no act. Scenes are cards; each choice ends in a port wired to the scene it leads to.
//  - Drag a card by its title bar into another column to change its act, or onto a place chip
//    above the board to set where it happens.
//  - Drag a choice's port onto a card to link it, onto empty board to create a linked scene there,
//    or onto "End the journey" to end it there.
//  - Double-click empty board for a new scene. Delete removes the selected scene. Ctrl+Z undoes.
// Card positions are stored as scene.board={x,y}, relative to the act column; acts and positions
// are studio-only (compileJourney in journeys.mjs ignores them). Problems mirror validate() there.
// The inspector edits the selection and shows the scene on the game's morning screen
// (game-screens.js) next to the staged or last-saved copy of the same scene.
// workshop.js calls storyBoard(host, ui) from render().
// Native campaigns (campaign-editor.js, campaign-story.mjs): the acts are the campaign's legs, in
// order (renaming an act renames its leg; legs are added and removed in Journey flow), and the places
// are its towns. A scene at a town waits until the party has reached that town or one after it.
const storyBoard=(()=>{
// GROW: room after the last card of an act, enough to drop a card's center into a new column.
const NODE_W=232,GAP_X=64,GAP_Y=22,LANE_MIN=300,HEAD=62,PAD=22,GROW=NODE_W/2+GAP_X+8;
const COLORS=['#d98a36','#5ea3f8','#4caf73','#b589ff','#e0c341','#ef6f6c','#45c4c0','#c9a27a'];
const NONE='#6f675b';
const state={sel:null,zoom:1,undo:new Map(),scroll:new Map(),mounted:null};
const css=document.createElement('style');css.textContent=`
.sb{display:flex;flex-direction:column;gap:10px;margin-top:8px}
.sb-bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.sb-bar .sb-gap{flex:1}
.sb-bar button{margin:0!important;padding:6px 10px}
.sb-zoom{min-width:46px;text-align:center;color:var(--muted);font-size:12px}
.sb-status{font-size:12px;padding:5px 10px;border-radius:99px;border:1px solid var(--border);cursor:pointer;background:none;color:var(--text)}
.sb-status.ok{color:#9be3b4;border-color:#2e6b45}.sb-status.bad{color:#ffb3ad;border-color:#7a2f2b}
.sb-banner{padding:9px 12px;border-radius:10px;background:#3a2a14;border:1px solid #7a5a2a;font-size:13px}
.sb-places{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px 10px;border:1px dashed #4a3f30;border-radius:10px;font-size:12px;color:var(--muted)}
.sb-place{padding:5px 11px;border-radius:99px;background:#2a251e;border:1px solid #524431;color:var(--text);user-select:none}
.sb-place em{font-style:normal;color:var(--muted);margin-left:5px}
.sb-place.drop,.sb-place.hot{outline:2px solid var(--accent);background:#3a2b18}
.sb-main{display:grid;grid-template-columns:minmax(0,1fr) 370px;gap:12px;align-items:start}
.journey-grid.sb-wide{grid-template-columns:minmax(0,1fr)!important}.journey-grid.sb-wide>.journey-list{display:none}
.journey-panel.sb-wide{max-width:none!important}
@media(max-width:1180px){.sb-main{grid-template-columns:1fr}}
.sb-scroll{position:relative;overflow:auto;height:max(540px,calc(100vh - 290px));border:1px solid var(--border);border-radius:12px;background:#14120f;outline:none}
.sb-scroll.panning{cursor:grabbing}
.sb-sizer{position:relative}
.sb-board{position:absolute;left:0;top:0;transform-origin:0 0;background-image:radial-gradient(#2c271f 1px,transparent 1.5px);background-size:24px 24px}
.sb-lane{position:absolute;top:0;border-right:1px solid #2b261f}
.sb-lane.alt{background:rgba(255,255,255,.018)}
.sb-lane.drop{background:rgba(217,138,54,.08)}
.sb-lane-head{position:absolute;left:8px;right:8px;top:8px;height:${HEAD-18}px;padding:5px 10px;box-sizing:border-box;border-radius:8px;background:#1f1b16;border-top:4px solid var(--act);cursor:pointer;overflow:hidden}
.sb-lane-head small{display:block;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.sb-lane-head b{font-size:13px;white-space:nowrap}
.sb-lane-head.sel{outline:2px solid var(--accent)}
.sb-node{position:absolute;width:${NODE_W}px;box-sizing:border-box;background:#24211c;border:1px solid #4a3f30;border-left:5px solid var(--act);border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,.35);font-size:12px;color:var(--text)}
.sb-node.sel{box-shadow:0 0 0 2px var(--accent),0 6px 18px rgba(0,0,0,.5)}
.sb-node.bad{border-color:#b9443f;border-left-color:var(--act)}
.sb-node.dim{opacity:.35}
.sb-node.drop{box-shadow:0 0 0 3px #9df3a6}
.sb-node.dragging{opacity:.85;z-index:5;cursor:grabbing}
.sb-head{display:flex;gap:6px;align-items:center;padding:7px 9px 6px 10px;font-weight:700;font-size:13px;cursor:grab;touch-action:none;border-bottom:1px solid #3a3226}
.sb-head span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sb-num{flex:none;font-size:10px;font-weight:400;color:var(--muted)}
.sb-tag{flex:none;font-size:9px;font-weight:700;letter-spacing:.04em;padding:1px 6px;border-radius:99px;color:#0e0d0b;text-transform:uppercase}
.sb-tag.start{background:#4caf73}.sb-tag.new{background:#5ea3f8}.sb-tag.edited{background:#b589ff}.sb-tag.warn{background:#ef6f6c}.sb-tag.death{background:#a9a39a;text-transform:none}
.sb-where{padding:5px 10px 0;color:#e8c98f;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb-where::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#e8c98f;margin-right:6px}
.sb-where.any{color:var(--muted)}.sb-where.any::before{background:var(--muted)}
.sb-text{padding:4px 10px 7px;color:#bdb3a3;line-height:1.4;max-height:4.3em;overflow:hidden}
.sb-text.empty{color:#ef8f8a;font-style:italic}
.sb-port{position:relative;display:flex;gap:6px;align-items:center;padding:6px 22px 6px 10px;border-top:1px solid #322b22;min-height:16px}
.sb-port span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sb-port.ends{color:var(--muted);font-style:italic}
.sb-dot{position:absolute;right:-9px;top:50%;width:16px;height:16px;margin-top:-8px;border-radius:50%;background:#c9b48f;border:3px solid #14120f;cursor:crosshair;touch-action:none;box-sizing:border-box}
.sb-dot.up{background:#5fd07f}.sb-dot.down{background:#ef6f6c}.sb-dot.end{background:#14120f;border-color:#c9b48f}
.sb-dot:hover{transform:scale(1.25)}
.sb-m{flex:none;font-size:10px;padding:0 5px;border-radius:4px;font-weight:700}
.sb-m.up{background:#1f4d2e;color:#9df3a6}.sb-m.down{background:#5a2321;color:#ffb3ad}
.sb-in{position:absolute;left:-10px;top:10px;width:14px;height:14px;border-radius:50%;background:#14120f;border:3px solid #c9b48f;box-sizing:border-box}
.sb-node.start .sb-in{border-color:#4caf73;background:#4caf73}
.sb-more{display:block;width:calc(100% - 16px);margin:6px 8px 8px!important;padding:3px!important;font-size:11px;background:none;border:1px dashed #4a3f30;color:var(--muted);border-radius:6px}
.sb-more:hover{color:var(--text);border-color:var(--accent)}
.sb-edges{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.sb-edges path{fill:none;stroke-width:2.2}
.sb-edges .hot{stroke-width:3.6}
.sb-edges text{font:700 10px system-ui;fill:#14120f}
.sb-end{display:none;position:sticky;left:50%;top:10px;z-index:6;width:220px;margin-left:-110px;padding:10px;text-align:center;border-radius:10px;background:#2a1715;border:2px dashed #ef6f6c;color:#ffb3ad;font-weight:700;font-size:13px}
.sb-scroll.linking .sb-end{display:block}
.sb-end.drop{background:#5a2321;color:#fff}
.sb-hint{position:sticky;left:12px;bottom:10px;display:inline-block;margin:0 0 0 12px;padding:6px 10px;border-radius:8px;background:rgba(20,18,15,.85);color:var(--muted);font-size:12px;pointer-events:none}
.sb-insp{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:12px 14px;position:sticky;top:6px;max-height:calc(100vh - 110px);overflow:auto;font-size:13px}
.sb-insp h4{margin:4px 0 8px;font-size:15px;display:flex;gap:8px;align-items:center}
.sb-insp h5{margin:16px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.sb-insp label{display:block;margin:7px 0;font-size:12px;color:var(--muted)}
.sb-insp label>input,.sb-insp label>select,.sb-insp label>textarea{display:block;width:100%;margin-top:3px;box-sizing:border-box;color:var(--text)}
.sb-insp textarea{min-height:96px;resize:vertical;font:13px/1.45 system-ui}
.sb-insp p{margin:6px 0;line-height:1.5;color:var(--muted)}
.sb-insp ul{margin:6px 0;padding-left:18px;color:#ffb3ad;line-height:1.5}
.sb-choice{border:1px solid #3a3226;border-radius:8px;padding:6px 8px;margin:6px 0;background:#201d18}
.sb-choice label{margin:4px 0}
.sb-choice-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.sb-seg{display:inline-flex;border:1px solid #4a3f30;border-radius:6px;overflow:hidden}
.sb-seg button{margin:0!important;padding:2px 7px!important;border:0!important;border-radius:0!important;font-size:11px;background:#1b1916}
.sb-seg button.on{background:var(--accent);color:#1b1206}
.sb-row{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}
.sb-row button{margin:0!important}
`;document.head.append(css);

function h(parent,tag,cls,text){
 const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e;
}
function btn(parent,text,fn,cls){const b=h(parent,'button',cls,text);b.type='button';b.onclick=fn;return b}
const placed=s=>s.board&&Number.isFinite(s.board.x)&&Number.isFinite(s.board.y);
// Card height before it is drawn, for arranging: title, place, three lines of text, one row per choice.
const estimate=s=>98+27*Math.max(1,s.options.length)+s.options.reduce((n,o)=>n+(o.chance?27:0)+(sceneRules.choiceText(o)?32:0),0)+(s.options.length<4?28:0);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// What reaches the game from a scene (compileJourney): place, title, narration and choices.
const shown=(s,a)=>({weather:s.weather||'',place:a.trail.find(l=>l.id===s.stop)?.name||s.location||'',title:s.title||'',text:s.setup||'',options:s.options.map(o=>({label:o.label,to:o.to||'',morale:o.morale||0,hint:sceneRules.choiceText(o,a.facts,sceneRules.partyOf(a)),more:JSON.stringify([o.effects||[],o.result||'',o.chance||null,o.needs||[],!!o.hide])}))});

document.addEventListener('keydown',e=>{
 const m=state.mounted;
 if(!m||!m.root.isConnected||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
 if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){e.preventDefault();m.undo()}
 else if(e.key==='Delete'||e.key==='Backspace'){if(m.remove())e.preventDefault()}
 else if(e.key==='Escape')m.escape();
});

// A traveler was taken out of the party (campaign-editor.js): the choices that name travelers follow, and so
// do the copies Undo goes back to, or an undo would name somebody else.
storyBoard.personRemoved=(p,place)=>{
 sceneRules.personRemoved(p.scenes,place);stageRules.travelerRemoved(p.scenes,place);
 const stack=state.undo.get(p.id)||[];
 stack.forEach((v,i)=>{const x=JSON.parse(v);sceneRules.personRemoved(x.scenes,place);stageRules.travelerRemoved(x.scenes,place);x.deaths?.splice(place-1,1);stack[i]=JSON.stringify(x)});
};
return storyBoard;
function storyBoard(host,ui){
 const {p,uid}=ui,R=window.sceneRules;
 const camp=p.mode==='campaign';
 const acts=camp?(p.legs||[]).map((l,i)=>({id:l.id,leg:l,title:l.name||'Leg '+(i+1),trigger:'',summary:''})):p.story;
 const laneIndex=s=>{const i=acts.findIndex(a=>a.id===s.beat);return i<0?acts.length:i};
 const actColor=i=>i<acts.length?COLORS[i%COLORS.length]:NONE;
 const scene=id=>p.scenes.find(s=>s.id===id);
 const before=ui.before?.()||null; // {project,label} the staged or saved copy to compare with
 const old=before&&new Map(before.project.scenes.map(s=>[s.id,s]));
 const change=s=>!old?'':!old.has(s.id)?'new':same(shown(s,p),shown(old.get(s.id),before.project))?'':'edited';
 if(state.sel&&state.sel.pid!==p.id)state.sel=null;
 const stack=state.undo.get(p.id)||state.undo.set(p.id,[]).get(p.id);
 function snapshot(){stack.push(JSON.stringify({story:p.story,scenes:p.scenes,facts:p.facts,cast:p.cast,deaths:R.partyOf(p).map(m=>m.death||'')}));if(stack.length>60)stack.shift()}
 function changed(){ui.mark();drawBoard();drawInspector()}
 function undo(){
  const v=stack.pop();if(!v)return ui.toast('Nothing to undo');
  const {story,scenes,facts,cast,deaths}=JSON.parse(v);
  R.partyOf(p).forEach((m,i)=>{if(deaths?.[i])m.death=deaths[i];else if(deaths&&i<deaths.length)delete m.death});
  if(facts)p.facts=facts;else delete p.facts;if(cast)p.cast=cast;else delete p.cast;p.story.splice(0,p.story.length,...story);p.scenes.splice(0,p.scenes.length,...scenes);
  if(state.sel?.kind==='scene'&&!scene(state.sel.id)||state.sel?.kind==='act'&&!acts.some(a=>a.id===state.sel.id))state.sel=null;
  changed();
 }

 // Depth from the opening scene along choices; unreachable scenes go after the deepest.
 function depths(){
  const d=new Map(),queue=[];
  if(p.scenes[0]){d.set(p.scenes[0].id,0);queue.push(p.scenes[0])}
  while(queue.length){const s=queue.shift();for(const o of s.options)for(const to of R.targets(o)){const t=scene(to);if(t&&!d.has(t.id)){d.set(t.id,d.get(s.id)+1);queue.push(t)}}}
  let last=Math.max(0,...d.values())+1;
  // Scenes that only come when somebody has died, and what follows them, stand after the others.
  for(const {to} of R.afterDeath(p)){const s=scene(to);if(s&&!d.has(s.id)){d.set(s.id,last);queue.push(s)}}
  while(queue.length){const s=queue.shift();for(const o of s.options)for(const to of R.targets(o)){const t=scene(to);if(t&&!d.has(t.id)){d.set(t.id,d.get(s.id)+1);queue.push(t)}}}
  last=Math.max(0,...d.values())+1;
  for(const s of p.scenes)if(!d.has(s.id))d.set(s.id,last);
  return d;
 }
 // Place the given scenes in their act column by depth, below anything already in that column.
 function arrange(only){
  const d=depths(),lanes=new Map();
  for(const s of p.scenes){const i=laneIndex(s);if(!lanes.has(i))lanes.set(i,[]);lanes.get(i).push(s)}
  for(const list of lanes.values()){
   const todo=list.filter(s=>only.has(s));if(!todo.length)continue;
   const min=Math.min(...list.map(s=>d.get(s.id))),next=new Map();
   for(const s of list)if(!only.has(s)&&placed(s)){
    const c=Math.max(0,Math.round((s.board.x-PAD)/(NODE_W+GAP_X)));
    next.set(c,Math.max(next.get(c)||PAD,s.board.y+estimate(s)+GAP_Y));
   }
   todo.sort((a,b)=>d.get(a.id)-d.get(b.id)||p.scenes.indexOf(a)-p.scenes.indexOf(b));
   for(const s of todo){
    const c=d.get(s.id)-min,y=next.get(c)||PAD;
    s.board={x:PAD+c*(NODE_W+GAP_X),y};next.set(c,y+estimate(s)+GAP_Y);
   }
  }
 }
 function lanes(){
  const missing=new Set(p.scenes.filter(s=>!placed(s)));if(missing.size)arrange(missing);
  let x=0;
  return [...acts,null].map((act,i)=>{
   const members=p.scenes.filter(s=>laneIndex(s)===i);
   const w=Math.max(LANE_MIN,...members.map(s=>s.board.x+NODE_W+GROW));
   const lane={act,i,x,w,members};x+=w;return lane;
  });
 }
 // The same rules as validate() in journeys.mjs, per scene.
 function problems(){
  const out=new Map(),add=(s,m)=>{if(!out.has(s.id))out.set(s.id,[]);out.get(s.id).push(m)};
  for(const {person,to} of R.afterDeath(p))if(!scene(to)&&p.scenes[0])add(p.scenes[0],'The scene for when '+R.personName(person,R.partyOf(p))+' dies was deleted. Choose another one in the panel on the right, with no scene selected.');
  for(const s of p.scenes){
   if(!s.setup?.trim())add(s,'Write what happens in this scene.');
   for(const m of R.sceneProblems(s,p.facts||[],R.partyOf(p),R.storyItems(p)))add(s,m);
   if(camp)for(const m of stageRules.stageProblems(p,s))add(s,m);
   if(s.options.some(o=>R.targets(o).some(to=>to&&!scene(to))))add(s,'A choice leads to a scene that was deleted.');
  }
  const seen=new Set(),visit=s=>{if(!s||seen.has(s.id))return;seen.add(s.id);for(const o of s.options)for(const to of R.targets(o))if(to)visit(scene(to))};
  visit(p.scenes[0]);for(const {to} of R.afterDeath(p))visit(scene(to));
  for(const s of p.scenes)if(!seen.has(s.id))add(s,'No choice leads here from the opening scene.');
  const done=new Set();
  for(let i=0;i<p.scenes.length;i++)for(const s of p.scenes)if(!s.options.length||s.options.some(o=>R.targets(o).some(to=>!to||done.has(to))))done.add(s.id);
  for(const s of p.scenes)if(seen.has(s.id)&&!done.has(s.id))add(s,'These scenes loop forever. Give one choice a way out.');
  return out;
 }
 // Where a scene plays: a town, anywhere, or (campaigns) right after the choice that leads to it.
 const NOW='#now',setPlace=(s,v)=>{if(v===NOW&&p.scenes[0]!==s){s.now=true;s.stop=''}else{delete s.now;s.stop=v===NOW?'':v}if(s.stop)s.location=''};
 const diedTag=s=>{const who=R.partyOf(p).filter((m,i)=>R.afterDeath(p).some(x=>x.person===i+1&&x.to===s.id)).map(m=>m.name);return who.length?'If '+who.join(' or ')+(who.length>1?' die':' dies'):''};
 const milesTo=i=>p.trail.slice(0,i+1).reduce((n,l)=>n+(parseFloat(l.distance)||0),0);
 const placeName=s=>{if(camp&&s.now)return 'Right away, same morning';const i=p.trail.findIndex(l=>l.id===s.stop);return i<0?null:(camp?'At or after ':'')+p.trail[i].name+(p.mode==='miles'?' · mile '+milesTo(i):'')};
 function select(sel){state.sel=sel&&{pid:p.id,...sel};for(const n of board.querySelectorAll('.sb-node'))n.classList.toggle('sel',state.sel?.kind==='scene'&&n.dataset.id===state.sel.id);for(const n of board.querySelectorAll('.sb-lane-head'))n.classList.toggle('sel',state.sel?.kind==='act'&&n.dataset.id===state.sel.id);drawEdges();drawInspector()}
 function newScene(lane,x,y){
  if(p.scenes.length>=300){ui.toast('A journey can have up to 300 scenes.');return null}
  const s={id:uid(),title:'New scene',setup:'',beat:lane?.act?.id||'',stop:'',options:[],board:{x:Math.max(8,x),y:Math.max(8,y)}};
  p.scenes.push(s);return s;
 }

 // ---- layout -------------------------------------------------------------------------------
 const root=h(host,'div','sb');
 if(!['daily','miles','campaign'].includes(p.mode)){
  const b=h(root,'div','sb-banner','In-game playback is set to “'+({routes:'road choices',trail:'travel stops in order'}[p.mode]||p.mode)+'”, which does not play scenes. Choose “Daily scenes” or “Branching scenes by mileage” on the Overview tab to play this story.');
  btn(b,'Open Overview',()=>ui.goTab('Overview'));
 }
 const bar=h(root,'div','sb-bar');
 if(!camp)btn(bar,'＋ Act',()=>{snapshot();const a={id:uid(),title:'Act '+(acts.length+1),trigger:'',summary:''};acts.push(a);state.sel={pid:p.id,kind:'act',id:a.id};changed()},'primary');
 btn(bar,'＋ Scene',()=>{
  const ls=lanes(),i=state.sel?.kind==='act'?acts.findIndex(a=>a.id===state.sel.id):state.sel?.kind==='scene'?laneIndex(scene(state.sel.id)):acts.length;
  snapshot();const s=newScene(ls[i<0?acts.length:i]);if(!s)return;delete s.board;
  if(i>=0&&i<acts.length)s.beat=acts[i].id;
  arrange(new Set([s]));state.sel={pid:p.id,kind:'scene',id:s.id};changed();reveal(s);
 },'primary');
 btn(bar,'Arrange',()=>{snapshot();arrange(new Set(p.scenes));changed()}).title='Lay out every scene by how far it is from the opening scene';
 btn(bar,'↶ Undo',undo).title='Ctrl+Z';
 h(bar,'span','sb-gap');
 if(camp&&p.scenes.length)btn(bar,'▶ Play',()=>{if(state.play===p.id)return stopPlay();state.play=p.id;startPlay()},'primary').title='Play the story from its opening scene';
 const status=h(bar,'button','sb-status');status.type='button';
 btn(bar,'−',()=>zoom(state.zoom/1.2)).title='Zoom out';
 const zl=h(bar,'span','sb-zoom');
 btn(bar,'+',()=>zoom(state.zoom*1.2)).title='Zoom in';
 btn(bar,state.wide?'⇤ Show projects':'⤢ Wide',()=>{state.wide=!state.wide;ui.render()}).title='Hide the project list to give the map more room';
 btn(bar,'Fit',()=>{const w=sizer.dataset.w,hh=sizer.dataset.h;zoom(Math.min(1,(scroller.clientWidth-20)/w,(scroller.clientHeight-20)/hh))});
 const grid=host.closest('.journey-grid');grid?.classList.toggle('sb-wide',!!state.wide);grid?.parentElement.classList.toggle('sb-wide',!!state.wide);
 const stage=h(root,'div');stage.hidden=true; // the play-through (story-play.js), campaigns only
 const places=h(root,'div','sb-places');
 const main=h(root,'div','sb-main');
 const scroller=h(main,'div','sb-scroll');scroller.tabIndex=0;
 const endZone=h(scroller,'div','sb-end','⏹ End the journey here');
 const sizer=h(scroller,'div','sb-sizer');
 const board=h(sizer,'div','sb-board');
 h(scroller,'div','sb-hint','Drag a choice’s dot to a scene to link it · drop it on empty space for a new scene · double-click to add a scene');
 const insp=h(main,'aside','sb-insp');
 const svgNS='http://www.w3.org/2000/svg';
 let edges,laneList=[],nodeEls=new Map(),issues=new Map(),player=null,playingAt=null;
 const saved=state.scroll.get(p.id);
 scroller.onscroll=()=>state.scroll.set(p.id,[scroller.scrollLeft,scroller.scrollTop]);

 function zoom(z){
  state.zoom=Math.max(.3,Math.min(1.6,z));board.style.transform='scale('+state.zoom+')';
  sizer.style.width=sizer.dataset.w*state.zoom+'px';sizer.style.height=sizer.dataset.h*state.zoom+'px';zl.textContent=Math.round(state.zoom*100)+'%';
 }
 function reveal(s){
  const n=nodeEls.get(s.id);if(!n)return;
  const x=n.offsetLeft*state.zoom,y=n.offsetTop*state.zoom;
  if(x<scroller.scrollLeft||x+NODE_W*state.zoom>scroller.scrollLeft+scroller.clientWidth||y<scroller.scrollTop||y>scroller.scrollTop+scroller.clientHeight-80)scroller.scrollTo({left:x-60,top:y-60,behavior:'smooth'});
 }
 // Playing: the scene on screen is marked on the board, and edits show up in the play at once.
 function startPlay(){stage.hidden=false;player=storyPlay(stage,{p,show:markPlaying,close:stopPlay})}
 function stopPlay(){state.play=null;player=playingAt=null;stage.replaceChildren();stage.hidden=true;markPlaying(null)}
 function markPlaying(s){
  for(const n of board.querySelectorAll('.sb-node.playing'))n.classList.remove('playing');
  if(!s)return;
  nodeEls.get(s.id)?.classList.add('playing');
  if(s.id!==playingAt){playingAt=s.id;reveal(s)}
 }
 function drawPlaces(){
  places.replaceChildren();h(places,'span',null,camp?'Towns · drop a scene on one to hold it until the party gets there:':'Places · drop a scene on one to set where it happens:');
  const whereOf=s=>camp&&s.now?NOW:s.stop||'',counts=new Map();for(const s of p.scenes)counts.set(whereOf(s),(counts.get(whereOf(s))||0)+1);
  const chip=(id,name,extra)=>{
   const c=h(places,'span','sb-place',name);c.dataset.stop=id;
   if(extra)h(c,'em',null,extra);
   c.onpointerenter=()=>{for(const [sid,n] of nodeEls)n.classList.toggle('dim',whereOf(scene(sid))!==id)};
   c.onpointerleave=()=>{for(const n of nodeEls.values())n.classList.remove('dim')};
   return c;
  };
  chip('',camp?'Any town':'Any place',String(counts.get('')||0));
  if(camp)chip(NOW,'Right away',String(counts.get(NOW)||0)).title='Right after the choice that leads to it, on the same morning';
  p.trail.forEach((l,i)=>chip(l.id,(i+1)+' · '+(l.name||'Stop'),(p.mode==='miles'?'mile '+milesTo(i)+' · ':'')+(counts.get(l.id)||0)));
  if(camp)btn(places,'Edit towns in Journey flow',()=>ui.goTab('Journey flow'));
  else btn(places,p.trail.length?'Edit places on the map':'＋ Add places on the map',()=>ui.goTab('Trail'));
 }
 function drawBoard(){
  issues=problems();laneList=lanes();nodeEls=new Map();
  board.replaceChildren();
  const width=laneList.reduce((n,l)=>n+l.w,0);
  for(const l of laneList){
   const lane=h(board,'div','sb-lane'+(l.i%2?' alt':''));lane.dataset.i=l.i;
   Object.assign(lane.style,{left:l.x+'px',width:l.w+'px'});lane.style.setProperty('--act',actColor(l.i));
   const head=h(lane,'div','sb-lane-head');head.dataset.id=l.act?.id||'';
   h(head,'small',null,l.act?(camp?'Leg ':'Act ')+(l.i+1)+' · '+l.members.length+' scene'+(l.members.length===1?'':'s'):acts.length?(camp?'Not in a leg':'Not in an act'):'Scenes');
   h(head,'b',null,l.act?l.act.title||'Untitled act':acts.length?l.members.length+' scene'+(l.members.length===1?'':'s'):'Add acts to split the story into chapters');
   if(l.act){head.classList.toggle('sel',state.sel?.kind==='act'&&state.sel.id===l.act.id);head.onclick=()=>select({kind:'act',id:l.act.id})}
   else head.onclick=()=>select(null);
  }
  edges=document.createElementNS(svgNS,'svg');edges.setAttribute('class','sb-edges');
  edges.innerHTML='<defs>'+['#c9b48f','#5fd07f','#ef6f6c','#d98a36'].map((c,i)=>'<marker id="sb-arrow'+i+'" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="'+c+'"/></marker>').join('')+'</defs>';
  board.append(edges);
  for(const l of laneList)for(const s of l.members){
   const i=p.scenes.indexOf(s),bad=issues.get(s.id),what=change(s);
   const n=h(board,'div','sb-node'+(i===0?' start':'')+(bad?' bad':'')+(state.sel?.kind==='scene'&&state.sel.id===s.id?' sel':''));
   n.dataset.id=s.id;n.style.left=l.x+s.board.x+'px';n.style.top=HEAD+s.board.y+'px';n.style.setProperty('--act',actColor(l.i));
   nodeEls.set(s.id,n);
   h(n,'div','sb-in');
   const head=h(n,'div','sb-head');head.title='Drag to move · drop on a place above to set where it happens';
   if(s.number)h(head,'small','sb-num',s.number).title='The scene’s number in the script';
   h(head,'span',null,s.title||'Untitled scene');
   if(i===0)h(head,'b','sb-tag start','Opening');
   const mourns=diedTag(s);if(mourns)h(head,'b','sb-tag death',mourns).title='This scene comes next when that has happened, in place of the one that was due.';
   if(what)h(head,'b','sb-tag '+what,what);
   if(bad)h(head,'b','sb-tag warn','!').title=bad.join('\n');
   const where=placeName(s);
   h(n,'div','sb-where'+(where||s.location?'':' any'),where||s.location||'Any place');
   h(n,'div','sb-text'+(s.setup?.trim()?'':' empty'),s.setup?.trim()||'Write what happens…');
   s.options.forEach((o,k)=>{
    const row=h(n,'div','sb-port');
    if(o.morale)h(row,'b','sb-m '+(o.morale>0?'up':'down'),(o.morale>0?'+':'')+o.morale);
    h(row,'span',null,o.label||'(no label)');
    const dot=h(row,'i','sb-dot'+(!o.to?' end':o.morale>0?' up':o.morale<0?' down':''));dot.dataset.k=k;
    dot.title=o.to?'Leads to '+(scene(o.to)?.title||'?')+' · drag to relink':'Ends the journey · drag to a scene to link';
    if(o.chance){
     const other=h(n,'div','sb-port fail'),to=o.chance.to;
     h(other,'span',null,(o.chance.kind==='if'||o.chance.stake?'otherwise':o.chance.kind==='game'&&window.tableGames.GAMES[o.chance.game]?.ask?window.tableGames.GAMES[o.chance.game].ask.lost[1]:o.chance.kind==='game'?'if they lose':'if it fails'));
     const d=h(other,'i','sb-dot'+(to?'':' end'));d.dataset.k=k;d.dataset.other='1';
     d.title=to?'Then leads to '+(scene(to)?.title||'?')+' · drag to relink':'Then ends the journey · drag to a scene to link';
    }
    const does=R.choiceText(o,p.facts,R.partyOf(p),R.storyItems(p));if(does)h(n,'div','sb-does',does);
   });
   if(!s.options.length)h(n,'div','sb-port ends','No choices · the journey ends');
   if(s.options.length<4)btn(n,'＋ Choice',()=>{snapshot();s.options.push({label:'Continue',to:'',morale:0});state.sel={pid:p.id,kind:'scene',id:s.id};changed()},'sb-more');
  }
  const height=Math.max(scroller.clientHeight/state.zoom-4,...[...nodeEls.values()].map(n=>n.offsetTop+n.offsetHeight+160),520);
  board.style.width=width+'px';board.style.height=height+'px';
  for(const lane of board.querySelectorAll('.sb-lane'))lane.style.height=height+'px';
  sizer.dataset.w=width;sizer.dataset.h=height;zoom(state.zoom);
  edges.setAttribute('width',width);edges.setAttribute('height',height);
  drawEdges();
  const bad=[...issues.values()].flat().length;
  status.className='sb-status '+(p.scenes.length&&!bad?'ok':'bad');
  status.textContent=!p.scenes.length?'Add a scene to begin':bad?'⚠ '+bad+' problem'+(bad>1?'s':'')+' · show':'✓ Ready to stage';
  status.onclick=()=>{const first=p.scenes.find(s=>issues.has(s.id));if(first){select({kind:'scene',id:first.id});reveal(first)}};
  drawPlaces();player?.draw();
 }
 // Edge geometry in board coordinates (offsets are unscaled by the zoom transform).
 function at(e){let x=0,y=0;for(let n=e;n&&n!==board;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}return {x,y}}
 const curve=(a,b)=>{const d=Math.max(50,Math.abs(b.x-a.x)/2);return 'M'+a.x+' '+a.y+'C'+(a.x+d)+' '+a.y+' '+(b.x-d)+' '+b.y+' '+b.x+' '+b.y};
 function drawEdges(){
  if(!edges)return;
  for(const e of [...edges.children])if(e.tagName!=='defs')e.remove();
  const sel=state.sel?.kind==='scene'?state.sel.id:null;
  for(const s of p.scenes){
   const n=nodeEls.get(s.id);if(!n)continue;
   [...n.querySelectorAll('.sb-dot')].forEach(dot=>{
    const choice=s.options[dot.dataset.k],o=dot.dataset.other?{to:choice.chance.to,morale:-1}:choice,a=at(dot);a.x+=8;a.y+=8;
    const hot=sel&&(sel===s.id||sel===o.to);
    const color=hot?3:o.morale>0?1:o.morale<0?2:0,stroke=['#c9b48f','#5fd07f','#ef6f6c','#d98a36'][color];
    if(!o.to){
     const g=document.createElementNS(svgNS,'g');
     g.innerHTML='<path d="M'+a.x+' '+a.y+'h22" stroke="'+stroke+'" stroke-dasharray="3 3"/><rect x="'+(a.x+22)+'" y="'+(a.y-8)+'" width="30" height="16" rx="8" fill="'+stroke+'"/><text x="'+(a.x+37)+'" y="'+(a.y+4)+'" text-anchor="middle">END</text>';
     edges.append(g);return;
    }
    const t=nodeEls.get(o.to);if(!t)return;
    const b=at(t.querySelector('.sb-in'));b.x+=7;b.y+=7;
    const path=document.createElementNS(svgNS,'path');
    path.setAttribute('d',curve(a,{x:b.x-6,y:b.y}));path.setAttribute('stroke',stroke);path.setAttribute('marker-end','url(#sb-arrow'+color+')');
    if(hot)path.setAttribute('class','hot');
    edges.append(path);
   });
  }
 }

 // ---- pointer: move cards, wire choices, pan ------------------------------------------------------
 const toBoard=e=>{const r=board.getBoundingClientRect();return {x:(e.clientX-r.left)/state.zoom,y:(e.clientY-r.top)/state.zoom}};
 const laneAt=x=>laneList.find(l=>x>=l.x&&x<l.x+l.w)||laneList[laneList.length-1];
 const under=(e,sel)=>{for(const el of document.elementsFromPoint(e.clientX,e.clientY)){const m=el.closest(sel);if(m)return m}return null};
 const flag=(cls,on)=>{for(const n of root.querySelectorAll('.'+cls))if(n!==on)n.classList.remove(cls);on?.classList.add(cls)};
 board.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const dot=e.target.closest('.sb-dot'),head=e.target.closest('.sb-head'),node=e.target.closest('.sb-node');
  if(dot)return link(e,scene(node.dataset.id),Number(dot.dataset.k),dot);
  if(head)return move(e,scene(node.dataset.id),node);
  if(node){if(!e.target.closest('button'))select({kind:'scene',id:node.dataset.id});return}
  if(e.target.closest('.sb-lane-head'))return;
  pan(e);
 });
 board.addEventListener('dblclick',e=>{
  if(e.target.closest('.sb-node,.sb-lane-head'))return;
  const pt=toBoard(e),lane=laneAt(pt.x);
  snapshot();const s=newScene(lane,pt.x-lane.x-NODE_W/2,pt.y-HEAD-16);if(!s)return;
  state.sel={pid:p.id,kind:'scene',id:s.id};changed();insp.querySelector('textarea')?.focus();
 });
 function drag(e,onMove,onUp){
  const id=e.pointerId;e.preventDefault();
  const mv=m=>{if(m.pointerId===id)onMove(m)},up=u=>{if(u.pointerId!==id)return;window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);onUp(u)};
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
 }
 function move(e,s,n){
  const start=toBoard(e),left=n.offsetLeft,top=n.offsetTop;let moved=false;
  drag(e,m=>{
   const pt=toBoard(m);if(!moved&&Math.hypot(pt.x-start.x,pt.y-start.y)<4)return;
   moved=true;n.classList.add('dragging');
   n.style.left=Math.max(0,left+pt.x-start.x)+'px';n.style.top=Math.max(HEAD,top+pt.y-start.y)+'px';
   const chip=under(m,'.sb-place');flag('drop',chip);
   for(const l of board.querySelectorAll('.sb-lane'))l.classList.toggle('drop',!chip&&Number(l.dataset.i)===laneAt(pt.x).i&&laneAt(pt.x).i!==laneIndex(s));
   drawEdges();
  },u=>{
   n.classList.remove('dragging');flag('drop',null);
   if(!moved)return select({kind:'scene',id:s.id});
   const chip=under(u,'.sb-place');
   snapshot();
   if(chip){setPlace(s,chip.dataset.stop);ui.toast((s.title||'Scene')+(s.now?' comes right away, on the same morning':' happens at '+chip.firstChild.textContent.replace(/^\d+ · /,'')))}
   else{
    const x=n.offsetLeft,lane=laneAt(x+NODE_W/2);
    s.beat=lane.act?.id||'';s.board={x:Math.max(8,x-lane.x),y:Math.max(0,n.offsetTop-HEAD)};
   }
   state.sel={pid:p.id,kind:'scene',id:s.id};changed();
  });
 }
 function link(e,s,k,dot){
  const a=at(dot);a.x+=8;a.y+=8;
  const temp=document.createElementNS(svgNS,'path');temp.setAttribute('stroke','#d98a36');temp.setAttribute('stroke-dasharray','6 4');temp.setAttribute('class','hot');edges.append(temp);
  scroller.classList.add('linking');
  drag(e,m=>{
   const pt=toBoard(m);temp.setAttribute('d',curve(a,pt));
   const t=under(m,'.sb-node');flag('drop',t);flag('drop',under(m,'.sb-end'));
  },u=>{
   scroller.classList.remove('linking');temp.remove();flag('drop',null);flag('drop',null);
   const o=dot.dataset.other?s.options[k].chance:s.options[k],t=under(u,'.sb-node');
   if(under(u,'.sb-end')){snapshot();o.to='';return changed()}
   if(t){if(t.dataset.id===o.to)return drawEdges();snapshot();o.to=t.dataset.id;state.sel={pid:p.id,kind:'scene',id:s.id};return changed()}
   if(!under(u,'.sb-board')){return drawEdges()}
   const pt=toBoard(u),lane=laneAt(pt.x);
   snapshot();const created=newScene(lane,pt.x-lane.x,pt.y-HEAD-14);if(!created)return drawEdges();
   created.title=o.label&&o.label!=='Continue'?o.label:o.kind?s.options[k].label+', it fails':'New scene';o.to=created.id;
   state.sel={pid:p.id,kind:'scene',id:created.id};changed();insp.querySelector('textarea')?.focus();
  });
 }
 function pan(e){
  const x=e.clientX,y=e.clientY,l=scroller.scrollLeft,t=scroller.scrollTop;let moved=false;
  drag(e,m=>{moved=true;scroller.classList.add('panning');scroller.scrollLeft=l-(m.clientX-x);scroller.scrollTop=t-(m.clientY-y)},()=>{scroller.classList.remove('panning');if(!moved)select(null)});
 }
 scroller.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();zoom(state.zoom*(e.deltaY<0?1.1:1/1.1))},{passive:false});

 // ---- inspector ----------------------------------------------------------------------------------
 function input(parent,label,value,onInput,type='input',opts){
  const l=h(parent,'label',null,label),e=h(l,type==='long'?'textarea':type==='select'?'select':'input');
  if(type==='select')for(const [v,t] of opts)e.add(new Option(t,v));
  e.value=value??'';e.oninput=()=>onInput(e.value,e);return e;
 }
 let previewTimer=0;
 function drawInspector(){
  insp.replaceChildren();
  const sel=state.sel;
  if(sel?.kind==='scene'&&scene(sel.id))return sceneInspector(scene(sel.id));
  if(sel?.kind==='act'&&acts.some(a=>a.id===sel.id))return actInspector(acts.find(a=>a.id===sel.id));
  h(insp,'h4',null,p.title);
  h(insp,'p',null,acts.length+' act'+(acts.length===1?'':'s')+' · '+p.scenes.length+' scene'+(p.scenes.length===1?'':'s')+' · '+p.trail.length+' place'+(p.trail.length===1?'':'s'));
  h(insp,'h5',null,'How to build the story');
  for(const t of [camp?'Acts are the campaign’s legs. Click a leg’s title to rename it; drag scenes between legs. Add or join legs in Journey flow.':'Acts are chapters. Click an act’s title to rename it; drag scenes between acts.','Each choice has a dot on the right edge of its scene. Drag the dot onto another scene to link them, or onto empty space to create the next scene.','The opening scene (green) plays first. Every other scene needs a path to it.',(camp?'Drop a scene on a town above to hold it until the party reaches that town or a town after it. Scenes with no town play on the next morning. One scene plays per morning, only in this campaign.':'Drop a scene on a place above to set where it happens.')+(p.mode==='miles'?' In branching-by-mileage, a scene waits until the party reaches that place’s mile.':''),'Click a scene to edit it and see it on the game’s morning screen, before and after your edits.'])h(insp,'p',null,'• '+t);
  choicePanel.facts(insp,{p,uid,snapshot,refresh:()=>{ui.mark();drawBoard()},redraw:changed});
  if(camp&&p.scenes.length)choicePanel.deaths(insp,{p,snapshot,redraw:changed});
  if(before)h(insp,'p',null,'Cards marked NEW or EDITED differ from the '+before.label+'.');
 }
 function actInspector(a){
  const i=acts.indexOf(a);
  const head=h(insp,'h4',null,(camp?'Leg ':'Act ')+(i+1));head.style.borderLeft='5px solid '+actColor(i);head.style.paddingLeft='8px';
  if(camp){
   input(insp,'Leg name',a.leg.name||'',v=>{a.leg.name=v;a.title=v||'Leg '+(i+1);ui.mark();drawBoard()});
   const ends=p.trail.find(t=>t.id===a.leg.end)?.name;
   h(insp,'p',null,'This act is leg '+(i+1)+' of the campaign'+(ends?', ending at '+ends:'')+'. Scenes in it are organized here; in game they play by their links and towns.');
   const row=h(insp,'div','sb-row');
   btn(row,'＋ Scene in this leg',()=>{snapshot();const s=newScene(null);if(!s)return;delete s.board;s.beat=a.id;arrange(new Set([s]));state.sel={pid:p.id,kind:'scene',id:s.id};changed();reveal(s)});
   const list=p.scenes.filter(s=>s.beat===a.id);
   if(list.length){h(insp,'h5',null,'Scenes');for(const s of list)btn(insp,s.title||'Untitled scene',()=>{select({kind:'scene',id:s.id});reveal(s)})}
   return;
  }
  input(insp,'Title',a.title,v=>{a.title=v;ui.mark();drawBoard()});
  input(insp,'When it happens (notes)',a.trigger,v=>{a.trigger=v;ui.mark()});
  input(insp,'What this act is about (notes)',a.summary,v=>{a.summary=v;ui.mark()},'long');
  h(insp,'p',null,'Acts organize the story in the studio. In game, scenes play by their links and places.');
  const row=h(insp,'div','sb-row');
  if(i>0)btn(row,'◀ Earlier',()=>{snapshot();acts.splice(i,1);acts.splice(i-1,0,a);changed()});
  if(i<acts.length-1)btn(row,'Later ▶',()=>{snapshot();acts.splice(i,1);acts.splice(i+1,0,a);changed()});
  btn(row,'＋ Scene in this act',()=>{snapshot();const s=newScene(null);if(!s)return;delete s.board;s.beat=a.id;arrange(new Set([s]));state.sel={pid:p.id,kind:'scene',id:s.id};changed();reveal(s)});
  btn(row,'Delete act',()=>{
   const members=p.scenes.filter(s=>s.beat===a.id);
   if(!confirm('Delete '+(a.title||'this act')+'?'+(members.length?' Its '+members.length+' scene'+(members.length>1?'s move':' moves')+' to “Not in an act”.':'')))return;
   snapshot();acts.splice(i,1);for(const s of members){s.beat='';delete s.board}state.sel=null;changed();
  });
  const list=p.scenes.filter(s=>s.beat===a.id);
  if(list.length){h(insp,'h5',null,'Scenes');for(const s of list)btn(insp,s.title||'Untitled scene',()=>{select({kind:'scene',id:s.id});reveal(s)})}
 }
 function openStage(s){stageEditor.open({p,id:s.id,uid,snapshot,changed,undo})}
 function sceneInspector(s){
  const i=p.scenes.indexOf(s);
  const head=h(insp,'h4',null,s.title||'Untitled scene');
  if(i===0)h(head,'b','sb-tag start','Opening');
  if(diedTag(s))h(head,'b','sb-tag death',diedTag(s));
  if(change(s))h(head,'b','sb-tag '+change(s),change(s));
  const ul=h(insp,'ul');
  const listProblems=()=>{ul.replaceChildren();for(const m of issues.get(s.id)||[])h(ul,'li',null,m);ul.hidden=!ul.children.length};
  listProblems();
  const refresh=()=>{ui.mark();drawBoard();listProblems();schedulePreview()};
  input(insp,'Scene title',s.title,v=>{s.title=v;head.firstChild.textContent=v||'Untitled scene';refresh()});
  input(insp,camp?'Leg':'Act',s.beat||'',v=>{snapshot();s.beat=v;delete s.board;arrange(new Set([s]));refresh();reveal(s)},'select',[['',camp?'Not in a leg':'Not in an act'],...acts.map((a,k)=>[a.id,(camp?'Leg ':'Act ')+(k+1)+' · '+(a.title||'Untitled')])]);
  input(insp,camp?'When (a town waits until the party gets there)':'Place',camp&&s.now?NOW:s.stop||'',v=>{setPlace(s,v);drawInspector();refresh()},'select',[['',camp?'The next morning, in any town':'Any place'],...(camp&&i?[[NOW,'Right after the choice, on the same morning']]:[]),...p.trail.map((l,k)=>[l.id,(k+1)+' · '+(l.name||'Stop')+(p.mode==='miles'?' · mile '+milesTo(k):'')])]);
  if(!s.stop)input(insp,'Place name shown in game (optional)',s.location,v=>{s.location=v;refresh()});
  input(insp,'What happens (narration and dialogue)',s.setup,v=>{s.setup=v;refresh()},'long');
  input(insp,'Sky and weather (lasts about a day)',s.weather||'',v=>{snapshot();if(v)s.weather=v;else delete s.weather;refresh()},'select',[['','As it is'],...Object.entries(R.WEATHER).filter(([k,w])=>!w[3]||k===s.weather).map(([k,w])=>[k,w[0]+(w[3]?' (does not show)':'')])]);
  if(camp)stageEditor.summary(insp,{p,s,open:()=>openStage(s),remove:()=>{snapshot();delete s.stage;changed()}});
  h(insp,'h5',null,'Choices ('+s.options.length+'/4)');
  if(!s.options.length)h(insp,'p',null,'No choices: the game shows the text, then the journey ends.');
  s.options.forEach((o,k)=>{
   const box=h(insp,'div','sb-choice');
   input(box,'Choice '+(k+1),o.label,v=>{o.label=v;refresh()});
   const row=h(box,'div','sb-choice-row');
   const to=h(row,'select');to.add(new Option('Ends the journey',''));
   for(const t of p.scenes)to.add(new Option('→ '+(t.number||p.scenes.indexOf(t)+1)+' · '+(t.title||'Untitled'),t.id));
   to.value=o.to||'';to.onchange=()=>{snapshot();o.to=to.value;refresh()};to.style.flex='1';
   const seg=h(row,'span','sb-seg');seg.title='Morale of the first living traveler';
   for(const m of [-2,-1,0,1,2])btn(seg,(m>0?'+':'')+m,()=>{snapshot();o.morale=m;drawInspector();refresh()},o.morale===m?'on':'');
   btn(row,'✕',()=>{snapshot();s.options.splice(k,1);drawInspector();refresh()}).title='Remove choice';
   choicePanel(box,{p,s,o,k,uid,links:p.scenes.map((t,j)=>[t.id,(t.number||j+1)+' · '+(t.title||'Untitled')]),snapshot,refresh,redraw:()=>{drawInspector();refresh()}});
  });
  const row=h(insp,'div','sb-row');
  if(s.options.length<4)btn(row,'＋ Choice',()=>{snapshot();s.options.push({label:'Continue',to:'',morale:0});drawInspector();refresh()});
  if(i>0)btn(row,'Make opening scene',()=>{snapshot();p.scenes.splice(i,1);p.scenes.unshift(s);changed()});
  btn(row,'Duplicate',()=>{snapshot();const c=structuredClone(s);c.id=uid();delete c.number;c.title=(s.title||'Scene')+' (copy)';c.board={x:s.board.x+24,y:s.board.y+24};p.scenes.splice(i+1,0,c);state.sel={pid:p.id,kind:'scene',id:c.id};changed()});
  btn(row,'Delete',()=>remove(s));
  h(insp,'h5',null,'In game · the morning screen');
  const preview=h(insp,'div');
  h(insp,'p',null,'Drawn from a capture of the game’s morning event. The date, food and money show your party’s values; what a choice does is noted here for you and not shown in game.');
  function schedulePreview(){clearTimeout(previewTimer);previewTimer=setTimeout(drawPreview,180)}
  function drawPreview(){
   preview.replaceChildren();
   const now=shown(s,p),then=old?.get(s.id),was=then&&shown(then,before.project);
   const after=gameScreens.morning(now);
   const b=!before?null:was?gameScreens.morning(was):gameScreens.note('NOT IN THE GAME YET','This scene is new since the '+before.label+'.');
   gameScreens.compare(preview,b,after,{before:'Before · '+(before?.label||''),after:'After · your edits'});
   if(before){
    const diff=h(preview,'div','gs-diff');
    const parts=!was?['new scene']:[['place','Place'],['title','Title'],['text','Narration']].filter(([k])=>was[k]!==now[k]).map(([,t])=>t.toLowerCase());
    if(was){
     const n=Math.max(was.options.length,now.options.length);
     for(let k=0;k<n;k++){const x=was.options[k],y=now.options[k];if(!x)parts.push('choice '+(k+1)+' added');else if(!y)parts.push('choice '+(k+1)+' removed');else if(!same(x,y))parts.push('choice '+(k+1)+(x.label!==y.label?' label':'')+(x.to!==y.to?' link':'')+(x.morale!==y.morale?' morale':'')+(x.more!==y.more?' effects':''))}
    }
    h(diff,'b',null,parts.length?'Changed: ':'No changes');if(parts.length)diff.append(parts.join(', '));
    diff.append(' · compared with the '+before.label);
   }
  }
  drawPreview();
 }
 function remove(s){
  const into=p.scenes.filter(t=>t.options.some(o=>R.targets(o).includes(s.id))),after=R.partyOf(p).filter(m=>m.death===s.id);
  if(!confirm('Delete “'+(s.title||'this scene')+'”?'+(into.length?' '+into.length+' choice'+(into.length>1?'s':'')+' leading here will end the journey instead.':'')+(after.length?' It will no longer come when '+after.map(m=>m.name).join(' or ')+' dies.':'')))return;
  snapshot();
  for(const t of into)for(const o of t.options)R.relink(o,s.id,'');
  for(const m of after)delete m.death;
  p.scenes.splice(p.scenes.indexOf(s),1);state.sel=null;changed();
 }
 // Keyboard: one listener for whichever board is on screen.
 state.mounted={root,undo,remove:()=>{const s=state.sel?.kind==='scene'&&scene(state.sel.id);if(s)remove(s);return !!s},escape:()=>select(null)};
 drawBoard();drawInspector();if(camp&&state.play===p.id&&p.scenes.length)startPlay();
 if(saved)requestAnimationFrame(()=>{scroller.scrollLeft=saved[0];scroller.scrollTop=saved[1]});
 return root;
};
})();
