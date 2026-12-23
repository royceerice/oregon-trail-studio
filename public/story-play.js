// Playing a campaign's story in the Story map (story-board.js): the opening scene on the game's morning
// screen (game-screens.js), with buttons that work. Money, items, remembered facts, luck and requirements
// follow the rules in scene-rules.mjs (playStory, roll), with the party's own starting numbers and the
// game's own odds for skill checks (/api/campaign-catalog, "play"). A minigame is played page by page with the
// same steps as in the game (table-games.mjs); its end is one step of the play.
//   const play=storyPlay(host, {p, show, close})
//     show(scene) marks the scene on the board; play.draw() after an edit: the steps so far are replayed.
// Not here: travel between scenes, food, illness and shops. The party only changes by its choices, and by the
// button "dies" next to a traveler: a step {death: place in the party}, to see what the story does then.
const storyPlay=(()=>{
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.sp{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:14px;background:var(--panel);border:1px solid var(--accent);border-radius:12px;padding:12px 14px;font-size:13px}
@media(max-width:1000px){.sp{grid-template-columns:1fr}}
.sp-bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.sp-bar b{flex:1;font-size:14px}.sp-bar button{margin:0!important}
.sp .gs-btn{cursor:pointer}.sp .gs-btn:hover,.sp .gs-btn:focus-visible{border-color:#fff;outline:none}
.sp .gs-btn.off{background:#3a3d49;border-color:#4b4f5e;color:#8d919f;cursor:not-allowed}
.sp-last{margin:8px 0 0;line-height:1.5;color:var(--muted)}.sp-last b{color:#e8c98f}.sp-last button{margin:0 0 0 6px!important;padding:2px 8px!important;font-size:12px}
.sp-state h5{margin:0 0 4px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.sp-state dl{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:0 0 12px}.sp-state dt,.sp-state dd{margin:0;padding:1px 4px}
.sp-state dd{text-align:right;font-variant-numeric:tabular-nums}.sp-state .new{background:#4b3a1c;border-radius:4px;color:#ffe0a0}
.sp-state .dead{color:#ef9a94}.sp-state li button{margin:0 0 0 6px!important;padding:1px 7px!important;font-size:11px}.sp-state ul{list-style:none;margin:0 0 12px;padding:0}.sp-state li{padding:1px 4px}
.sp-state .zero{color:var(--muted)}.sp-state s{color:var(--muted)}
.sb-node.playing{box-shadow:0 0 0 3px #5fe36a,0 6px 18px rgba(0,0,0,.5)}
`}));
const el=(parent,tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e};
const button=(host,text,fn,cls)=>{const b=el(host,'button',text,cls);b.type='button';b.onclick=fn;return b};
let game=null,loading=null; // the game's tables, fetched once
const runs=new Map();       // per project: {steps, page (the result page is on screen), over (past the ending scene),
                            //   game: a minigame in progress {choice, rules (its chance as text), play, now (its page)}}

return function(host,{p,show,close}){
 const R=window.sceneRules,run=runs.get(p.id)||runs.set(p.id,{steps:[],page:false,over:false}).get(p.id);
 const box=el(host,'div',null,'sp');box.dataset.section='Play';
 const main=el(box,'div'),side=el(box,'aside',null,'sp-state');
 const names=p.campaign?.party?.length?p.campaign.party.map(m=>m.name):['Leader','Traveler 2','Traveler 3','Traveler 4'];
 // Leader's stats that a choice or a test asks for.
 const asked=()=>[...new Set(p.scenes.flatMap(s=>s.options.flatMap(o=>[...(o.needs||[]),...(o.chance?.kind==='if'?[o.chance.need]:[])])).filter(n=>n?.kind==='stat').map(n=>n.stat))];
 const at=steps=>R.playStory(p,steps,R.playStart(p,game));
 const restart=()=>{run.steps=[];run.page=run.over=false;run.game=null;draw()};

 function draw(){
  main.replaceChildren();side.replaceChildren();
  if(!game){
   el(main,'p','Loading…');
   loading??=fetch('/api/campaign-catalog').then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);game=d.play}).finally(()=>{loading=null});
   loading.then(()=>{if(box.isConnected)draw()}).catch(e=>{main.replaceChildren();el(main,'p','Cannot play right now. '+e.message)});
   return;
  }
  let now=at(run.steps);
  if(now.done.length<run.steps.length){run.steps=run.steps.slice(0,now.done.length);run.page=run.over=false} // the story was edited
  if(now.scene?.options.length||run.page)run.over=false;
  const w=now.world,s=run.over?null:now.scene,last=now.done.at(-1),died=last?.step.death,way=last&&!died?R.outcomes(last.option)[last.step.failed?1:0]:null,party=R.partyOf(p);
  if(run.page&&!way?.result.trim())run.page=false;
  const here=run.page?last.scene:s;
  if(run.game&&(run.page||!s||JSON.stringify(s.options[run.game.choice]?.chance)!==run.game.rules))run.game=null; // the story was edited
  show(here);
  const bar=el(main,'div',null,'sp-bar');
  el(bar,'b',!p.scenes.length?'No scenes yet':run.game?window.tableGames.GAMES[s.options[run.game.choice].chance.game].name:run.page?'After the choice':s?'Scene '+(now.done.filter(d=>d.option).length+1)+' of this play'+(s.number?' · '+s.number:''):'The end');
  const back=button(bar,'← Back',()=>{if(run.game)run.game=null;else if(run.over)run.over=false;else if(run.page||!way?.result.trim()){run.steps.pop();run.page=false}else run.page=true;draw()});back.disabled=!last&&!run.over&&!run.game;
  button(bar,'Restart',restart).disabled=!last&&!run.over&&!run.game;
  button(bar,'✕ Close',close);

  const place=x=>p.trail.find(t=>t.id===x.stop)?.name||x.location||'';
  const money='$ '+(w.money+(run.game?run.game.play.net:0)),date='Morning '+R.morningOf(now.done,run.page?null:s);
  let frame,shown=[];
  if(run.page)frame=gameScreens.morning({text:way.result,options:[{label:'Continue'}],hints:false,money,date});
  else if(run.game)frame=gameScreens.morning({text:run.game.now.page,options:run.game.now.options.map(x=>({label:x.text})),hints:false,money,date});
  else if(s){
   shown=s.options.map((o,i)=>({o,i,open:R.allowed(o,w)})).filter(x=>x.open||!x.o.hide);
   frame=gameScreens.morning({place:place(s),title:s.title,text:s.setup,options:shown.map(x=>({label:x.o.label})),hints:false,money,date});
  }else frame=gameScreens.note('THE END',p.campaign?.success||'The journey is over.');
  main.append(frame);
  // What happens before the text (stage-rules.mjs) plays once; then the page is there.
  if(s?.stage?.length&&!run.page&&!run.game){
   const key=run.steps.length+' '+s.id,watch=()=>{frame.hidden=true;again.hidden=true;frame.after(stageEditor.player(main,{p,s,done:()=>{run.watched=key;frame.hidden=false;again.hidden=false}}))};
   const again=button(bar,'▶ Stage',watch);again.title='Play again what happens before the text';
   if(run.watched!==key)watch();
  }
  const act=(b,fn)=>{b.setAttribute('role','button');b.tabIndex=0;b.onclick=fn;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();fn()}}};
  const buttons=[...frame.querySelectorAll('.gs-btn')];
  // On to the minigame's next page, or to the end of it: then it is one step, with the money it made or cost.
  const goOn=()=>{
   const g=run.game,o=s.options[g.choice],t=g.now=window.tableGames.turn(g.play,w.money);
   if('end' in t){run.steps.push({choice:g.choice,...R.roll(o,w,game),items:{},...window.tableGames.ended(g.play,t)});run.game=null;run.page=true}
   draw();
  };
  if(run.page)act(buttons[0],()=>{run.page=false;draw()});
  else if(run.game)buttons.forEach((b,k)=>{
   const x=run.game.now.options[k];
   if(!x.open){b.classList.add('off');b.setAttribute('role','button');b.setAttribute('aria-disabled','true');b.title='Needs $'+x.money;return}
   act(b,()=>{window.tableGames.pick(run.game.play,x);goOn()});
  });
  else if(s&&!s.options.length)act(buttons[0],()=>{run.over=true;draw()});
  else buttons.forEach((b,k)=>{
   const {o,i,open}=shown[k];
   if(!open){b.classList.add('off');b.setAttribute('role','button');b.setAttribute('aria-disabled','true');b.title='Needs '+R.gates(o).map(n=>R.needText(n,p.facts,R.storyItems(p),party)).join(' and ');return}
   if(o.chance?.kind==='game'){act(b,()=>{run.game={choice:i,rules:JSON.stringify(o.chance),play:window.tableGames.begin(o.chance)};goOn()});return}
   act(b,()=>{run.steps.push({choice:i,...R.roll(o,w,game)});run.page=true;draw()});
  });
  if(!run.page&&!run.game&&s){
   const shut=shown.filter(x=>!x.open);
   if(s.options.length&&shut.length===shown.length)el(main,'p','Every choice is greyed out. A player would be stuck here.','sp-last').style.color='#ffb37a';
   for(const {o} of shut)el(main,'p','Greyed out: “'+o.label+'” needs '+R.gates(o).map(n=>R.needText(n,p.facts,R.storyItems(p),party)).join(' and ')+'.','sp-last');
  }
  if(died)el(main,'p',names[died-1]+' has died. '+(R.afterDeath(p).some(x=>x.person===died)?'This scene comes for it.':'No scene is set for it, so the story goes on as written.'),'sp-last');
  if(last&&!died&&!run.game){
   const line=el(main,'p',null,'sp-last'),c=last.option.chance;
   line.append('Last choice: ');el(line,'b','“'+last.option.label+'”');
   // Who really left or came back: a named person can be away already.
   const moved=[...w.moved];
   const parts=way.effects.map(e=>{
    if(e.kind!=='leave'&&e.kind!=='return')return R.effectText(e,p.facts,[],R.storyItems(p));
    const i=moved.shift(),leaves=e.kind==='leave',who=names[i??e.person-1];
    return i!=null?who+(leaves?' leaves':' comes back'):who?who+(leaves?' was away already':' was not away'):leaves?'nobody is left to leave':'nobody was away';
   });
   if(way.morale)parts.unshift((way.morale>0?'+':'−')+Math.abs(way.morale)+' Morale');
   line.append((c?' · '+R.chanceText(c,p.facts,R.storyItems(p),party)+': '+(c.kind==='game'?(c.stake&&!last.step.money?'came out even':window.tableGames.GAMES[c.game].ask?window.tableGames.GAMES[c.game].ask[last.step.failed?'lost':'won'][2]:(last.step.failed?'lost':'won')+(c.stake?' $'+Math.abs(last.step.money):'')):last.step.failed?(c.kind==='if'?'no':'it did not work'):(c.kind==='if'?'yes':'it worked')):'')+' · '+(parts.join(', ')||'nothing changed'));
   // Luck is only a roll of the dice: look at the other way without starting over.
   if(c&&c.kind!=='if')button(line,'See it go the other way',()=>{const x=last.step,G=window.tableGames;x.failed=!x.failed;if(c.stake)[x.money,x.other]=[x.other??(x.failed?-c.stake:c.stake),x.money];
    if(c.kind==='game'&&G.GAMES[c.game].ask){const g=G.begin(c);G.pick(g,G.turn(g,0).options[+x.failed]);x.items={};Object.assign(x,G.ended(g,G.turn(g,0)))}
    run.page=true;draw()});
  }

  // What the party has and what the story remembers, with the last change marked.
  const was=last?at(run.steps.slice(0,-1)).world:w;
  const table=(title,rows)=>{if(!rows.length)return;el(side,'h5',title);const dl=el(side,'dl');for(const [k,v,old] of rows){const cls=v!==old?'new':v===0?'zero':'';el(dl,'dt',k,cls);el(dl,'dd',String(v),cls)}};
  if((p.facts||[]).length)table('The story remembers',p.facts.map(f=>[f.name,w.facts[f.id]||0,was.facts[f.id]||0]));
  table('The party has',[['Money','$'+(w.money+(run.game?run.game.play.net:0)),'$'+was.money],...Object.keys({...was.items,...w.items}).filter(k=>w.items[k]||was.items[k]).map(k=>[R.itemName(k,R.storyItems(p))||k,w.items[k]||0,was.items[k]||0]),
   ...asked().map(k=>['Leader’s '+k,w.chars[0][k],was.chars[0][k]]),
   ...(w.wagon||was.wagon?[['Damaged wagon parts',w.wagon,was.wagon]]:[]),...(w.hours?[['Hours spent',w.hours,was.hours]]:[])]);
  el(side,'h5','Party');const who=el(side,'ul'),there=names.map((_,i)=>i).filter(i=>!w.left.includes(i)&&!w.dead.includes(i));
  names.forEach((n,i)=>{
   const li=el(who,'li'),dead=w.dead.includes(i);el(li,dead||w.left.includes(i)?'s':'span',n,dead?'dead':'');
   if(dead)li.append(' died');else if(w.left.includes(i))li.append(' is away');
   else if(party.length>1&&there.length>1&&s&&!s.now&&!run.page&&!run.game){const b=button(li,'dies',()=>{run.steps.push({death:i+1});run.page=false;draw()});b.title='See what the story does when '+n+' dies now'}
  });
  el(side,'p','Travel, food, illness and shops are not played here.').style.cssText='color:var(--muted);margin:0';
 }
 draw();
 return {draw,box};
};
})();
