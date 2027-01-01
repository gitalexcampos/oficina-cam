// @ts-check
// Reuse exactly the 12 ridge inputs from editor-gaps. Only refusal cases
// reach this suite. Never call the planner at or below the row budget.
import assert from 'node:assert/strict';
import {generate,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {cases as surface} from './surface.mjs';

const budget='Percurso excede 350 mil pontos. Aumente o passo lateral ou a camada.';
const range='Quantidade de faixas ou alturas fora do intervalo numérico. Verifique o passo lateral e a camada.';

function beforeSampling(event){
 assert(!event.message?.startsWith('Resolução por tolerância: faixa '),'unexpected row sampling');
}

export function cases(){
 const seeds=surface().filter(r=>r.input.p.operation==='rough'&&r.expected?.paths?.length);
 assert.equal(seeds.length,12);
 const result=[];
 for(const {id:seed,input:{model,p:source}} of seeds){
  assert.equal(source.direction,'y');
  const axis=source.originAxis.startsWith('x')?0:1;
  const across=model.size[axis]+2*(axis===0?source.marginX:source.marginY);
  const base={...source,meshMode:'adaptive',pathControl:'continuous'};
  const {stockTop,bottom}=resolveMachiningLimits(model.size,base);
  const height=stockTop-bottom;
  const passes=Math.ceil(across/base.step)+1;
  const firstExcessLayer=Math.floor(175000/passes)+1;
  function sample(label,patch,expected,safeRows=true,safeLevels=true){
   const id='rough-limits-'+label+'-'+seed;
   const p={...base,...patch};
   const rows=Math.ceil(across/p.step);
   const levels=Math.ceil(height/p.depth);
   const pairs=(rows+1)*levels;
   assert.equal(Number.isSafeInteger(rows),safeRows,id);
   assert.equal(Number.isSafeInteger(levels),safeLevels,id);
   assert.equal(Number.isSafeInteger(pairs),expected===budget,id);
   assert(pairs>175000,id);
   if(label==='row-budget')assert.equal(pairs,175001,id);
   if(label==='layer-budget')assert(pairs-passes<=175000,id);
   const input=structuredClone({model,p});
   try{
    generate(structuredClone(model),p,beforeSampling);
   }catch(error){
    if(!(error instanceof Error)||error.constructor!==Error)throw error;
    assert.equal(error.message,expected,id);
    result.push({id,input,error:error.message});
    return;
   }
   assert.fail(id+' expected a refusal');
  }
  sample('row-budget',{step:across/174999.5,depth:height},budget);
  sample('layer-budget',{depth:height/(firstExcessLayer-.5)},budget);
  sample('row-range',{step:1e-18},range,false);
  sample('layer-range',{depth:1e-18},range,true,false);
  sample('product-range',{step:1e-7,depth:1e-8},range);
 }
 assert.equal(result.length,60);
 assert.equal(new Set(result.map(r=>r.id)).size,result.length);
 return result;
}
