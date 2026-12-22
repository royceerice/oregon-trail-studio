import {seed,keys,unpack,describe,clamp} from '/family-state.mjs';
const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text??''});
const host=document.getElementById('familyLedger');
let latest=null;
function draw(){
 if(!relCfg||!host||host.contains(document.activeElement))return;
 const live=latest&&Date.now()-latest.time<8000;
 const title=el('strong',live?'Live camp readings':'Starting relationships');
 const caption=el('div',live?'Read from the active game event.':'Edit starting values before building. A saved pair keeps its progress. Live readings appear during camp with the Family Ledger bridge.');
 caption.style.cssText='color:var(--muted);font-size:12px;margin:6px 0 12px';
 const cards=el('div');
 cards.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(248px,1fr));gap:10px';
 keys.forEach((key,i)=>{
  const type=relCfg.pairs?.[key]||'none';
  const sample=live?unpack(latest.values[i]):null, v=sample||seed(relCfg,key);
  const card=el('div');
  card.style.cssText='border:1px solid var(--border);border-radius:10px;padding:12px;min-width:0';
  const label=key.split('_').map(j=>relCfg.slotLabels?.[j]||'Traveler '+(+j+1)).join(' & ');
  const sub=el('div',live&&!sample?'No reading':describe(type,v));
  sub.style.cssText='margin:5px 0 9px;color:var(--accent);font-size:12px';
  card.append(el('strong',label),sub);
  if(!live||sample)for(const [field,color] of [['bond','#4cb79b'],['tension','#e89c56'],['spark','#ec819f']]){
   const row=el('label',field[0].toUpperCase()+field.slice(1));
   row.style.cssText='display:grid;grid-template-columns:58px 1fr 30px;gap:7px;align-items:center;font-size:12px';
   const input=el(live?'progress':'input'), val=el('span',v[field]);
   if(!live)input.type='range';
   input.min=0;input.max=100;input.value=v[field];input.style.cssText='width:100%;accent-color:'+color;
   input.disabled=field==='spark'&&['siblings','parent_child','child_parent'].includes(type);
   input.oninput=()=>{
    const n=clamp(input.value);
    ((relCfg.startMeters??={})[key]??={})[field]=n;
    val.textContent=n;sub.textContent=describe(type,seed(relCfg,key));
   };
   row.append(input,val);card.append(row);
  }
  cards.append(card);
 });
 const reset=el('button','Use defaults for all six pairs');
 reset.type='button';reset.style.marginTop='10px';
 reset.onclick=()=>{relCfg.startMeters={};reset.blur();draw()};
 host.replaceChildren(title,caption,cards,...live?[]:[reset]);
}
window.renderFamilyLedger=draw;
draw();
let polling=false;
setInterval(async()=>{
 if(polling||document.hidden||!host.getClientRects().length)return;
 polling=true;
 try{
  const before=latest;
  latest=await (await fetch('/api/relationships/readings',{cache:'no-store'})).json();
  if(latest||before)draw();
 }catch{latest=null;draw()}finally{polling=false}
},2500);
