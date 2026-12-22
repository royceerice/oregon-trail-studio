// Shared by the Studio preview and Node compiler.
function routeScenes(p){
 return p.trail.map((l,i)=>{
  const exits=p.routes.filter(e=>e.from===l.id);
  return {id:l.id,stop:l.id,title:l.terrain||'On the trail',
    setup:l.choice||('You reach '+l.name+'.'),
    options:exits.map(edge=>{
     const next=p.trail.find(t=>t.id===edge.to);
     return {label:(edge.label||next?.name||'Missing stop')+' · '+edge.miles+' mi',to:edge.to,morale:0};
    })};
 });
}
if(typeof module!=='undefined')module.exports=routeScenes;
