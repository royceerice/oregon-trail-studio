// "What it does" for one choice in the Story map inspector (story-board.js): effects, the text shown
// afterwards, luck / skill / "depends on", the other outcome, and who may choose it. The rules, limits
// and words are scene-rules.mjs (window.sceneRules); scene-effects.mjs turns them into game events.
//   choicePanel(host, {p, s, o, k, uid, links, snapshot, refresh, redraw})
//     links: [[scene id, label]] for the other outcome's "leads to"; snapshot() before a change that
//     undo should cover; refresh() after a value changed; redraw() when the controls themselves change.
//   choicePanel.facts(host, {p, uid, snapshot, refresh, redraw}) lists what the story remembers.
//   choicePanel.deaths(host, {p, snapshot, redraw}) sets which scene comes when a traveler has died.
const choicePanel=(()=>{
const css=document.createElement('style');css.textContent=`
.cp{margin-top:6px;border-top:1px solid #322b22;padding-top:4px}
.cp>summary{cursor:pointer;color:#e8c98f;font-size:12px;padding:3px 0;line-height:1.4}
.cp>summary small{color:var(--muted);font-size:11px}
.cp h6{margin:10px 0 4px;font-size:11px;color:var(--muted);font-weight:700}
.cp-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:4px 0;padding:4px 6px;background:#1a1713;border-radius:6px;font-size:12px}
.cp-row select,.cp-row input:not([type=checkbox]){padding:4px 5px!important;font-size:12px!important;color:var(--text);max-width:150px}
.cp-row input[type=number]{width:62px}
.cp-row input[type=checkbox]{width:auto!important;margin:0}
.cp-row label{display:inline-flex!important;align-items:center;gap:4px;margin:0!important;color:var(--muted)}
.cp-row .cp-x{margin:0 0 0 auto!important;padding:2px 7px!important}
.cp-else{border-left:3px solid #ef6f6c;padding-left:8px;margin-top:8px}
.cp-note{color:#e8c98f!important;font-size:12px}
.cp textarea{min-height:48px!important}
.sb-port.fail{color:#ffb3ad}.sb-port.fail .sb-dot{background:#ef6f6c}.sb-port.fail .sb-dot.end{background:#14120f;border-color:#ef6f6c}
.sb-does{padding:0 22px 6px 10px;color:#e8c98f;font-size:11px;line-height:1.35}
`;document.head.append(css);
const el=(parent,tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e};
const open=new Set(); // panels opened by hand, by scene id and choice

function select(row,value,options,onChange,title){
 const e=el(row,'select');for(const [v,t] of options)e.add(new Option(t,v));
 e.value=value;if(title)e.setAttribute('aria-label',title);e.onchange=()=>onChange(e.value);return e;
}
function number(row,value,min,max,onInput,title){
 const e=el(row,'input');e.type='number';e.min=min;e.max=max;e.step=1;e.value=value;e.setAttribute('aria-label',title);
 e.oninput=()=>onInput(e.value.trim()===''?NaN:Number(e.value));return e;
}
const remove=(row,fn)=>{const b=el(row,'button','✕','cp-x');b.type='button';b.title='Remove';b.onclick=fn};
const pairs=o=>Object.entries(o);

function panel(host,x){
 const R=window.sceneRules,{p,s,o,k,snapshot,refresh,redraw}=x,facts=()=>p.facts||[],own=()=>R.storyItems(p);
 const party=()=>R.partyOf(p),kinds=pairs(R.NEED_KINDS).filter(([k])=>k!=='person'||party().length); // only a fixed party has names
 const itemList=id=>[...(R.itemName(id,own())?[]:[[id,'Choose an item…']]),...own().map(i=>[i.id,(i.name||'(no name)')+' · this story']),...pairs(R.ITEMS)];
 const id=s.id+'#'+k,box=el(host,'details',null,'cp'),head=el(box,'summary');
 box.open=open.has(id);head.onclick=()=>box.open?open.delete(id):open.add(id); // before the click opens or closes it
 const title=()=>{head.replaceChildren('What it does ');el(head,'small',R.choiceText(o,facts(),R.partyOf(p),own())||'· nothing beyond morale yet')};
 title();
 const edit=fn=>v=>{snapshot();fn(v);title();refresh()};      // a value
 const shape=fn=>v=>{snapshot();fn(v);redraw()};               // adds, removes or changes controls
 const signed=(row,e,words)=>{                                 // "gains 5" / "loses 5" for a signed value
  select(row,e.value<0?'-':'+',[['+',words[0]],['-',words[1]]],shape(v=>{e.value=Math.abs(e.value||1)*(v==='-'?-1:1);if(e.value>0)delete e.upTo}),'Gain or lose');
 };
 const amount=(row,e,max)=>number(row,Math.abs(e.value),1,max,edit(v=>{e.value=e.value<0?-v:v}),'Amount');
 const factPick=(row,e)=>{
  select(row,e.fact,[...(facts().some(f=>f.id===e.fact)?[]:[[e.fact,'Choose…']]),...facts().map(f=>[f.id,f.name||'(no name)']),['+','＋ Something new…']],shape(v=>{
   if(v==='+'){p.facts??=[];const f={id:x.uid(),name:'Fact '+(p.facts.length+1)};p.facts.push(f);v=f.id}
   e.fact=v;
  }),'What to remember');
  const f=facts().find(f=>f.id===e.fact);
  if(f&&/^Fact \d+$/.test(f.name)){ // just made: name it here (later: the list under the story's own panel)
   const n=el(row,'input');n.value=f.name;n.placeholder='Name';n.setAttribute('aria-label','Name');n.oninput=()=>{f.name=n.value;title();refresh()}}
 };
 // Who leaves or comes back: by name when the campaign has a fixed party, otherwise the game picks.
 const personPick=(row,e)=>{
  const party=R.partyOf(p),named=e.person!=null,gone=named&&!(e.person>1&&e.person<=party.length);
  if(party.length>1||named)select(row,e.person??'',[...(gone?[[e.person,'Choose who…']]:[]),['',R.ANYONE[e.kind]],...party.slice(1).map((m,i)=>[i+2,R.personName(i+2,party)])],
   shape(v=>{if(v==='')delete e.person;else e.person=+v}),e.kind==='leave'?'Who leaves':'Who comes back');
  else el(row,'span',R.ANYONE[e.kind]);
  if(e.kind==='return')el(row,'span','if they left earlier');
  if(p.mode==='campaign'&&!party.length)el(row,'span','· give the campaign a fixed party to choose who').style.color='var(--muted)';
 };
 function effects(host,list,store=()=>{}){
  list.forEach((e,i)=>{
   const row=el(host,'div',null,'cp-row');
   select(row,e.kind,pairs(R.EFFECT_KINDS),shape(v=>{list[i]=R.newEffect(v,facts())}),'Effect');
   if(e.kind==='money'){signed(row,e,['gains $','loses $']);amount(row,e,R.LIMITS.money)}
   if(e.kind==='item'){signed(row,e,['gains','loses']);amount(row,e,R.LIMITS.item);select(row,e.item,itemList(e.item),edit(v=>{e.item=v}),'Item')}
   if((e.kind==='money'||e.kind==='item')&&e.value<0){
    const l=el(row,'label'),c=el(l,'input');c.type='checkbox';c.checked=!!e.upTo;l.append('or all they have');
    c.onchange=shape(()=>{if(c.checked)e.upTo=true;else delete e.upTo});
   }
   if(e.kind==='stat'){signed(row,e,['raises','lowers']);select(row,e.stat,pairs(R.STATS),edit(v=>{e.stat=v}),'Stat');el(row,'span','by');amount(row,e,R.LIMITS.stat);el(row,'span','for');select(row,e.who,pairs(R.WHO),edit(v=>{e.who=v}),'Who')}
   if(e.kind==='time'){amount(row,e,R.LIMITS.time);el(row,'span','hours')}
   if(e.kind==='wagon'){signed(row,e,['repairs','damages']);amount(row,e,R.LIMITS.wagon);el(row,'span','parts')}
   if(e.kind==='leave'||e.kind==='return')personPick(row,e);
   if(e.kind==='fact'){factPick(row,e);select(row,e.op,[['set','becomes'],['add','changes by']],edit(v=>{e.op=v}),'How');number(row,e.value,-R.LIMITS.fact,R.LIMITS.fact,edit(v=>{e.value=v}),'Number')}
   remove(row,shape(()=>{list.splice(i,1);store(list)}));
  });
  if(list.length<R.LIMITS.effects)select(el(host,'div',null,'cp-row'),'',[['','＋ Add an effect…'],...pairs(R.EFFECT_KINDS)],shape(v=>{if(v){list.push(R.newEffect(v,facts()));store(list)}}),'Add an effect');
 }
 function need(row,n){
  if(n.kind==='person'){
   const list=party().map((m,i)=>[i+1,R.personName(i+1,party())]);
   select(row,n.person,[...(list.some(([i])=>i===n.person)?[]:[[n.person,'Choose who…']]),...list],edit(v=>{n.person=+v}),'Traveler');
   select(row,n.state,pairs(R.PERSON_STATE),edit(v=>{n.state=v}),'How they are');
   return;
  }
  if(n.kind==='item')select(row,n.item,itemList(n.item),edit(v=>{n.item=v}),'Item');
  if(n.kind==='stat')select(row,n.stat,pairs(R.STATS),edit(v=>{n.stat=v}),'Stat');
  if(n.kind==='fact')factPick(row,n);
  select(row,n.op,[['atLeast','at least'],['below','less than'],...(n.kind==='money'||n.kind==='stat'?[]:[['is','exactly']])],edit(v=>{n.op=v}),'Compare');
  number(row,n.value,n.kind==='fact'?-R.LIMITS.fact:0,n.kind==='party'?4:R.LIMITS[n.kind],edit(v=>{n.value=v}),'Number');
  if(n.kind==='money')el(row,'span','dollars');
 }
 const text=(host,get,set,label)=>{
  const l=el(host,'label',label),t=el(l,'textarea');t.value=get()||'';t.maxLength=R.LIMITS.result;
  t.onfocus=()=>snapshot();t.oninput=()=>{set(t.value);refresh()};
 };

 const played=o.chance?.kind==='game',paid4=played&&o.chance.stake>0,hunts=played&&o.chance.game==='hunt';
 el(box,'h6',paid4?'When they leave with more than they put in':hunts?'When they bring something down':played?'When they win':'When it works');
 // The list is stored on the choice once it holds something, so untouched stories stay as saved.
 effects(box,o.effects||[],list=>{if(list.length)o.effects=list;else delete o.effects});
 text(box,()=>o.result,v=>{if(v)o.result=v;else delete o.result},'What the player reads afterwards (optional)');

 el(box,'h6','How it turns out');
 const c=o.chance,row=el(box,'div',null,'cp-row');
 select(row,c?.kind||'',[['','Always works'],['luck','Luck'],['skill','Skill check'],['game','Minigame'],['if','Depends on something']],shape(v=>{
  if(!v){delete o.chance;return}
  const {to,effects,result}=c||{};o.chance={...R.newChance(v,facts()),...(c?{to,effects,result}:{}),...(c?.percent&&(v==='luck'||v==='game')?{percent:c.percent}:{})};
 }),'How it turns out');
 if(c?.kind==='luck'){number(row,c.percent,1,99,edit(v=>{c.percent=v}),'Chance in percent');el(row,'span','% of the time')}
 if(c?.kind==='skill'){select(row,c.stat,R.SKILLS.map(x=>[x,R.STATS[x]]),edit(v=>{c.stat=v}),'Skill');select(row,c.difficulty,pairs(R.DIFFICULTY),edit(v=>{c.difficulty=v}),'Difficulty');el(row,'span','tried by');select(row,c.who,pairs(R.TESTED),edit(v=>{c.who=v}),'Who tries')}
 if(c?.kind==='game'){
  const G=window.tableGames;
  select(row,c.game,[...(G.isGame(c.game)?[]:[[c.game,'Choose a minigame…']]),...pairs(G.GAMES).map(([k,g])=>[k,g.name])],shape(v=>{const {percent,stake}=c;for(const k in G.GAMES[c.game]?.start)delete c[k];Object.assign(c,G.newGame(v),percent?{percent}:{},stake&&G.GAMES[v].paid?{stake}:{})}),'Minigame');
  if(hunts){
   const tick=(label,k)=>{const l=el(row,'label'),b=el(l,'input');b.type='checkbox';b.checked=!!c[k];l.append(label);b.onchange=edit(()=>{c[k]=b.checked})};
   select(row,c.animal,pairs(G.ANIMALS).map(([k,a])=>[k,a[0]]),edit(v=>{c.animal=v}),'Animal');
   select(row,c.place||'',pairs(G.PLACES),edit(v=>{c.place=v}),'Where they hunt');
   tick('they keep the meat and pelts','keep');
  }
  if(G.GAMES[c.game]?.paid&&G.GAMES[c.game].luck)select(row,c.stake?'money':'story',[['money','for money'],['story','for what the story gives']],shape(v=>{c.stake=v==='money'?5:0;c.percent||=50}),'What they play for');
  if(c.stake){el(row,'span','$');number(row,c.stake,G.STAKE.min,G.STAKE.max,edit(v=>{c.stake=v}),'Dollars a round');el(row,'span',G.GAMES[c.game]?.round||'a round')}
  else if(G.GAMES[c.game]?.luck){number(row,c.percent,1,99,edit(v=>{c.percent=v}),'Chance to win in percent');el(row,'span','% of the players win')}
  el(box,'p',c.stake?'The game takes and pays the money itself, and the player stops when they like. Add money below only for something extra.':hunts?'The game’s own hunting: the best shot of the party goes, and it needs ammunition. The play-through only asks how it went.':'A few free rounds. What they win or lose is what you write below.','cp-note');
 }
 if(c?.kind==='if'){select(row,c.need.kind,kinds,shape(v=>{c.need=R.newNeed(v,facts())}),'Depends on');need(row,c.need)}
 if(c){
  const other=el(box,'div',null,'cp-else');
  el(other,'h6',c.kind==='if'||paid4?'Otherwise':hunts?'When they come back with nothing':played?'When they lose':'When it does not work');
  const to=el(other,'div',null,'cp-row');el(to,'span','Leads to');
  select(to,c.to||'',[['','Ends the journey'],...x.links],shape(v=>{c.to=v}),'Leads to');
  c.effects??=[];effects(other,c.effects);
  text(other,()=>c.result,v=>{c.result=v},'What the player reads then (optional)');
 }

 el(box,'h6','Who may choose it');
 const needs=o.needs||[];
 needs.forEach((n,i)=>{
  const r=el(box,'div',null,'cp-row');
  select(r,n.kind,kinds,shape(v=>{needs[i]=R.newNeed(v,facts())}),'Requirement');need(r,n);
  remove(r,shape(()=>{needs.splice(i,1);if(!needs.length)delete o.needs}));
 });
 if(needs.length<R.LIMITS.needs)select(el(box,'div',null,'cp-row'),'',[['','＋ Add a requirement…'],...kinds],shape(v=>{if(v)(o.needs??=[]).push(R.newNeed(v,facts()))}),'Add a requirement');
 const paid=R.costs(o);
 if(paid.length)el(box,'p','Because of what it can cost, it also needs '+paid.map(n=>R.needText(n,facts(),own(),party())).join(' and ')+'.','cp-note');
 if(R.gates(o).length){
  const l=el(el(box,'div',null,'cp-row'),'label'),b=el(l,'input');b.type='checkbox';b.checked=!!o.hide;l.append('Hide it from players who cannot choose it (otherwise it is greyed out)');
  b.onchange=edit(()=>{if(b.checked)o.hide=true;else delete o.hide});
 }
 return box;
}

// Everything the story remembers, with where it is used. Renaming keeps saves; removing needs it unused.
function facts(host,{p,uid,snapshot,refresh,redraw}){
 const list=p.facts||[];
 const used=id=>p.scenes.filter(s=>s.options.some(o=>JSON.stringify([o.effects,o.needs,o.chance]).includes(JSON.stringify(id)))).length;
 el(host,'h5','What this story remembers ('+list.length+')');
 el(host,'p','A number that starts at 0, such as “Kept the suitcase” or “Sanity”. Choices can change it and later choices can depend on it.');
 list.forEach((f,i)=>{
  const row=el(host,'div',null,'cp-row'),n=el(row,'input'),count=used(f.id);
  n.value=f.name;n.setAttribute('aria-label','Name');n.onfocus=()=>snapshot();n.oninput=()=>{f.name=n.value;refresh()};
  el(row,'span',count?'in '+count+' scene'+(count===1?'':'s'):'not used yet');
  if(!count)remove(row,()=>{snapshot();list.splice(i,1);if(!list.length)delete p.facts;redraw()});
 });
 const b=el(host,'button','＋ Something to remember');b.type='button';
 b.onclick=()=>{snapshot();(p.facts??=[]).push({id:uid(),name:'Fact '+(list.length+1)});redraw()};
}
// Which scene comes next when a traveler has died. Without one the story goes on as written.
function deaths(host,{p,snapshot,redraw}){
 const R=window.sceneRules,party=R.partyOf(p);if(party.length<2)return;
 el(host,'h5','If a traveler dies');
 el(host,'p','Travelers can die of illness, hunger or accidents. The scene you choose here then comes on the next morning, once, instead of the one that was due. Without one the story goes on as if they were still there.');
 party.forEach((m,i)=>{
  const row=el(host,'div',null,'cp-row');el(row,'span','If '+R.personName(i+1,party)+' dies');
  const lost=m.death&&!p.scenes.some(s=>s.id===m.death);
  select(row,m.death||'',[['','the story goes on as written'],...(lost?[[m.death,'Choose a scene…']]:[]),...p.scenes.map(s=>[s.id,(s.number?s.number+' ':'')+(s.title||'Untitled scene')])],v=>{snapshot();if(v)m.death=v;else delete m.death;redraw()},'If '+R.personName(i+1,party)+' dies');
 });
}
return Object.assign(panel,{facts,deaths,show:(s,k)=>open.add(s.id+'#'+k)});
})();
