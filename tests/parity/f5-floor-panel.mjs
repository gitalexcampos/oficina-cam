// @ts-check
// Recreate both untouched editor requests and their entire JS answers.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {generate} from '../../src/cam/engine.js';
import {updateSetupParameters} from '../../src/projects/setup-update.js';
import {observations,missing} from './f5/stock-edit.mjs';
import {scenarios as blocked} from './f5/blocked-panel.mjs';

export const plain=value=>JSON.parse(JSON.stringify(value,
 (_,item)=>ArrayBuffer.isView(item)?Array.from(item):item));

export async function original(){
 const file='docs/migracao-rust/inventario/fe9df17/F5-PAINEIS-DADOS.json';
 const {pending}=JSON.parse(readFileSync(file,'utf8'));
 const rows=(await observations()).filter(r=>missing.includes(r.id));
 assert.equal(rows.length,2);
 return rows.map(({id,input,expected})=>{
  const record=pending.find(r=>r.id===id);
  assert.equal(createHash('sha256').update(JSON.stringify({id,input,expected})).digest('hex'),record.sha256,id);
  assert.equal(record.error,'UNSUPPORTED_OPERATION');
  const {request,setup}=input;
  const p=updateSetupParameters(request.p,setup);
  const direct={model:request.model,p};
  const reopened={model:request.model,p:{...p,pathControl:'continuous'}};
  const reference=({model,p})=>plain(generate(structuredClone(model),structuredClone(p)));
  const fresh=reference(direct);
  const edited=reference(reopened);
  assert.deepEqual(fresh.paths,expected.paths,id);
  assert.deepEqual({...fresh,p:reopened.p},edited,id);
  assert.equal(fresh.paths.length,4);
  assert.equal(fresh.paths.flat().length,1206);
  assert(!expected.eligible&&!expected.stale);
  return {id,input,expected,direct,reopened,fresh,edited,error:record.error};
 });
}

// Preserve the nine P24 refusals, the limits of the released roughing and
// both B20 controls. The P24 errors describe the first failed chord. For the two helices, replay the same edits,
// a neighboring rejected edit, restoration, save, reopen and recalculation.
export async function scenarios(){
 const history=blocked();
 const rows=history.filter(row=>!missing.includes(row.id));
 assert.equal(rows.length,12);
 for(const {id,input,fresh,edited,error} of await original()){
  const seed=history.find(row=>row.id===id);
  assert.deepEqual(seed.request,input.request);
  const start=seed.steps.findIndex(step=>step.invalidated);
  assert(start>0);
  assert.equal(seed.steps[start+2].error,error);
  const key=id.endsWith('-2')?'originZValue':'marginY';
  const calc={click:'calculate'};
  const clear={invalidated:true};
  const save={click:'save'};
  for(const locale of ['pt','en','es','de','it','fr','ru','tr','pl','zh-TW']){
   const steps=[...seed.steps.slice(0,start+1),{...calc,interrupt:locale==='pt'},{result:fresh}];
   if(locale==='pt'){
    steps.push({key,type:String(fresh.p[key]+.001)},clear,calc,{error},clear,{disabled:'edit'},
     {key,type:String(fresh.p[key])},clear,calc,{result:fresh});
   }
   steps.push(save,{click:'edit'},calc,{result:edited},save);
   rows.push({id:id+'-'+locale,request:seed.request,locale,steps,blocked:false});
  }
 }
 assert.equal(rows.length,32);
 return rows;
}
