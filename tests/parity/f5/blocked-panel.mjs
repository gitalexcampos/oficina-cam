// @ts-check
// Inspection of blocked entries through the editor, never parity credit.
// The Rust errors below describe unresolved differences in the stored proofs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {translateText} from '../../../src/i18n/i18n.js';
import {cases as profiles} from './profile-extra.mjs';
import {cases as surface} from './surface.mjs';
import {cases as trace} from './trace-review.mjs';
import {cases as limits} from './rough-limits.mjs';

const dir='docs/migracao-rust/inventario/fe9df17/';
const read=file=>JSON.parse(readFileSync(dir+file,'utf8'));
const calculate={click:'calculate'};
const clear={invalidated:true};
const edit=(key,type)=>({key,type:String(type)});
const refused=error=>[calculate,{error},clear,{disabled:'edit'}];
const locales=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const projected=({paths,origin,limits})=>({result:{paths,origin,limits}});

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
   const steps=refused(error);
   if(id==='surface-rough-x+ball'){
    for(const key of ['row-range','layer-budget']){
     const sample=exceptional.find(r=>r.id==='rough-limits-'+key+'-'+id);
     const field=key==='row-range'?'step':'depth';
     steps.push(edit(field,sample.input.p[field]),clear,...refused(sample.error));
     steps.push(edit(field,source.input.p[field]),clear,...refused(error));
    }
   }
   rows.push({id,request:source.input,saved:6,locale:'pt',steps,blocked:true});
  }
 }
 assert.equal(rows.length,14);
 const circles=profiles();
 for(const [i,{id,actual}] of read('F5-PREPARACAO-DADOS.json').profile.pending.entries()){
  const {input:request,error}=circles.find(r=>r.id===id);
  const locale=locales[i%10];
  assert.equal(actual,'unsupported planar context');
  rows.push({id,request,locale,steps:refused(error?translateText(error,locale):actual),blocked:true});
 }
 assert.equal(rows.length,33);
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
