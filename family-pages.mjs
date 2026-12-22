// UE's event widget only paints six enabled choices. Leave stock events alone.
export function paginate(event){
 const nodes=event.Nodes;
 let serial=23000;
 const put=(kind,n)=>{
  while(nodes[kind+'#'+serial])serial++;
  const key=kind+'#'+serial++;
  nodes[key]=n;
  return key;
 };
 const link=(Text,NextNode)=>({Text,NextNode,EditorPosition:[0,0]});
 const aliases=new Map();
 for(const [id,menu] of Object.entries(nodes)){
  const title=Array.isArray(menu.Text)?menu.Text[0]:menu.Text;
  if(!title?.startsWith?.('E_Life_')||!(menu.MenuOptions?.length>6))continue;
  const rest=menu.MenuOptions.slice();
  const pages=[];
  while(rest.length)pages.push(rest.splice(0,5));
  const pageIds=pages.map((_,i)=>i?put('MenuSelect',{...menu}):id);
  let next;
  for(let i=pages.length-1;i>=0;i--){
   const opts=pages[i];
   const visible=opts.every(o=>o.Condition)&&opts.map(o=>o.Condition).reduce((a,b)=>['Or',a,b]);
   const page=pageIds[i];
   const more=title==='E_Life_Main'?'E_Life_MoreCamp':'E_Life_More';
   nodes[page].MenuOptions=[...opts,next?link(more,next):link('E_Life_First',id)];
   next=visible&&next?put('IfElse',{Condition:visible,SuccessNext:page,Next:next,EditorPosition:[0,0]}):page;
  }
  if(next!==id)aliases.set(id,next);
 }
 // A visibility gate must bypass an empty first page on entry and on return.
 for(const [key,n] of Object.entries(nodes)){
  for(const field of ['Next','SuccessNext','OnFailed']){
   if(aliases.has(n[field])&&aliases.get(n[field])!==key)n[field]=aliases.get(n[field]);
  }
  for(const opt of n.MenuOptions||[])if(aliases.has(opt.NextNode))opt.NextNode=aliases.get(opt.NextNode);
 }
 return event;
}
