import assert from 'node:assert/strict';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {prepareMachiningContext,invalidateMachiningDependencies,usesPreviousStock,usesMachiningDependencies} from '../../../src/postprocessors/program.js';

const p={operation:'adaptive3d',tool:'flat',diameter:2,flute:12,reach:40,top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+'};
const size=[20,15,6],origin=resolveOrigin(size,p);
const make=(id,parameters=p)=>({id,name:'Operação '+id,selected:true,parameters:{...parameters},result:{p:{...parameters},modelSize:size,origin,paths:[[[2,2,-3],[15,2,-3]]],limits:{stockTop:0,top:0,bottom:-6},orientation:[0,0,0]}});
const a=make(1),b=make(2),rest=make(3,{...p,restMachining:true}),planar=make(4,{...p,operation:'contours2d',contourHeight:'previous'}),rest2=make(5,{...p,restMachining:true}),chain=[a,b,rest,planar,rest2];
assert.equal(usesPreviousStock(p),false);assert.equal(usesPreviousStock(rest.parameters),true);assert.equal(usesMachiningDependencies(planar.parameters),true);
assert.deepEqual(prepareMachiningContext(p,[{...a,result:null}]),{},'disabled option needs no previous paths');
assert.throws(()=>prepareMachiningContext(rest.parameters,[]),/anterior/);
assert.throws(()=>prepareMachiningContext(rest.parameters,chain,77),/não encontrada/);
const context=prepareMachiningContext(rest.parameters,[{...a,selected:false},b,rest],3);
assert.deepEqual(context.previousOperations.map(e=>e.id),[1,2]);assert.equal(context.previousOperations[0].result,a.result);
assert.equal(context.previousOperations[0].parameters,undefined,'transient context contains results, not editor or selection state');
for(const invalid of [{...b,result:null},{...b,result:{...b.result,paths:[]}},{...b,needsAreaReview:true}])assert.throws(()=>prepareMachiningContext(rest.parameters,[a,invalid]),/Operação 2/);
for(const change of [{top:1},{marginX:1},{bottomMargin:1},{originAxis:'y+'}])assert.throws(()=>prepareMachiningContext({...rest.parameters,...change},[a,b]),/montagem/);
assert.throws(()=>prepareMachiningContext(rest.parameters,[a,{...b,result:{...b.result,orientation:[0,90,0]}}]),/montagem/);
assert.throws(()=>prepareMachiningContext(rest.parameters,[a,{...b,result:{...b.result,modelSize:[21,15,6]}}]),/montagem/);

const untouched=invalidateMachiningDependencies(chain.map(e=>({...e,selected:false,name:'Nome novo'})),chain);
assert.deepEqual(untouched.map(e=>e.result),chain.map(e=>e.result),'visibility and names do not invalidate stock');
for(const change of [
 {result:null},
 {result:{...a.result,paths:[[[2,2,-4],[15,2,-4]]]}},
 {parameters:{...a.parameters,diameter:6}},
 {parameters:{...a.parameters,depth:4}},
 {parameters:{...a.parameters,areaMode:'faces',areaFaces:[1]}},
 {needsAreaReview:true}
]){
 const next=invalidateMachiningDependencies([{...a,...change},b,rest,planar,rest2],chain);
 assert.equal(next[1].result,b.result,'independent intervening operation keeps its path');
 for(const index of [2,3,4])assert.equal(next[index].result,null,'non-adjacent stock and mixed dependencies cascade');
 assert.match(next[2].staleReason,/Estoque/);
}
assert.equal(invalidateMachiningDependencies(chain,chain,[1])[2].result,null);
for(const next of [[b,a,rest,planar,rest2],[b,rest,planar,rest2],[a,make(9),b,rest,planar,rest2]]){
 const invalidated=invalidateMachiningDependencies(next,chain);
 for(const id of [3,4,5])assert.equal(invalidated.find(e=>e.id===id).result,null,'insert/remove/reorder invalidates full dependency chain');
}
const appended=make(6,{...p,restMachining:true});assert.equal(invalidateMachiningDependencies([...chain,appended],chain).at(-1),appended,'new calculated operation keeps its result');
assert.ok(chain.every(e=>e.result),'dependency invalidation is immutable');
console.log('PASS: rest context requires every physical predecessor in the same setup, names pending operations, ignores visibility and cascades stock/planar dependencies after tool, limits, path, insertion, removal and reorder changes.');
