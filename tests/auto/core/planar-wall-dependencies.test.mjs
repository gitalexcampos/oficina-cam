import assert from 'node:assert/strict';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {prepareMachiningContext,invalidateMachiningDependencies,usesMachiningDependencies,usesPlanarWallStock,createProgram} from '../../../src/postprocessors/program.js';
import {createStock,Simulation} from '../../../src/simulation/simulation.js';

const size=[4,3,4];
const base={operation:'rough',tool:'flat',diameter:.4,flute:10,flutes:2,reach:20,resolution:.5,step:.25,feed:1200,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,marginX:0,marginY:0,bottomMargin:0,top:0,direction:'x',originAxis:'x+',originRef:'stock',originPoint:0,originZ:'stock-top'};
const result=(p=base,y=.5,z=-3)=>({p:{...p},origin:resolveOrigin(size,p),modelSize:size,orientation:[0,0,0],paths:[[[.25,y,z],[3.75,y,z]]],limits:{stockTop:0,top:0,bottom:-4}});
const entry=(id,p=base,y=.5)=>({id,name:'Operação '+id,toolNumber:1,selected:true,parameters:{...p},result:result(p,y)});
const a=entry('A',base,.25),b=entry('B',base,1.25),fixed=entry('C',{...base,operation:'contours2d',contourHeight:'lower'},2.25),after=entry('D',{...base,operation:'contours2d',contourHeight:'surface'},2.25);
const previous=entry('E',{...base,operation:'contours2d',contourHeight:'previous'}),finishes=[previous,fixed,after],chain=[a,b,...finishes];

for(const contourHeight of ['previous','surface','lower']){
 const p={...base,operation:'contours2d',contourHeight};
 assert(usesPlanarWallStock(p)&&usesMachiningDependencies(p),'every planar height mode needs physical predecessor stock');
 assert.deepEqual(prepareMachiningContext(p,[]),{previousOperations:[]},'the first planar operation can inspect the initial block');
 assert.deepEqual(prepareMachiningContext(p,chain,a.id),{previousOperations:[]});
 const context=prepareMachiningContext(p,[{...a,selected:false},b,fixed],fixed.id);
 assert.deepEqual(context.previousOperations.map(e=>e.id),['A','B'],'unchecked prior operations still affect physical stock');
 assert.equal(context.previousOperations[0].result,a.result);
 assert(!Object.hasOwn(context.previousOperations[0],'parameters'),'editor data is not duplicated into worker context');
 for(const invalid of [{...a,result:null},{...a,needsAreaReview:true},{...a,result:{...a.result,paths:[[]]}}])assert.throws(()=>prepareMachiningContext(p,[invalid,b,fixed],fixed.id),/Operação A/,'even a nonadjacent missing predecessor is named');
 assert.throws(()=>prepareMachiningContext({...p,marginX:1},[a,b]),/montagem/);
 assert.throws(()=>prepareMachiningContext(p,chain,'missing'),/não encontrada/);
}
assert.deepEqual(prepareMachiningContext(base,[{...a,result:null}]),{},'ordinary independent operations retain the prior behavior');

const snapshot=structuredClone(chain);
function assertStaleFinishes(changed){
 for(const {id} of finishes){
  const row=changed.find(e=>e.id===id);
  assert.equal(row.result,null,'stock changes invalidate every later planar finish, including explicit heights');
  assert.equal(row.staleReason,'Estoque das paredes alterado. Recalcule o acabamento.');
 }
}
for(const patch of [
 {result:null},
 {result:result(base,.5,-2)},
 {parameters:{...base,diameter:.6}},
 {parameters:{...base,depth:2}},
 {parameters:{...base,areaMode:'faces',areaFaces:[1]}},
 {needsAreaReview:true},
]){
 const changed=invalidateMachiningDependencies([{...a,...patch},b,...finishes],chain);
 assert.equal(changed[1].result,b.result,'an independent intervening operation stays calculated');
 assertStaleFinishes(changed);
}
const inserted=entry('inserted',previous.parameters);
for(const prefix of [[b,a],[b],[entry('replacement'),b],[a,entry('new'),b],[a,inserted,b]]){
 const changed=invalidateMachiningDependencies([...prefix,...finishes],chain);
 for(const [index,row] of prefix.entries())assert.equal(changed[index],row,'independent and newly calculated operations keep their results');
 assertStaleFinishes(changed);
}
assertStaleFinishes(invalidateMachiningDependencies(chain,chain,['A']));
const presentation=invalidateMachiningDependencies(chain.map(e=>({...e,name:'Novo nome',selected:false})),chain);
assert.deepEqual(presentation.map(e=>e.result),chain.map(e=>e.result),'renaming and visibility do not alter stock');
assert.deepEqual(chain,snapshot,'dependency checks leave the original project immutable');

const seed={x0:0,y0:0,h:.25,nx:16,ny:12,heights:Float64Array.from({length:16*12},(_,k)=>k%16<4?0:-2)};
const inherited={...fixed,result:{...fixed.result,restStock:seed,contours:{wallClearance:{active:true,adjusted:true,source:'previous-operations',resolution:.25,sourceOperationIds:['A','B'],sourceNames:[a.name,b.name]}}}};
const isolated=createProgram([inherited]),complete=createProgram([a,b,inherited]);
assert.deepEqual(createStock(isolated).heights,createStock(inherited.result).heights,'isolated planar simulation starts at the reconstructed predecessor stock');
assert.equal(createStock(isolated).initialState,'previous-operations');
assert(createStock(complete).heights.every(v=>v===0),'a complete program starts from its initial block');
assert.throws(()=>createProgram([a,inherited]),/omite uma operação anterior necessária/);
assert.throws(()=>createProgram([b,inherited]),/omite uma operação anterior necessária/);
assert.throws(()=>createProgram([{...inherited,result:{...inherited.result,restStock:undefined}}]),/fontes de estoque indisponíveis/,'an active stock certificate cannot export without its seed');

// If all reconstructed stock is below the flute, the seed is still needed to
// represent that cleared material. Conversely the long-flute fast path never
// reconstructed anything, so its informational predecessor list needs no seed.
const cleared={...inherited,result:{...inherited.result,contours:{wallClearance:{...inherited.result.contours.wallClearance,active:false,adjusted:false}}}};
assert.equal(createStock(createProgram([cleared])).initialState,'previous-operations');
assert.throws(()=>createProgram([a,cleared]),/omite uma operação anterior necessária/);
const long={...fixed,result:{...fixed.result,contours:{wallClearance:{active:false,adjusted:false,source:'previous-operations',resolution:null,sourceOperationIds:['A','B']}}}};
assert.doesNotThrow(()=>createProgram([long]),'long-flute planar paths remain independently exportable without unnecessary stock reconstruction');

const finish=simulation=>{while(!simulation.advance(simulation.plan.duration,10000,Infinity)){}return simulation;};
const simulation=new Simulation(isolated),initial=simulation.stock.heights.slice(),sourceCopy=seed.heights.slice();
finish(simulation);const completed=simulation.stock.heights.slice();
assert(simulation.stock.removed>0);assert.deepEqual(seed.heights,sourceCopy,'simulation does not mutate the worker stock seed');
simulation.reset();assert.deepEqual(simulation.stock.heights,initial,'reset restores inherited stock, not a solid block');
finish(simulation);assert.deepEqual(simulation.stock.heights,completed);

// A later seed is a planning certificate, not permission to erase material
// midway through the simulation. Compare identical actual motions without it.
const {restStock,contours,...withoutSeed}=inherited.result;
const reference=createProgram([a,b,{...inherited,result:withoutSeed}]);
assert.deepEqual(finish(new Simulation(complete)).stock.heights,finish(new Simulation(reference)).stock.heights,'later planar operation cannot reset cumulative stock');

console.log('PASS: all planar height modes reconstruct physical predecessors, named missing-path errors, nonadjacent stock invalidation, selected-prefix safety, long-flute export, isolated simulation seed/reset and no mid-program stock reset.');
