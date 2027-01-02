// @ts-check
// Inspection of blocked entries through the editor, never parity credit.
// The Rust errors below describe unresolved differences in the stored proofs.
// The requests released after review leave this list for released-panel.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate} from '../../../src/cam/engine.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {cases as profiles} from './profile-extra.mjs';
import {cases as surface} from './surface.mjs';
import {cases as trace} from './trace-review.mjs';
import {cases as limits} from './rough-limits.mjs';
import {circles as pairs,roughs} from './released.mjs';

const dir='docs/migracao-rust/inventario/fe9df17/';
const read=file=>JSON.parse(readFileSync(dir+file,'utf8'));
const calculate={click:'calculate'};
const clear={invalidated:true};
const edit=(key,type)=>({key,type:String(type)});
const refused=error=>[calculate,{error},clear,{disabled:'edit'}];
const locales=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const projected=({paths,origin,limits})=>({result:{paths,origin,limits}});
// The editor reopens a saved roughing with the adaptive surface.
const adaptive=({model,p})=>generate(structuredClone(model),{...structuredClone(p),meshMode:'adaptive',pathControl:'continuous'});

export function scenarios(){
 const rows=[];
 const data=surface();
 const missing=read('F5-PAINEIS-DADOS.json').pending;
 const seed=data.find(r=>r.input.p.operation==='adaptive3d'&&r.expected?.paths?.length);
 const exceptional=limits();
 for(const {id,error} of missing){
  if(id.startsWith('stock-edit-adaptive3d-')){
   assert(seed);
   assert.equal(seed.input.p.originRef,'custom');
   const setup=id.endsWith('-2')?[
    edit('originX',.2512),edit('originY',-.6472),{click:'originZ'},{click:'originZ:custom'},edit('originZValue',.1265)
   ]:[edit('marginX',.127),edit('marginY',.419)];
   const steps=[calculate,projected(seed.expected),...setup,clear,...refused(error)];
   rows.push({id,request:seed.input,locale:'pt',steps,blocked:true});
  }else{
   const source=data.find(r=>r.id===id);
   assert.equal(source.input.p.meshMode,'fixed');
   assert(roughs.includes(id),id);
   if(id==='surface-rough-x+ball'){
    // The row range and the layer budget still refuse a released request.
    const valid=projected(adaptive(source.input));
    const limit=(key,field)=>{
     const {input,error}=exceptional.find(r=>r.id==='rough-limits-'+key+'-'+id);
     const beyond=[edit(field,input.p[field]),clear,...refused(error)];
     return [...beyond,edit(field,source.input.p[field]),clear,calculate,valid,...beyond];
    };
    const requests={id:id+'-limits',request:source.input,saved:6,locale:'pt',blocked:true};
    const restored=edit('step',source.input.p.step);
    rows.push({...requests,steps:[...limit('row-range','step'),restored,clear,...limit('layer-budget','depth')]});
   }
  }
 }
 assert.equal(missing.length,14);
 assert.equal(rows.length,3);
 const circles=profiles();
 for(const [i,{id,actual}] of read('F5-PREPARACAO-DADOS.json').profile.pending.entries()){
  const {input:request,error}=circles.find(r=>r.id===id);
  const locale=locales[i%10];
  assert.equal(actual,'unsupported planar context');
  if(pairs.includes(id)){
   assert.equal(error,undefined,id);
   continue;
  }
  assert(error,id);
  rows.push({id,request,locale,steps:refused(translateText(error,locale)),blocked:true});
 }
 assert.equal(rows.length,12);
 const samples=trace();
 const first=samples[0];
 const valid=samples[2];
 assert.equal(first.input.p.depth,.0002);
 assert.equal(valid.input.p.depth,.001);
 const steps=[calculate,projected(valid.expected),edit('depth',.0002),clear,...refused(first.error)];
 rows.push({id:'trace-xyz-depth',request:valid.input,locale:'pt',steps,blocked:true});
 const request=structuredClone(first.input);
 request.p.cylinderTrace={length:40,diameter:20.0008,offsetX:.25};
 request.p.rotarySides={left:1,right:1};
 rows.push({id:'trace-cylinder-depth',request,locale:'pt',steps:refused('unsupported planar context'),blocked:true});
 return rows;
}
