import assert from 'node:assert/strict';
import {normalize,resolveOrigin,fromWork} from '../../../src/cam/engine.js';
import {fitMach3Arcs,validatedPathArcs,mach3ArcSamples} from '../../../src/cam/arc-motion.js';
import {minimumCutHeight,usesPreviousPlanarHeight,withPreviousPlanarHeight,invalidatePlanarDependencies} from '../../../src/postprocessors/program.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const base={operation:'contours2d',contourHeight:'previous',tool:'flat',diameter:4,flute:15,flutes:2,step:1,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'adaptive',meshTolerance:.1,originAxis:'x+',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,areaMode:'stock'};
const origin=resolveOrigin([40,40,20],base);
const result=(zs,p=base)=>({p,origin,modelSize:[40,40,20],limits:{top:10,bottom:-20},paths:[zs.map((z,i)=>[10+i,10,z])]});
const entry=(id,parameters=base,computed=result([-4,-3,-2],parameters))=>({id,name:'Operação '+id,toolNumber:1,parameters,selected:true,result:computed});
const near=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-9,message??`${actual} != ${expected}`);

// The reference is the lowest actual exported cutting position, not the last
// point, a programmed lower limit, safe Z, or an unrounded input coordinate.
const source=entry(1,{...base,operation:'adaptive3d'}),finish=entry(2);
const quantizedBottom=origin.position[2]+Number((-4-origin.position[2]).toFixed(3));
near(minimumCutHeight(source.result),quantizedBottom);
assert.notEqual(quantizedBottom,source.result.limits.bottom);
assert.equal(minimumCutHeight(null),null);assert.equal(minimumCutHeight({...source.result,paths:[[]]}),null);
assert.equal(minimumCutHeight({...source.result,paths:[[[0,0,NaN]]]}),null);
assert.equal(usesPreviousPlanarHeight(base),true);
assert.equal(usesPreviousPlanarHeight({operation:'contours2d'}),true);
for(const p of [{...base,contourHeight:'surface'},{...base,contourHeight:'lower'},{...base,operation:'parallel'}])assert.equal(usesPreviousPlanarHeight(p),false);

const dirty={...base,contourPreviousZ:999,contourPreviousName:'Obsoleto'},snapshot=structuredClone(dirty);
const resolved=withPreviousPlanarHeight(dirty,[source]);
near(resolved.contourPreviousZ,quantizedBottom);assert.equal(resolved.contourPreviousName,source.name);assert.equal(resolved.contourHeight,'previous');assert.deepEqual(dirty,snapshot);
assert.equal(withPreviousPlanarHeight(dirty,[]).contourPreviousZ,undefined,'first operation falls back to the selected surface');
assert.equal(withPreviousPlanarHeight(dirty,[source,finish],source.id).contourPreviousZ,undefined,'editing the first operation has no predecessor');
near(withPreviousPlanarHeight(base,[{...source,selected:false},finish],finish.id).contourPreviousZ,quantizedBottom,'visibility does not change the machining order');
const last=entry(3,{...base,operation:'parallel'},result([-7,-6]));
near(withPreviousPlanarHeight(base,[source,finish,last]).contourPreviousZ,minimumCutHeight(last.result),'new drafts use the final operation in the tree');
near(withPreviousPlanarHeight(base,[source,finish,last],finish.id).contourPreviousZ,quantizedBottom,'editing uses its own predecessor, not the final operation');
assert.throws(()=>withPreviousPlanarHeight(base,[source],99),/não encontrada/);
for(const invalid of [{...source,result:null},{...source,needsAreaReview:true},{...source,result:{...source.result,paths:[]}},{...source,result:{...source.result,paths:[[]]}}]){
 assert.throws(()=>withPreviousPlanarHeight(base,[last,invalid]),/anterior|Recalcule/,'never silently skip a pending predecessor');
}
for(const contourHeight of ['surface','lower'])assert.deepEqual(withPreviousPlanarHeight({...dirty,contourHeight},[{...source,result:null}]),{...base,contourHeight},'explicit heights need no predecessor and discard transient context');

// Arc extrema between stored vertices are real machine cuts. Exercise both
// vertical planes, both directions and all four G54 orientations independently.
let arcCases=0;
for(const plane of ['G18','G19'])for(const axis of ['x+','y+','x-','y-'])for(const clockwise of [false,true]){
 const p={...base,operation:'parallel',originAxis:axis},o=resolveOrigin([40,40,20],p),axes=plane==='G18'?[2,0,1]:[1,2,0],bottom=plane==='G18'?Math.PI:1.5*Math.PI;
 const row=Array.from({length:40},(_,i)=>{const angle=bottom+(clockwise?-1:1)*(-.8+1.6*i/39),w=[0,0,0];w[axes[0]]=6+4*Math.cos(angle);w[axes[1]]=6+4*Math.sin(angle);w[axes[2]]=3;return fromWork(w,o);});
 const arcs=fitMach3Arcs(row,o,.1,()=>true,{planes:[plane]});
 const r={p,origin:o,modelSize:[40,40,20],paths:[row],pathArcs:[arcs]},valid=validatedPathArcs(r,0,o);
 assert.ok(valid.length>0,plane+' must exercise fitted arcs');
 const sampled=Math.min(...valid.flatMap(a=>[...mach3ArcSamples(a,o,.000001)].map(point=>point[2])));
 const lowest=minimumCutHeight(r);assert.ok(lowest<=sampled+1e-9&&sampled-lowest<.000003,'analytical minimum bounds an independent dense arc replay');
 assert.ok(lowest<Math.min(...row.map(point=>point[2]))-.0001,'interior arc minimum is below every stored endpoint');arcCases++;
}

// Consecutive arcs share a vertex. Advancing past the first arc must inspect
// the arc starting at that same vertex, just as the G-code generator does.
{
 const o={position:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,1]]};
 const second=Array.from({length:14},(_,i)=>{const t=1.5*Math.PI-.8+1.6*i/13;return [0,4*Math.cos(t),-3+4*Math.sin(t)];});
 const first=Array.from({length:15},(_,i)=>{const t=-Math.PI/2-.7+.7*i/14;return [0,second[0][1]+5*Math.cos(t),second[0][2]+5+5*Math.sin(t)];});
 first[first.length-1]=second[0].slice();
 const row=[...first,...second.slice(1)],firstArcs=fitMach3Arcs(first,o,.1,()=>true,{planes:['G19']}),secondArcs=fitMach3Arcs(second,o,.1,()=>true,{planes:['G19']}).map(arc=>({...arc,start:arc.start+first.length-1,end:arc.end+first.length-1}));
 const r={p:base,origin:o,modelSize:[20,20,20],paths:[row],pathArcs:[[...firstArcs,...secondArcs]]},arcs=validatedPathArcs(r,0,o);
 assert.equal(arcs.length,2);assert.equal(arcs[0].end,arcs[1].start,'fixture has adjacent exported arcs');
 const sampled=Math.min(...arcs.flatMap(arc=>[...mach3ArcSamples(arc,o,.0000001)].map(point=>point[2]))),lowest=minimumCutHeight(r);
 assert.ok(lowest<=sampled+1e-9&&sampled-lowest<.0000003,'minimum includes the second arc interior extremum');
 assert.ok(Math.min(...row.map(point=>point[2]))-lowest>.007,'the second arc cuts below all stored vertices');
}

// Changed predecessor identity or geometry invalidates only the dependent
// chain. Explicit-height operations form a new independent boundary.
const chain=[source,finish,entry(3),entry(4,{...base,contourHeight:'surface'}),entry(5)];
const unchanged=invalidatePlanarDependencies(chain.map(e=>({...e,selected:!e.selected})),chain);
assert.deepEqual(unchanged.map(e=>e.result),chain.map(e=>e.result),'selection changes preserve cached paths');
for(const next of [chain.map((e,i)=>i===0?{...e,result:result([-5,-4])}:e),chain.map((e,i)=>i===0?{...e,result:null}:e),chain.map((e,i)=>i===0?{...e,needsAreaReview:true}:e)]){
 const invalidated=invalidatePlanarDependencies(next,chain);
 assert.equal(invalidated[1].result,null);assert.equal(invalidated[2].result,null);assert.match(invalidated[1].staleReason,/anterior/);
 assert.equal(invalidated[3].result,chain[3].result);assert.equal(invalidated[4].result,chain[4].result);
}
const explicitChange=invalidatePlanarDependencies(chain,chain,[source.id]);assert.equal(explicitChange[1].result,null);assert.equal(explicitChange[2].result,null);
const removed=invalidatePlanarDependencies(chain.slice(1),chain);assert.equal(removed[0].result,null);assert.equal(removed[1].result,null,'removing a predecessor cascades');
const swapped=invalidatePlanarDependencies([finish,source,...chain.slice(2)],chain);assert.equal(swapped[0].result,null);assert.equal(swapped[2].result,null);assert.equal(swapped[1].result,source.result);
assert.ok(chain.every(e=>e.result),'invalidation does not mutate the original tree');
const inserted=entry(6);assert.equal(invalidatePlanarDependencies([...chain,inserted],chain).at(-1),inserted,'newly saved operations retain their calculated result');

// Save only the mode; the runtime coordinate must be recalculated from the
// reopened tree, and the removed legacy pass count must not be restored.
const model=normalize([[0,0,0,12,0,1,12,10,1],[0,0,0,12,10,1,0,10,0]]);
const parameters={...resolved,contourPasses:99};
const saved=parseProject(serializeProject({name:'Altura anterior',originalModel:model,tools:[],draft:{parameters,toolNumber:1},operations:[{id:1,name:'Acabamento',toolNumber:1,parameters}]}));
for(const p of [saved.draft.parameters,saved.operations[0].parameters]){
 assert.equal(p.contourHeight,'previous');assert.equal(p.contourPreviousZ,undefined);assert.equal(p.contourPreviousName,undefined);assert.equal(p.contourPasses,undefined);
}
console.log('PASS: previous-operation planar height uses actual quantized cuts and vertical arc extrema, respects tree order independently of visibility, rejects stale predecessors, invalidates dependency chains and stores only persistent mode.',{arcCases});
