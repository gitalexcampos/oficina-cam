// @ts-check
// Trace cancellation polling at the public worker boundary, with no change
// to the worker or to the inputs. Each chord examined adds one probe, and
// the final cancellation check adds one after the search.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {runEdge} from './f5-diagnostic-edge.mjs';
import {cases} from './f5/profile-extra.mjs';
import {dxfStockModel,readDXF,prepareDXFDrawing} from '../../src/importers/dxf.js';

const history='docs/migracao-rust/inventario/fe9df17/F5-PARES-DADOS.json';
const {observations}=JSON.parse(readFileSync(history,'utf8'));
const rows=cases().filter(row=>row.error);
assert.equal(rows.length,9);
const generic='unsupported planar context';
const dir='artifacts/131/p24-diagnostic-01/';

// Each ring is within the import limits, but the pair exceeds the
// diagnostic's worst-case count of tests. Retain the original refusal.
const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,2000,20,0,10,2000,20,1200,10,0,20,1200,
 ...[600,1300].flatMap(x=>[0,'CIRCLE',10,x,20,600,40,400]),0,'ENDSEC',0,'EOF',''].join('\n');
const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:8,name:'budget.dxf'}));
const big=JSON.stringify({model,p:rows[0].input.p});
for(const name of ['machining.before','machining']){
 const result=execFileSync(dir+name+'.exe',{input:big+'\n',encoding:'utf8'});
 assert.deepEqual(JSON.parse(result),{error:generic});
}
await runEdge(async page=>{
 const budget=await page.evaluate(input=>[true,false].map(old=>globalThis.runP24(input,old)),big);
 assert.deepEqual(budget,[{error:generic},{error:generic}]);
 const counts=await page.evaluate(async batch=>{
  const before=await import('/profile-inclusion-02/machining_web.js');
  const after=await import('/p24-diagnostic-01/machining_web.js');
  function receive(mod,input,interrupt=0){
   let calls=0;
   try{
    mod.calculate_interruptible(input,{cancelled(){
     calls++;
     return calls===interrupt;
    }});
   }catch(error){return {calls,error}}
   throw Error('Unexpected toolpath');
  }
  return batch.map(input=>{
   const old=receive(before,input);
   const current=receive(after,input);
   const last=receive(after,input,current.calls-1);
   return {old,current,last};
  });
 },rows.map(row=>JSON.stringify(row.input)));
 for(const [i,{old,current,last}] of counts.entries()){
  const {id,error}=rows[i];
  const expected=observations.find(o=>o.id===id);
  assert.equal(old.error,generic,id);
  assert.equal(current.error,error,id);
  assert.equal(current.calls-old.calls,expected.calls+1,id);
  assert.equal(last.error,'cancelled',id);
 }
 console.log('budget fallback and cancellation on the last inspected chord',counts.length);
});
