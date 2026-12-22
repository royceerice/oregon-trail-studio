// "Story from a script" in the Journey Workshop: pick one of the story scripts that come with the Studio
// (docs/stories) or a script file of your own, and get a campaign project (story-import.mjs on the server).
//   storyImport(host, {done, cancel})  the page to pick a script; done(project) when one was read
//   storyImport.notes(host, {p, mark, render, goStory})  what to know about an imported campaign, shown at
//     the top of its editor until the owner hides it. The notes are in p.campaign.script.
const storyImport=(()=>{
document.head.append(Object.assign(document.createElement('style'),{textContent:`
.si-list{display:grid;gap:8px;margin:12px 0}
.si-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:10px 12px;background:#24211c;border:1px solid #4a3f30;border-radius:8px}
.si-row b{flex:1;min-width:180px;font-size:15px}.si-row small{color:var(--muted)}
.si-problems{margin:10px 0;padding-left:22px;line-height:1.55;overflow-wrap:anywhere}.si-problems li{margin:7px 0}
.si-note{border-left:4px solid #5ea3f8;padding:2px 12px;margin:12px 0}
.si-note.warning{border-color:#ffb37a;background:#2a2018;padding:8px 12px;border-radius:0 8px 8px 0}
.si-note strong{display:block;margin-bottom:2px}.si-note.warning strong{color:#ffb37a}
.si-note p{margin:3px 0!important;color:var(--muted)}.si-note ul{margin:6px 0;padding-left:20px;line-height:1.6}
`}));
const el=(parent,tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e};
const button=(host,text,fn,cls)=>{const b=el(host,'button',text,cls);b.type='button';b.onclick=fn;return b};
const ask=async(url,body)=>{
 const r=await fetch(url,body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),d=await r.json();
 if(!r.ok)throw Error(d.error||'The Studio did not answer.');
 return d;
};

function page(host,{done,cancel}){
 const box=el(host,'div',null,'sheet');box.dataset.section='Import';
 el(box,'h3','Story from a script');
 el(box,'p','A script is a text file with a whole story in it: towns, roads, scenes and choices. Pick one and it becomes a campaign of its own, which you can change and play like any other. Picking the same script again makes a new campaign and leaves the first one alone.');
 const result=el(box,'div');result.setAttribute('role','status');
 const list=el(box,'div',null,'si-list');
 let busy=false;
 async function read(name,body){
  if(busy)return;
  busy=true;result.replaceChildren();el(result,'p','Reading '+name+'…');
  try{
   const r=await ask('/api/story-import',body);
   if(!result.isConnected)return;
   if(r.ok)return done(r.project);
   result.replaceChildren();
   const n=r.problems.length;
   el(result,'strong',name+' cannot be used yet. '+(n===1?'One thing needs fixing:':n+' things need fixing:')).style.color='#ffb37a';
   const ul=el(result,'ol',null,'si-problems');for(const m of r.problems)el(ul,'li',m);
   el(result,'p','Change the script in a text editor, save it, and pick it here again. Nothing was added to your projects.');
   result.scrollIntoView({block:'nearest'});
  }catch(e){result.replaceChildren();el(result,'p','Could not read '+name+'. '+e.message)}
  finally{busy=false}
 }
 const wait=el(list,'p','Looking for scripts…');
 ask('/api/story-scripts').then(({scripts})=>{
  wait.remove();
  if(!scripts.length)el(list,'p','No scripts came with this Studio. Choose a file below.');
  for(const s of scripts){
   const row=el(list,'div',null,'si-row');
   el(row,'b',s.title);el(row,'small',s.scenes+' scenes · '+s.choices+' choices');
   button(row,'Make a campaign',()=>read(s.title,{file:s.file}),'primary').setAttribute('aria-label','Make a campaign from '+s.title);
  }
 }).catch(e=>{wait.textContent='Could not list the scripts. '+e.message});
 const file=el(box,'input');file.type='file';file.accept='.md,.txt,text/markdown,text/plain';file.hidden=true;
 file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;if(f.size>2000000)return void el(result,'p','That file is too big to be a story script.');read(f.name,{name:f.name,text:await f.text()})};
 button(box,'Choose a script file…',()=>file.click());
 button(box,'Cancel',cancel);
}

page.notes=(host,{p,mark,render,goStory})=>{
 const script=p.campaign?.script;if(!script)return;
 const box=el(host,'div',null,'sheet');box.dataset.section='Import notes';
 el(box,'h3','Made from a script'+(script.file?' · '+script.file:''));
 el(box,'p','All scenes, choices, towns and roads are in. Play the story in the Story map first. It has not been tried in the game.');
 button(box,'Go to the Story map',goStory,'primary');
 button(box,'Hide these notes',()=>{delete p.campaign.script;mark();render()});
 for(const n of script.notes||[]){
  const note=el(box,'div',null,'si-note '+(n.level==='warning'?'warning':'info'));
  el(note,'strong',n.title);el(note,'p',n.text);
  if(n.list?.length){const ul=el(note,'ul');for(const t of n.list)el(ul,'li',t)}
 }
};
return page;
})();
