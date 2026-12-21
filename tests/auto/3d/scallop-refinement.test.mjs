import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {scallopResidual} from '../../../src/cam/3d/scallop.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {simulationMotionSegments,Simulation} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

function board(curved=true){
 const triangles=[],size=[21,14,4];
 const at=(x,y)=>[x,y,curved?Math.sin(x*.78)*Math.cos(y*.8)-1.1:-.65];
 for(let y=0;y<12;y++)for(let x=0;x<16;x++){
  const a=at(x,y),b=at(x+1,y),c=at(x+1,y+1),d=at(x,y+1);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 // The reference face at Z0 defines the stock-top datum away from the test.
 triangles.push([20,14,0,21,14,0,20,14,-4]);
 return {size,triangles};
}
const p={operation:'scallop',tool:'ball',diameter:2,flute:12,reach:26,step:.5,depth:.5,feed:800,plunge:150,rpm:15000,
 safe:4,top:.15,marginX:0,marginY:0,direction:'x',originRef:'model',originZ:'model-top',resolution:.25,
 meshTolerance:.05,meshMode:'adaptive',pathControl:'continuous',allowance:0,zPrecleared:true,limitTopRef:'stock-top',
 limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',zRegion:[[0,0],[16,12]],
 scallopHeight:.06,zSlopeMin:0,zSlopeMax:45};
const cavity={loops:[[[1,1],[15,1],[15,11],[1,11]],[[6,4],[10,4],[10,8],[6,8]]],
 bounds:{min:[1,1],max:[15,11]},seed:[3,3],planeZ:0};

const params={...p,zRegion:undefined,areaMode:'cavity',areaCavities:[cavity]};
const complex=board();

test('Scallop · refining a curved cavity retains the old passes and protects the island on exported moves',()=>{
 const old=generate(complex,params),off=generate(complex,{...params,scallopRefine:false});
 assert.deepEqual(off.paths,old.paths);
 assert.deepEqual(off.scallop,old.scallop);
 assert.equal(gcode(off),gcode(old));
 const result=generate(complex,{...params,scallopRefine:true});
 const {scallop:s,paths}=result;
 assert.equal(s.refinement.beforeCovered,old.scallop.covered);
 assert.equal(s.refinement.beforeAtTarget,old.scallop.atTarget);
 assert.ok(s.atTarget>old.scallop.atTarget&&s.covered>=old.scallop.covered);
 assert.ok(s.p95<=old.scallop.p95&&s.max<=old.scallop.max);
 assert.ok(s.refinement.passes>0);
 assert.equal(paths.length,old.paths.length+s.refinement.passes);
 assert.deepEqual([...paths.slice(0,old.paths.length-1),paths.at(-1)],old.paths);
 const nc=gcode(result,{postProcessor:'mach3'});
 assert.match(nc,/G54 G64/);
 const segments=[...simulationMotionSegments(result)],moves=ncMotionRecords(nc.split('\n')).moves;
 const oracle=createSurfaceOracle(complex,params);
 assert.equal(moves.length,segments.length);
 for(const [i,[kind,x,y,z]] of moves.entries()){
  const a=segments[i].a,b=fromWork([x,y,z],result.origin);
  assert.ok(b.every((v,j)=>Math.abs(v-segments[i].b[j])<.00051));
  if(kind==='G0')continue;
  assert.ok(oracle.violation(a,b,true)<=0);
  for(const t of [0,.25,.5,.75,1]){
   const [u,v]=a.map((s,j)=>s+t*(b[j]-s));
   assert.ok(u>=1&&u<=15&&v>=1&&v<=11&&!(u>6&&u<10&&v>4&&v<8));
  }
 }
 const sim=new Simulation(result);
 assert.ok(sim.advance(sim.plan.duration,100000,Infinity)&&sim.stock.removed>0);
});

test('Scallop · recovers a narrow contact band on a wider flat without jumping a gap or passing through a clamp',()=>{
 // This strip is selected on an open flat, not a slot smaller than the cutter.
 const model=board(false);
 for(const t of model.triangles.slice(0,-1))for(let i=0;i<9;i+=3)if(t[i]===10)t[i]=9.32;
 const loops=[[[1,1],[7,1],[7,11],[1,11]],[[9,1],[9.32,1],[9.32,5],[9,5]]];
 const areaCavities=loops.map(loop=>({loops:[loop],bounds:{min:loop[0],max:loop[2]},seed:[loop[0][0]+.1,2],planeZ:0}));
 const q={...params,areaCavities},old=generate(model,q),newParams={...q,scallopRefine:true};
 const next=generate(model,newParams);
 assert.ok(old.scallop.covered<old.scallop.samples);
 assert.equal(next.scallop.covered,next.scallop.samples);
 assert.ok(next.paths.some(row=>row.every(([x])=>x>9)));
 assert.ok(next.paths.every(row=>row.every(([x])=>x<7)||row.every(([x])=>x>9)));
 const fixtures=[{id:'cap',name:'Stop',type:'box',x:9.16,y:3,z:0,width:.8,depth:5,height:2,clearance:0}];
 const blocked=generate(model,newParams,undefined,{fixtures});
 assert.equal(blocked.scallop.refinement.passes,0);
 assert.deepEqual(blocked.paths,old.paths);
 assert.ok(blocked.scallop.covered<blocked.scallop.samples);
});

test('Scallop · preserves upper Z, allowance and assembly limits, rejects invalid refinement flags',()=>{
 const flat=board(false);
 for(const t of flat.triangles.slice(0,-1))for(let i=0;i<9;i+=3)if(t[i]<=6)t[i+2]=0;
 const q={...p,limitTopRef:'model-top',allowance:.02,scallopRefine:true};
 const result=generate(flat,q);
 assert.ok(result.scallop.refinement.topLimited>0);
 assert.ok(result.paths.every(row=>row.every(([x,,z])=>x>6&&z<=0&&z>=-.63)));
 assert.throws(()=>generate(flat,{...q,scallopRefine:1}),/Reforço/);
 assert.throws(()=>generate(flat,{...q,operation:'parallel'}),/Reforço/);
 assert.throws(()=>generate(flat,{...q,zPrecleared:false}),/desbastada/);
 assert.throws(()=>generate(complex,{...q,flute:.2,reach:.2},undefined,{machine:{holderDiameter:35,holderLength:10}}),/folga|comprimento|Nenhuma passada/i);
});

test('Scallop · incremental coverage equals a full replay, including missing samples',()=>{
 const samples=[[0,0,0,1],[1,0,0,.8],[2,0,0,1],[3,0,0,1],[7,0,0,1]];
 const a=[{a:[0,0,.05],b:[1,0,.14]}],b=[{a:[1,0,.04],b:[3,0,.08]}];
 const initial=scallopResidual(samples,a,1,.02,.06);
 assert.deepEqual(scallopResidual(samples,b,1,.02,.06,initial.residuals),scallopResidual(samples,[...a,...b],1,.02,.06));
});
