import fs from 'node:fs';
import assert from 'node:assert/strict';
const load=name=>JSON.parse(fs.readFileSync('work/'+name+'.json'));
const root='work/family-release/',dest=root+'captures/';
fs.mkdirSync(dest,{recursive:true});
const list=load('screen-list').map((p,i)=>({...p,index:i+23}));
for(const [i,p] of load('retry-list').entries()){
 const v={...p,index:i===0?114:132+i};
 if(i<4)list[i]=v;else list.push(v);
}
assert.equal(list.length,105);
const audit=load('pixel-check');
const count={};
let html='<!doctype html><meta charset=utf-8><title>Family Ledger | Offscreen review</title><style>body{background:#192528;color:#f6efdc;font:16px system-ui;max-width:1440px;margin:28px auto;padding:0 3vw}input{font:inherit;width:100%;padding:12px;box-sizing:border-box;border-radius:8px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr));gap:24px}a{color:#ffc379;text-decoration:none}img{width:100%;border-radius:10px}header{position:sticky;top:0;background:#192528;padding:14px 0}small{color:#adc8c8}</style><h1>Family Ledger / Screen review</h1><p>105 native game captures at 1280 × 720. The layout test shows all choices on a page, including alternatives that are usually mutually exclusive. Open an image to see it at full size.</p><header><input type=search placeholder="Find a menu, activity or quest" oninput="for(const x of document.querySelectorAll(\'article\'))x.hidden=!x.textContent.toLowerCase().includes(this.value.toLowerCase())"></header><main>';
for(const [i,p] of list.entries()){
 const {name,index,buttons}=p;
 const record=audit.find(a=>a.Image===index);
 assert(record&&record.Pixels>=Math.max(100,190*buttons),JSON.stringify(p));
 const image=String(i+1).padStart(3,'0')+'-'+name+'.png';
 fs.copyFileSync('work/family-lab/profile/Saved/Screenshots/WindowsNoEditor/ScreenShot'+String(index).padStart(5,'0')+'.png',dest+image);
 const title=name.replace(/^E_(Life|Fam)_/,'').replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2');
 count[name]=(count[name]||0)+1;
 const topic=/Ring|Feast|Burn|Vows/.test(title)?'Trail Wedding':/Axle|Blame|Brace|Brawl|Truce|Allies/.test(title)?'Burying the Hatchet':/Lesson|Practice/.test(title)?'Passing the Torch':/Jealous|Glance|Promise|Fight|Lie|Test/.test(title)?'Too Flirty':buttons+' choices';
 html+='<article><a href="captures/'+image+'"><h3>'+title+(count[name]>1?' / '+count[name]:'')+'</h3><img loading="lazy" src="captures/'+image+'"></a><small>'+topic+'</small></article>';
}
fs.writeFileSync(root+'review.html',html+'</main>');
console.log('Verified and assembled',list.length,'frames');
