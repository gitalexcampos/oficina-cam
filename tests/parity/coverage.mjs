// Offline reconciliation only. Never opens a browser, writes app files or fetches assets.
// node tests/parity/coverage.mjs [--write] from the experimental worktree root.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const bundle='39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49';
const root='artifacts/131/', docs='docs/migracao-rust/inventario/fe9df17/';
const read=p=>fs.readFileSync(p,'utf8').replaceAll('\r\n','\n');
const hash=b=>createHash('sha256').update(b).digest('hex');
const dom=read(docs+'DOM-F0.md');
assert.ok(dom.includes(sha));
const rows=dom.split('\n').flatMap((l,i)=>{
 if(!/^\| (UI-|DOM-|AUD-MAP-)/.test(l))return [];
 const [ref,key,n,m,v]=l.split('|').slice(1,-1).map(x=>x.trim());
 const [id,parent]=ref.split(' · ');
 return [{id,parent,key,n:+n,m:+m,v:+v,line:i+1}];
});
assert.equal(rows.length,669);
const names=new Map();
const templates=new Map();
for(const r of rows){
 if(r.id.startsWith('AUD-')){
  if(!templates.has(r.id))templates.set(r.id,[]);
  if(r.n)templates.get(r.id).push(r.key);
 }
 if(r.n===1){
  assert.match(r.key,/^[a-zA-Z][\w-]*$/);
  assert.ok(!names.has(r.key),r.key);
  names.set(r.key,r);
 }
}
assert.equal(templates.size,32);
const idsFor=r=>r.n===1?[r.key]:templates.get(r.parent)||[];
const inputs={},refs={},frames={},duplicates=[];
const local=p=>{assert.ok(!p.includes('..')&&!/[\\:]/.test(p));return root+p;};
function verify(path,wanted){
 const actual=hash(fs.readFileSync(local(path)));
 if(wanted)assert.equal(actual,wanted,path);
 inputs[path]=actual;
}
function json(path,wanted){
 verify(path,wanted);
 return JSON.parse(read(local(path)));
}
const group=new Map();
const mode=k=>k.includes('portrait')||k.includes('768x1024')?'V':k==='tablet'||k.includes('landscape')||k.includes('1024x768')?'H':'C';
function frame(lot,key,m,fields){
 const f={lot,key,m};
 assert.ok(!frames[key]);frames[key]={lot,m};
 const counts=new Map();
 for(const x of fields){
  if(!x.id)continue;
  counts.set(x.id,1+(counts.get(x.id)||0));
 }
 for(const [id,n] of counts)if(n>1)duplicates.push({id,key,n});
 for(const x of fields){
  if(!x.id)continue;
  const box=!!x.visible && !!(x.box?.[2]>0 && x.box?.[3]>0);
  const item={...f,type:x.type,box,hit:box&&x.hit===true,disabled:!!x.disabled,hidden:!!x.hidden,
   action:'',duplicate:counts.get(x.id)>1};
  if(!group.has(x.id))group.set(x.id,[]);
  group.get(x.id).push(item);
 }
 return (id,proof)=>{
  const matching=group.get(id)?.filter(x=>x.key===key)||[];
  assert.equal(matching.length,1,key+' '+id);
  matching[0].action=proof;
 };
}
const field=x=>['input','select','textarea'].includes(x.tag);
const isValue=x=>x.type&&!['button','submit','reset'].includes(x.type);
const caps=read(docs+'CAPTURAS-F0.md');
assert.ok(caps.includes(sha)&&caps.includes(bundle));
const baseline=new Map();
for(const line of caps.split('\n')){
 const c=line.split('|').slice(1,-1).map(s=>s.trim());
 if(c.length===11&&/^[a-f0-9]{64}$/.test(c[8]))baseline.set(c[0],c.slice(8));
}
assert.equal(baseline.size,489);
for(const [key,[png,data,aria]] of baseline){
 const [dir,name]=key.split('/');
 const report=refs[dir]??=json(dir+'/report.json');
 assert.equal(report.app,bundle);assert.deepEqual(report.errors,[]);
 assert.equal(report.shots[name],png);
 const d=json(key+'.json',data);
 assert.equal(d.sha,sha);assert.equal(d.state,name);
 verify(key+'.png',png);verify(key+'.aria.txt',aria);
 const fields=d.fields.filter(field);
 const mark=frame('DOM',key,mode(dir),fields);
 if(/^adaptive-(contour|engagement|trochoidal|auto)-\d+$/.test(name)){
  assert.equal(fields.find(x=>x.id==='roughing2dStrategy').canonical,name.split('-')[1]);
  mark('roughing2dStrategy','roteiro:diameter.cjs:121-126');
 }
 if(name==='09-reopened'&&report.before&&report.after)mark('project-file','indireto:diameter.cjs:263-268');
 if(name==='03-tool'&&d.focus==='diameter')mark('diameter','roteiro:diameter.cjs:228-229');
}
for(const r of rows){
 const ids=idsFor(r);
 assert.equal(ids.length,r.n,r.id);
 assert.equal(ids.filter(id=>group.has(id)).length,r.m,r.id);
 assert.equal(ids.filter(id=>group.get(id)?.some(e=>e.box)).length,r.v,r.id);
}
assert.equal(group.size,437);
const lots=['DOM','STARTUP','IMPORTS','VALIDADE','COMANDO','FERRAMENTAS','PLUGINS','EXTRA','SELETORES','RECUSA','CAMPOS','VARIANTES'];
const dirs=['','startup-machine/reference','imports','validity/measured','face-command/reference','tools/measured','plugins','extra-controls/reference','selectors/measured','rotary-refusal/reference','fields-extra/reference','fields-variants/reference'];
for(const [idx,lot] of lots.entries()){
 if(!idx)continue;
 const dir=dirs[idx]+'/';
 const web=lot==='PLUGINS';
 const report=json(dir+(['IMPORTS','PLUGINS'].includes(lot)?'manifest':'report')+'.json');
 assert.equal(report.sha||report.baseline,sha);
 if(!web)assert.equal(report.bundle||report.app||report.inputs['portable-output/Oficina-CAM.html'],bundle);
 else{
  assert.equal(report.source,'site/index.html');
  for(const [file,want] of Object.entries(report.assets)){
   assert.match(file,/^[\w.-]+\.(js|html)$/);
   assert.equal(hash(fs.readFileSync('site/'+file)),want,file);
  }
 }
 if(lot==='STARTUP')for(const run of report.runs){
  assert.deepEqual(run.errors,[]);
  for(const s of run.shots){
   const key=dir+run.variant+'-'+s.name,d=json(key+'.json');
   assert.equal(d.sha,sha);assert.equal(d.digest,s.digest);assert.equal(d.offline,true);
   verify(key+'.png',s.digest);verify(key+'.aria.txt');
   const fields=Object.entries(d.fields).map(([id,v])=>({id,...v})).filter(isValue);
   const mark=frame(lot,key,mode(run.variant),fields);
   if(s.name==='unit-empty')mark('startup-model-file','seletor:startup-machine.cjs:52-55,90');
   if(/^unit-(mm|cm|m|in|ft)$/.test(s.name)){
    assert.equal(d.fields['obj-source-unit'].value,s.name.slice(5));
    mark('obj-source-unit','roteiro:startup-machine.cjs:112-115');
   }
   if(s.name==='parts'&&d.parts.length===4)mark('mm-import','seletor:startup-machine.cjs:52-55,145-148');
   if(s.name==='filter-one'&&d.focus==='mm-search'&&d.fields['mm-search'].value===' mEsA ')mark('mm-search','roteiro:startup-machine.cjs:149-156');
  }
 }
 if(lot==='IMPORTS'||web)for(const c of report.cases){
  assert.equal(c.errors,0);assert.equal(web?c.foreign:c.remote,0);
  for(const s of c.shots){
   const key=dir+s.file.replace(/\.png$/,'');
   verify(key+'.png',s.sha256);
   const fields=web?s.controls.filter(x=>x.role==='input').map(x=>({...x,id:x.key,hit:x.centerHit})):s.controls.filter(isValue);
   const mark=frame(lot,key,mode(c.key),fields);
   const at=id=>fields.find(x=>x.id===id);
   if(web){
    if(s.state==='02-safe'&&at('plugin-safe').checked)mark('plugin-safe','roteiro:plugins.cjs:124-127');
    if(s.state==='07-review')mark('plugin-file','indireto:plugins.cjs:153-158');
    if(s.state==='08-selection')mark('plugin-key-file','indireto:plugins.cjs:159-161');
   }else{
    // The chooser id is not recorded by imports.cjs. Do not infer a field event from model state.
    const expected=s.name==='03-invalid'?c.photo?{'photo-profile':'classic','photo-depth':'11'}:{'dxf-thickness':'0'}:
     s.name==='04-classic'?{'relief-width':'36','photo-profile':'classic','photo-spacing':'0.7','photo-depth':'0.5'}:{};
    for(const [id,val] of Object.entries(expected)){
     assert.equal(at(id).value,val,key);
     mark(id,'roteiro:imports.cjs:'+(c.photo?'172-188':'111-113'));
    }
   }
  }
 }
 if(lot==='VALIDADE')for(const run of report.runs){
  assert.ok(!run.failure);
  const d=json(dir+run.id+'.json',run.record);
  assert.equal(d.sha,sha);assert.deepEqual(d.errors,[]);
  let n=0;
  for(const [step,v] of Object.entries(d.steps)){
   const key=dir+d.id+'-'+step;
   verify(key+'.png',v.image);verify(key+'.aria.txt',v.aria);
   const mark=frame(lot,key,mode(d.mode),[{...v.field,id:'diameter',visible:v.field.hitCenter===true,hit:v.field.hitCenter}]);
   const ev=d.events.slice(n,v.eventCount);n=v.eventCount;
   const trigger=ev.find(e=>e.id==='diameter'&&e.trusted&&['click','input','keydown'].includes(e.type));
   if(trigger)mark('diameter','evento:'+trigger.type);
  }
 }
 if(lot==='COMANDO')for(const run of report.runs){
  assert.deepEqual(run.errors,[]);assert.equal(run.blocked,0);
  for(const s of run.stages){
   const key=dir+run.variant+'-'+s.stage,d=json(key+'.json');
   assert.equal(d.sha,sha);assert.equal(d.png,s.png);
   verify(key+'.png',s.png);verify(key+'.aria.txt');
   // Input via getElementById. Saved parameters and clicks on #generate are not field hits.
   const mark=frame(lot,key,mode(run.variant),d.input?[{id:'diameter'}]:[]);
   if(d.input){
    assert.equal(d.input.focus,'flutes');assert.equal(d.click.trusted,true);
    mark('diameter','roteiro:face-command.mjs:216-232');
   }
  }
 }
 if(lot==='SELETORES'){
  assert.equal(hash(fs.readFileSync('tests/parity/selectors.cjs')),report.script);
  assert.equal(report.runs.length,6);
  assert.equal(report.definitions.length,4);
  for(const run of report.runs){
   assert.equal(run.status,'observed');assert.deepEqual(run.errors,[]);assert.equal(run.blocked,0);
   for(const step of run.steps){
    const key=dir+step.name,d=json(key+'.json',step.hashes.json);
    assert.equal(d.sha,sha);assert.ok(d.offline);
    verify(key+'.png',step.hashes.png);verify(key+'.aria.txt',step.hashes.aria);
    const fields=d.observed.map(x=>{
     assert.equal(x.id,'');
     assert.equal(x.matches,1);
     const ref=report.definitions.find(v=>v[0]===x.ref);
     assert.equal(x.selector,ref[1]);
     const entry=rows.find(r=>r.id===x.ref);
     assert.equal(entry.n,1);
     return {...x,id:entry.key,visible:x.box,box:x.rect};
    });
    const mark=frame(lot,key,mode(run.mode),fields);
    for(const x of fields){
     if(d.events.some(e=>e.ref===x.ref&&e.trusted&&e.type==='change'))mark(x.id,'evento:change por seletor');
    }
   }
  }
 }
 if(lot==='VARIANTES'){
  assert.equal(report.runs.length,42);
  assert.equal(hash(fs.readFileSync('tests/parity/fields-variants.cjs')),report.script);
  assert.equal(report.runs.reduce((n,r)=>n+r.steps.length,0),138);
  assert.deepEqual([report.solid.name,report.synthetic.name],['tetra.stl','bars.png']);
  for(const item of [report.solid,report.synthetic])verify(dir+item.name,item.sha256);
  for(const r of report.runs)assert.equal(r.blocked,0);
 }
 if(lot==='CAMPOS'){
  assert.equal(report.runs.length,21);
  assert.equal(hash(fs.readFileSync('tests/parity/fields-extra.cjs')),report.script);
  assert.equal(report.runs.reduce((n,r)=>n+r.steps.length,0),117);
  for(const r of report.runs)assert.equal(r.blocked,0);
 }
 if(lot==='EXTRA'){
  assert.equal(hash(fs.readFileSync('tests/parity/extra-controls.cjs')),report.script);
  assert.equal(report.runs.length,24);
  assert.deepEqual(Object.keys(report.fixtures).sort(),['Router131.glb','Solid131.stl','Vector131.svg']);
  for(const [name,digest] of Object.entries(report.fixtures))verify(dir+name,digest);
  for(const r of report.runs)assert.equal(r.blocked,0);
 }
 if(lot==='RECUSA'){
  assert.equal(report.runs.length,3);
  assert.equal(hash(fs.readFileSync('tests/parity/rotary-refusal.cjs')),report.script);
  for(const run of report.runs){assert.equal(run.downloads,0);assert.equal(run.blocked,0);}
 }
 if(['FERRAMENTAS','EXTRA','RECUSA','CAMPOS','VARIANTES'].includes(lot))for(const run of report.runs){
  assert.deepEqual(run.errors,[]);assert.equal(run.status,'observed');
  if(run.sample)verify(dir+run.mode+'-demo.ofcam',run.sample.hash);
  for(const s of run.steps){
   const key=dir+s.name,d=json(key+'.json',s.hashes.json);
   assert.equal(d.sha,sha);assert.ok(d.offline);
   verify(key+'.png',s.hashes.png);verify(key+'.aria.txt',s.hashes.aria);
   const fields=d.observed.filter(field).map(x=>({...x,visible:x.box,box:x.rect}));
   if(lot==='RECUSA'){
    const controls=fields.filter(x=>['rotary-output-ack','rotary-output-ddcs-ack'].includes(x.id));
    if(s.name.endsWith('-unconfirmed')){
     assert.equal(d.focus,'rotary-output-cancel');
     assert.equal(controls.length,2);
     for(const x of controls){
      assert.ok(x.hit&&x.visible&&!x.checked);
      assert.ok(!d.events.some(e=>e.id===x.id));
     }
    }else assert.equal(controls.length,0);
   }
   const mark=frame(lot,key,mode(run.mode),fields);
   for(const x of fields){
    if(!x.id)continue;
    const ev=d.events.filter(e=>e.id===x.id);
    const inject=s.actions.find(a=>['selectOption','fill'].includes(a[0])&&a[1]==='#'+x.id);
    const real=ev.find(e=>e.trusted&&['click','change','input'].includes(e.type));
    if(s.actions.some(a=>a[0]==='chooser'&&a[1]===x.id))mark(x.id,'seletor:library-tools.cjs');
    else if(inject&&ev.some(e=>['change','input'].includes(e.type)))mark(x.id,'roteiro:'+inject[0]);
    else if(real)mark(x.id,'evento:'+real.type);
   }
  }
 }
}

const modes=['C','H','V'];
const uniq=a=>[...new Set(a)];
const stable=a=>uniq(a).sort();
const masks=list=>modes.filter(m=>list.some(e=>e.m===m)).join('');
const direct=e=>e.action&&!e.action.startsWith('indireto:');
const summarize=(id,data)=>{
 const a=data.filter(e=>!e.duplicate);
 const first=predicate=>a.find(predicate)?.key||'';
 const types=stable(a.map(e=>e.type).filter(Boolean));
 const visible=a.filter(e=>e.box),hit=a.filter(e=>e.hit),used=a.filter(direct);
 let hidden='';
 if(a.length&&!visible.length){
  if(types.join()==='hidden')hidden='type=hidden';
  else if(types.join()==='file'){
   if(a.every(e=>e.hidden))hidden='file hidden em todas as observações';
   if(['project-file','stl-update-file'].includes(id))hidden='workspace.js:82 + workspace.css:31';
   if(['plugin-file','plugin-key-file'].includes(id))hidden='plugin-settings.js:257-258,319-320';
  }
 }
 const indirect=a.filter(e=>e.action.startsWith('indireto:'));
 const status=!a.length?'sem montagem':used.length?'acionado':hidden?'oculto deliberado':hit.length?'hit sem ação':visible.length?'caixa sem hit':'montado sem caixa';
 return {id,types:types.join('/'),status,hidden,lots:uniq(a.map(e=>e.lot)).join('+'),
  mounted:masks(a),visible:masks(visible),hit:masks(hit),used:masks(used),indirect:masks(indirect),
  observations:data.length,ambiguous:data.length-a.length,first:first(()=>true),boxFirst:first(e=>e.box),
  hitFirst:first(e=>e.hit),useFirst:first(direct),proxyFirst:first(e=>e.action.startsWith('indireto:')),
  methods:stable(a.map(e=>e.action).filter(Boolean)).join(' / ')};
};
const all=stable([...names.keys(),...group.keys()]);
const get=(id,filter=()=>true)=>summarize(id,(group.get(id)||[]).filter(filter));
const summary=all.map(id=>get(id));
const byId=new Map(summary.map(r=>[r.id,r]));
const values=['mounted','visible','hit','used','indirect','hidden'];
const totals=selection=>values.map(key=>selection.filter(r=>r[key]).length);
const web=summary.filter(r=>r.lots==='PLUGINS');
const portable=summary.filter(r=>r.lots!=='PLUGINS');
const extra=summary.filter(r=>!names.has(r.id));
const mm=['high','low','pivot','zero'].flatMap(k=>['X','Y','Z'].map(axis=>'mm-'+k+'-'+axis));
assert.deepEqual(extra.map(r=>r.id),[...mm,'photo-coolant','plugin-file','plugin-key-file','plugin-safe']);
assert.equal(Object.keys(frames).length,1224);
assert.deepEqual(totals(all.map(id=>get(id,e=>e.lot==='DOM'))).slice(0,2),[437,150]);
const evidence={sha,bundle,inputs,frames,duplicates,byId:{}};
for(const r of summary){
 const xs=group.get(r.id)||[];
 const variants={};
 for(const lot of uniq(xs.map(e=>e.lot))){
  variants[lot]={};
  for(const m of modes){
   const filtered=xs.filter(e=>e.lot===lot&&e.m===m);
   if(!filtered.length)continue;
   const a=summarize(r.id,filtered);
   variants[lot][m]={...a,
    hitsEnabled:filtered.filter(e=>e.hit&&!e.disabled).length,
    variants:stable(filtered.map(e=>[e.type||'?',e.box?'caixa':'-',e.hit?'hit':'-',e.disabled?'desabilitado':'-'].join('/'))),
    actions:filtered.filter(e=>e.action).map(e=>[e.key,e.action])};
  }
 }
 evidence.byId[r.id]={...r,variants};
}
const aggregated=r=>{
 const labels=idsFor(r).map(id=>byId.get(id));
 const m=labels.filter(v=>v.mounted).length,b=labels.filter(v=>v.visible).length;
 return {ref:r.id,key:r.key,l:r.line,n:r.n,m,b,h:labels.filter(v=>v.hit).length,a:labels.filter(v=>v.used).length};
};
const associations=rows.map(aggregated);
evidence.rows=associations;
const parent=associations.filter(r=>r.ref.startsWith('UI-'));
const controls=read(docs+'CONTROLES-F0.md');
const pending=new Set([...controls.matchAll(/^\| \d+ \| \[(AUD-MAP-[0-9A-F-]+)\]/gm)].map(m=>m[1]));
assert.equal(pending.size,164);
const aliases=new Map();
for(const part of ['01','02']){
 for(const line of read(docs+'Mapa-campos-'+part+'.md').split('\n').filter(l=>l.startsWith('- [ ] **MAP-'))){
  const key=line.match(/\[(UI-[A-F0-9-]+)\]/)[1];
  const audit='AUD-'+line.split('**')[1];
  if(pending.has(audit))aliases.set(key,audit);
 }
}
assert.equal(aliases.size,164);
const parentPartial=parent.filter(r=>r.b>0&&r.b<r.n);
const batches=lots.map((lot,i)=>{
 const scoped=all.map(id=>get(id,e=>e.lot===lot));
 const prior=all.map(id=>get(id,e=>lots.indexOf(e.lot)<i));
 const delta=values.slice(0,4).map(k=>scoped.filter((r,j)=>!!r[k]&&!prior[j][k]).length);
 const count=Object.values(frames).filter(f=>f.lot===lot).length;
 return {lot,count,scope:totals(scoped),delta};
});
const missing=portable.filter(r=>!r.mounted);
const selectors=new Map([['reverse','name=reverse'],['seek','name=seek'],['paths','name=paths'],['Rolamento','data-f=bearing']]);
for(const key of selectors.keys())assert.equal(get(key).used,'CHV');
const portableIds=portable.filter(r=>!selectors.has(r.id));
assert.equal(missing.length,0);
const unkeyed=rows.filter(r=>!r.n);
const duplicateLots=portableIds.filter(r=>r.lots.includes('+'));
const totalsByMode=modes.map(m=>totals(portableIds.map(r=>get(r.id,e=>e.m===m))));
const old=portable.filter(r=>group.get(r.id)?.some(e=>e.lot==='DOM'));
const fresh=portableIds.filter(r=>r.visible&&!group.get(r.id)?.some(e=>e.lot==='DOM'&&e.box));
const oldAdded=old.filter(r=>fresh.includes(r));
const cross=old.filter(r=>r.visible);
console.log({all:all.length,portable:portable.length,scope:totals(portable),web:totals(web),old:old.length,
 cross:cross.length,added:oldAdded.length,fresh:fresh.length,unknown:unkeyed.length,dupes:duplicates.length,
 multi:duplicateLots.length,partial:parentPartial.length,missing:missing.length,byMode:totalsByMode,hashes:Object.keys(inputs).length});
console.log(JSON.stringify(batches));

const clean=s=>String(s??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""');
const csvLine=row=>row.map(v=>'"'+clean(v)+'"').join(',');
const columns=['sha','origem','linha_DOM','referencia','auditoria','chave_original','classe','ID_concreto','tipos',
 'pesquisaveis','montados','caixas','hits','acionados','montado_CHV','caixa_CHV','hit_CHV','acionado_CHV',
 'indireto_CHV','oculto_deliberado','estado','lotes','observacoes','ambiguidades','pista_montagem','pista_caixa',
 'pista_hit','pista_acao','pista_indireta','metodos','fonte_extra','aceite'];
const csv=[csvLine(columns)];
const render=(r,a,s,source='')=>{
 const kind=selectors.has(s?.id)?'seletor sem ID':s?(source?'adicional':r.id.startsWith('AUD-')?'filho':'ID'):r.n?'molde':'sem ID pesquisável';
 const status=selectors.has(s?.id)?s.status+' por '+selectors.get(s.id):s?s.status:r.n?(a.b===r.n?'molde com caixas':'molde incompleto'):r.parent==='sem DOM'?'sem DOM':'evidência insuficiente';
 const values=[sha,s?.lots==='PLUGINS'?'web':'portátil',r.line,r.id,aliases.get(r.id)||(r.id.startsWith('AUD-')?r.id:''),r.key,kind,selectors.has(s?.id)?'':s?.id,s?.types,
  r.n,a.m,a.b,a.h,a.a,s?.mounted,s?.visible,s?.hit,s?.used,s?.indirect,s?.hidden,status,s?.lots,
  s?.observations,s?.ambiguous,s?.first,s?.boxFirst,s?.hitFirst,s?.useFirst,s?.proxyFirst,s?.methods,
  source,'sem aceite de paridade'];
 assert.equal(values.length,columns.length);csv.push(csvLine(values));
};
rows.forEach((r,i)=>render(r,associations[i],r.n===1?byId.get(r.key):null));
for(const s of extra){
 const source=mm.includes(s.id)?'src/machines/machine-editor.js:85-91':s.id==='photo-coolant'?'src/images/heightmap-ui.js:49,179':'src/plugins/plugin-settings.js:257-258,317-320';
 const r={n:1,key:s.id,id:'DOM-'+hash(s.id).slice(0,12)};
 render(r,aggregated(r),s,source);
}
assert.equal(csv.length,686);
const count=(list,condition)=>list.filter(condition).length;
const sections=[
 '# F0 · Cobertura acumulada de campos por ID',
 '',
 '[Matriz CSV](COBERTURA-F0.csv) · [Mapa original](DOM-F0.md) · [Coletor local](../../../../tests/parity/coverage.mjs)',
 '',
 'Referência '+sha+'. Portátil SHA-256 '+bundle+'. Web de plugins separada. Nenhuma execução nova de navegador. Esta auditoria mede evidência observável de input, select e textarea por ID ou seletor contextual explícito. Não fecha F0 nem concede paridade nativa.',
 '',
 '## Resultado sem dupla contagem',
 '',
 'O mapa tinha 669 linhas, com 471 declarações, 178 filhos de moldes e 20 ocorrências adicionais. A expansão produz '+names.size+' chaves candidatas únicas. Quatro são nomes ou rótulos sem ID DOM, separados abaixo. Há '+unkeyed.length+' linhas sem ID pesquisável, incluindo três falsas marcações HTML já triadas. Além do mapa, 16 IDs observados foram acrescentados ao CSV, 13 do portátil e três da Web. Os 685 registros preservam a ordem do mapa e os adicionais ficam no fim. Não somar pais e filhos.',
 '',
 '| Universo | Chaves | Montados | Caixa | Hit | Acionados | Indiretos | Ocultos deliberados |',
 '|---|---:|---:|---:|---:|---:|---:|---:|',
 ...[['Portátil com aliases',portable],['Apenas IDs portáteis',portableIds],['Dentre os 437 montados na origem',old],['Web de plugins',web]].map(([k,list])=>'| '+[k,list.length,...totals(list)].join(' | ')+' |'),
 ...modes.map((m,i)=>'| Portátil '+m+' | '+portableIds.length+' | '+totalsByMode[i].join(' | ')+' |'),
 '',
 'O portátil acrescentou '+(totals(portableIds)[0]-437)+' montagens e '+fresh.length+' caixas frente aos 489 estados originais. Dessas caixas, '+oldAdded.length+' pertencem aos 437 IDs que já estavam montados e '+(fresh.length-oldAdded.length)+' pertencem a novas montagens. A união tem '+cross.length+' caixas dentre os 437 iniciais. Há '+duplicateLots.length+' IDs portáteis vistos em mais de um lote. Foram detectadas '+duplicates.length+' colisões de ID no mesmo estado entre os campos identificáveis capturados. Uma colisão exclui a ocorrência da qualificação. Repetições entre estados não criam novo ID.',
 '',
 'C identifica o perfil clássico, H o perfil tablet horizontal e V o vertical. São famílias de execução, não uma inferência de layout pelo nome do campo. No lote de fronteiras C e H incluem redimensionamentos. Os JSON de cada captura conservam o tamanho correspondente. Os testes de toque são emulados. Nos três perfis em comum houve '+count(portableIds,r=>r.visible==='CHV')+' IDs com caixa, '+count(portableIds,r=>r.hit==='CHV')+' com hit e '+count(portableIds,r=>r.used==='CHV')+' acionados. As ações e os hits podem ocorrer em estados diferentes.',
 '',
 '## Lotes e contribuição incremental',
 '',
 'Cada coluna de contribuição indica IDs ainda não observados naquela dimensão nos lotes anteriores desta tabela. A Web tem escopo próprio. Uma caixa não prova hit e uma ação por seletor pode não ter caixa. Os indicadores não são classes mutuamente exclusivas.',
 '',
 '| Lote | Estados | Montados | Caixa | Hit | Ação | Novos M / C / H / A |',
 '|---|---:|---:|---:|---:|---:|---|',
 ...batches.map(b=>'| '+[b.lot,b.count,...b.scope.slice(0,4),b.delta.join(' / ')].join(' | ')+' |'),
 '',
 '- [DOM](CAPTURAS-F0.md) recompõe todos os totais de montagem e caixa de cada linha do original. Os 489 estados incluem repetições e fronteiras. Não há teste de centro nesse lote. A seleção de roughing2dStrategy foi ancorada no valor observado, o clique no diâmetro no foco e o seletor de projeto ficou como indireto.',
 '- [STARTUP](STARTUP-F0.md) documenta o seletor OBJ, as unidades, a importação GLB e a busca na máquina. Campos sem teste de centro permanecem sem hit mesmo quando foram operados.',
 '- [IMPORTS](IMPORTS-F0.md) usa os controles identificados de diálogos e painéis DXF e foto. Ações foram creditadas quando a seleção ou o preenchimento nominal do roteiro tem valor correspondente na captura. A edição de photo-angle seguida de cancelamento não tem captura do valor 27. O seletor de arquivo do modelo não registra o ID do chooser nesse lote.',
 '- [VALIDADE](VALIDADE-F0.md) contribui com eventos e centro do diâmetro. Valores laterais, colagem simulada e foco isolado não comprovam ação nos outros campos.',
 '- [COMANDO](COMANDO-F0.md) inclui 15 estados. Apenas draft, invalid e edit leem o input de diâmetro em cada perfil. Os estágios de gravação e parâmetros internos não acrescentam campos. O clique confiável é no botão Calcular. A edição de diâmetro está no roteiro e não há medição de hit neste lote.',
 '- [FERRAMENTAS](FERRAMENTAS-F0.md) traz os estados de presets e configurações, inclusive o seletor oculto. Os dois checkboxes sem ID no diálogo de importação não viraram campos com ID artificial.',
 '- [VARIANTES](VARIANTES-F0.md) cobre 138 estados em 14 cenários e duas entradas sintéticas verificadas por hash. Manter alternativas não observadas como pendentes.',
 '- [CAMPOS](CAMPOS-EXTRA-F0.md) cobre 117 estados de sete cenários. Atingir o centro não comprova que todos os efeitos e variantes foram testados.',
 '- [RECUSA](RECUSA-ROTATIVA-F0.md) confirma duas caixas desmarcadas e cancelamento por Escape. Sem autorização de saída ou teste de aceite.',
 '- [SELETORES](SELETORES-F0.md) cobre 42 estados pelo seletor e não cria IDs. Hit no centro do Rolamento apenas no clássico. O acionamento por teclado não fecha a prova de toque.',
 '- [EXTRA](EXTRA-F0.md) traz 90 estados do aplicativo e três entradas sintéticas. As 12 entradas numéricas da máquina criadas dinamicamente integram a união. Eventos confiáveis e seleções injetadas estão discriminados na coluna metodos.',
 '- [PLUGINS](PLUGINS-F0.md) vem de site/index.html servido localmente no teste. Há caixa e acionamento em plugin-safe. Os inputs de pacote e chave permanecem ocultos com fluxo indireto pelo botão. Não inferir suporte no portátil nem validação de catálogo em produção.',
 '',
 '## Regras para auditoria',
 '',
 '- Montagem exige registro do elemento identificado. A caixa requer largura e altura positivas com visibilidade CSS ou teste direto do centro. A caixa pode ficar fora da área rolada. Hit requer elemento no centro ou descendente conforme o coletor. Desabilitado e somente leitura não são sinônimos de inacessível ao teste geométrico.',
 '- Acionado exige evento confiável associado ao ID, chooser identificado ou ação nominal do roteiro acompanhada de evidência do campo. O CSV individualiza os métodos. A categoria inclui selectOption e fill automatizados e não implica gesto físico, validação de limites nem sucesso do comando. Ações intermediadas sem prova do ID do seletor ficam em indireto. Campo vazio na coluna de modos significa falta de prova, não uma conclusão de ausência.',
 '- Oculto deliberado exige type=hidden, input de arquivo com hidden em todas as observações ou regra explícita de criação e CSS. Há '+count(portable,r=>r.hidden&&r.used)+' ocultos acionados no portátil. O seletor de projeto usa src/ui/workspace.js:82 e src/ui/workspace.css:31. Um campo condicional que nunca abriu não foi classificado como oculto por exclusão.',
 '- O CSV indica a primeira evidência por indicador, não necessariamente no mesmo estado. As pistas são prefixos relativos a artifacts/131/. Procurar .png e .json ou o campo shots do manifest.json em imports e plugins. Em validity/measured, o JSON tem o nome do caso sem o último sufixo e os estágios estão em steps. O arquivo local coverage/ledger.json discrimina lote, modo, variantes e ações. O ID corresponde ao atributo, não à equivalência semântica.',
 '',
 '## Lacunas e variantes',
 '',
 'Ainda sem montagem no portátil há '+missing.length+' IDs. Entre os montados, '+count(portable,r=>r.mounted&&!r.visible&&!r.hidden)+' não têm caixa nem ocultação deliberada demonstrada, '+count(portable,r=>r.visible&&!r.hit)+' têm caixa sem hit registrado e '+count(portable,r=>r.hit&&!r.used)+' têm hit sem ação registrada. Essas lacunas devem orientar nova coleta por rota e estado. A ausência de evidência não caracteriza defeito.',
 '',
 'Das 164 entradas AUD-MAP da triagem original, '+count(parent,r=>aliases.has(r.ref)&&r.b>0)+' têm ao menos uma caixa. As associações são cruzadas com CONTROLES-F0 e Mapa-campos. Esses registros não constituem novos IDs. Os três falsos positivos de marcação continuam no CSV para rastreabilidade.',
 '',
 'Somente '+count(parent,r=>r.b>0)+' das 471 declarações têm ao menos uma caixa identificada. Moldes parcialmente visíveis incluem '+parentPartial.map(r=>r.ref+' ('+r.b+'/'+r.n+')').join(', ')+'. Mesmo cobertura de todos os IDs de um molde não valida as variantes. O diâmetro alterna number e text durante a edição e foi contado uma vez. A ocorrência adicional photo-coolant é criada em src/images/heightmap-ui.js:49 e lida na linha 179. Os 12 campos mm-{low,high,pivot,zero}-{X,Y,Z} vêm de src/machines/machine-editor.js:85–91. Três extras vêm de src/plugins/plugin-settings.js:257–258 e 317–320.',
 '',
 '[Quatro seletores sem ID](SELETORES-F0.md) foram comprovados por nome ou atributo. O campo ID_concreto fica vazio nesses registros. A referência usa name=reverse, seek e paths em src/cam/rotary/rotary-external-nc-view.js:101,106–107. Rolamento é aria-label de select[data-f=bearing] em src/ui/form-assembly.js:20. Os dois IDs de confirmação de saída rotativa foram observados desmarcados. Não foram acionados.',
 '',
 ...Array.from({length:Math.ceil(missing.length/8)},(_,i)=>'- '+missing.slice(i*8,(i+1)*8).map(r=>r.id).join(', ')),
 '',
 '## Reprodução local',
 '',
 'Executar node tests/parity/coverage.mjs na raiz da worktree com os lotes já presentes. O modo padrão confere o CSV, o Markdown e o registro local sem gravação. A opção --write gera os documentos e o registro em artifacts/131/coverage. Não são necessários navegador, rede, perfil ou dependências de terceiros.',
 '',
 'A reconciliação lê '+Object.keys(frames).length+' estados em dez lotes. O registro local contém hashes de '+Object.keys(inputs).length+' arquivos dos artefatos. As imagens foram comparadas aos digests dos respectivos relatórios. Para JSON e ARIA sem digest independente o hash é um registro local, sem atestação anterior. O site foi confrontado com os hashes do manifesto de plugins. Lotes exploratórios e provas da candidata Rust foram excluídos. Não usar essa contagem como aceite visual, funcional, de segurança ou de plataforma.',
 ''
];
const make=(path,data)=>{
 if(process.argv.includes('--write'))fs.writeFileSync(path,data);
 else assert.equal(hash(read(path)),hash(data),path);
};
if(process.argv.includes('--write'))fs.mkdirSync(root+'coverage',{recursive:true});
make(root+'coverage/ledger.json',JSON.stringify(evidence,null,2)+'\n');
make(docs+'COBERTURA-F0.csv',csv.join('\n')+'\n');
make(docs+'COBERTURA-F0.md',sections.join('\n'));
