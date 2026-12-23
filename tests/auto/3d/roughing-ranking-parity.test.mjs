import assert from 'node:assert/strict';
import {sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {traceAdaptive2DWave} from '../../../src/cam/adaptive/adaptive-2d-wave.js';

// Rejecting a complete front exposes the entire ranking, including ties.
// Opening only the first proposal instead tests lazy batches and memo reuse.
function trial({rust,layout='long-straight',origin=[0,0],limit=90,scale=1000,
                entries=[],accept=false,grow=false}){
 const radius=2,[ox,oy]=origin,root=[ox+2,oy-2.01];
 const bounds={min:origin,max:[ox+15,oy+8]};
 const previous=process.env.OFICINA_CAM_CORE_JS;
 let stock;
 try{
  if(rust)delete process.env.OFICINA_CAM_CORE_JS;
  else process.env.OFICINA_CAM_CORE_JS='1';
  stock=sweptStock(radius,{stockBounds:bounds},bounds);
 }finally{
  if(previous===undefined)delete process.env.OFICINA_CAM_CORE_JS;
  else process.env.OFICINA_CAM_CORE_JS=previous;
 }
 assert.equal(Boolean(stock.kernel),rust);
 let batches=0,cursor=0,done=false;
 if(rust){
  const api=stock.kernel;
  assert.equal(typeof api.wave_rank,'function');
  stock.kernel={...api,wave_estimate(){assert.fail('Expected a batched stock query');},
   wave_rank(...args){
    const n=api.wave_rank(...args);
    if(++batches===1&&grow)api.memory.grow(1);
    return n;
   }};
 }
 const attempted=[],moves=[];
 const geometry={...bounds,segment(a,b){attempted.push(b);return accept?Infinity:0;}};
 const p={radius,radialEngagement:.8,tolerance:.1,engagementDegrees:limit,clearance:2,
  snap:(v,i)=>origin[i]+Math.round((v-origin[i])*scale)/scale,
  entry:{center:root,radius},safeZ:4,waveLayout:layout};
 const result=traceAdaptive2DWave({geometry,stock,p,root,z:-1,verifiedSeeds:[],
  coverage:{complete:()=>done,accept(){done=true;}},
  memo:{front:()=>entries[cursor++]??={}},
  certifyEngagement:()=>true,clearedSweep:()=>false,append:(kind,to)=>moves.push([kind,to])});
 return {batches,entries,plan:{attempted,moves,result}};
}

for(const layout of ['long-straight','clockwise','standard']){
 for(const origin of [[0,0],[-198.0015,1.9995],[2.00049,-162.77777]]){
  for(const [limit,scale] of [[90,1000],[53.13010235415598,1000],[45,2]]){
   const options={layout,origin,limit,scale};
   const js=trial({...options,rust:false}),wasm=trial({...options,rust:true,grow:true});
   assert.deepEqual(wasm.plan,js.plan);
   assert.deepEqual(wasm.entries,js.entries);
   assert.equal(wasm.batches,layout==='long-straight'?4:3);
   const replay=trial({...options,rust:true,entries:wasm.entries});
   assert.equal(replay.batches,0);
   assert.deepEqual(replay.plan,js.plan);
  }
 }
}

const first=trial({rust:true,accept:true});
assert.equal(first.batches,1);
assert.equal(first.plan.result.frontCuts,1);
assert.deepEqual(first.plan,trial({rust:false,accept:true}).plan);
// A later layer can have the same stock but different collision constraints.
// Reuse only the ranking, recheck each move, and add the missing lengths.
const later=trial({rust:true,entries:first.entries});
assert.equal(later.batches,3);
assert.equal(later.plan.result.frontCuts,0);
assert.deepEqual(later.plan,trial({rust:false}).plan);
assert.deepEqual(later.plan.attempted.slice(0,2),[[1.854,-1.274],[2.146,-1.274]]);
console.log('PASS: batched wave rankings, stable ties, translated snap, Wasm growth and partial replays.');
