// Data only. No project text is evaluated as Lua.
export function gameTrail(p){
 if(p.mode!=='independent'||!Array.isArray(p.trail)||!Array.isArray(p.routes)||p.trail.length<2||p.trail.length>300||!p.routes.length||p.routes.length>1200)throw Error('Choose an independent trail with towns and roads.');
 const ids=new Map(),roads=new Set(),lines=['TRAIL1'];
 const label=(value,fallback='')=>String(value||fallback).replace(/[\x00-\x1f|]/g,' ').trim().slice(0,100)||fallback;
 for(const t of p.trail){
  if(typeof t.id!=='string'||!t.id||ids.has(t.id)||!label(t.name)||![t.x,t.y].every(x=>Number.isFinite(x)&&x>=0&&x<=100))throw Error('Check town names, IDs and coordinates.');
  ids.set(t.id,ids.size+1);
  lines.push(['T',t.x,t.y,label(t.name),label(t.arrival,'-')].join('|'));
 }
 const seen=new Set([p.trail[0].id]);
 for(const r of p.routes){
  if(!r.id||roads.has(r.id)||!ids.has(r.from)||!ids.has(r.to)||r.from===r.to||!Number.isSafeInteger(+r.miles)||+r.miles<1)throw Error('Check road IDs, endpoints and whole miles.');
  roads.add(r.id);
  lines.push(['R',ids.get(r.from),ids.get(r.to),+r.miles,label(r.road,'Road')].join('|'));
 }
 for(const id of seen)for(const r of p.routes)if(r.from===id)seen.add(r.to);
 if(seen.size!==ids.size)throw Error('Every town needs a road from the departure network.');
 return lines.join('\n')+'\nEND\n';
}
