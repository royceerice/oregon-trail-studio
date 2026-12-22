// Local HTML only. Labels in a mod are untrusted text.
import fs from 'node:fs';
import path from 'node:path';
const [dir] = process.argv.slice(2);
const at = file=>path.join(dir,file);
const html = text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const lines = fs.readFileSync(at('report.txt'),'utf8').trim().split(/\r?\n/);
const frames=fs.readdirSync(dir).filter(n=>/^frame-\d+\.png$/.test(n));
const total=lines.filter(l=>l.endsWith(' frame')).length;
const run=raw=>JSON.parse(raw).TrailRun?.S_OregonTrail;
const input=run(fs.readFileSync(at('input.save'),'utf8'));
const runs=fs.existsSync(at('saves.txt'))?fs.readFileSync(at('saves.txt'),'utf8').split(/\r?\n/).filter(Boolean).map(run).filter(Boolean):[];
const displaced=input.Inventory.filter(i=>i.Position.some(n=>n<0));
const checks=[];
if(displaced.length && lines.some(l=>l.endsWith(' REPACK'))){
 for(const item of displaced){
  const found=runs.find(r=>r.Inventory.some(i=>i.Item===item.Item && i.Count===item.Count && i.Position.every(n=>n>=0)));
  checks.push({label:item.Item+' saved aboard after repacking',ok:!!found});
 }
}
if(input.Quests?.ZZStudioFamily && runs.length){
 const v=runs.at(-1).Quests?.ZZStudioFamily?.Variables;
 const keys=['Char1','Char2','Char3','Char4','Char2Found','Char3Found'];
 const valid=x=>Number.isInteger(x)&&x>=101**3&&x<16*101**3;
 if(keys.every(k=>valid(input.Quests.ZZStudioFamily.Variables[k]))){
  checks.push({label:'Six relationship records in latest save',ok:keys.every(k=>valid(v?.[k]))});
 }
}
let tile='',caption='',n=0,save=0;
const entries=[];
for(const line of lines){
  const s=line.replace(/^\d+ /,'');
  if(s==='saved')entries.push('Save '+(++save));
  else if(s==='frame'){
    const src='frame-'+(++n)+'.png';
    if(fs.existsSync(at(src)))tile+='<figure><a href="'+src+'"><img loading="lazy" src="'+src+'"></a><figcaption>'+n+' · '+html(total===frames.length?caption:'Frame')+'</figcaption></figure>';
  }else if(s.startsWith('state miles')){
    const [,miles,day]=s.split(' ').slice(6);
    caption='Day '+day+' · '+miles+' miles';
  }else if(s!=='loaded'){caption=s;entries.push(s)}
}
const result=checks.some(c=>!c.ok)?'FAIL save validation':lines.find(l=>/^(PASS|FAIL) /.test(l))||'Incomplete';
fs.writeFileSync(at('review.html'),'<!doctype html><meta charset=utf-8><title>Trail replay</title><style>body{background:#142421;color:#fff6df;font:17px system-ui;margin:4%}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:18px}figure{margin:0}img{width:100%}figcaption{padding:8px;color:#ffc98a}pre{white-space:pre-wrap}a{color:#ace1cd}</style><h1>Trail replay</h1><h2>'+html(result)+'</h2>'+checks.map(c=>'<p>'+html((c.ok?'PASS ':'FAIL ')+c.label)+'</p>').join('')+'<p>'+frames.length+' frames · '+save+' saves · <a href="report.txt">Trace</a></p><details><summary>Actions</summary><pre>'+html(entries.join('\n'))+'</pre></details><main>'+tile+'</main>');

for(const c of checks)console.log(c.ok?'Verified':'FAIL',c.label);
if(checks.some(c=>!c.ok))process.exitCode=1;
