import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepParallelFacesForModel,stepParallelJob} from '../../../src/importers/step-profiles.js';
import {generate,gcode,fromWork,pathDirectLink} from '../../../src/cam/engine.js';
import {validatedParallelLoop} from '../../../src/cam/3d/parallel-loops.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {detectCavity,createCavityGeometry} from '../../../src/cam/3d/cavity.js';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {simulationTimingSummary,motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {plate} from '../../helpers/roughing-3d-lead-model.mjs';

const machine=defaultMachineProfile();
const base={operation:'parallel',tool:'ball',diameter:2,flute:12,reach:26,shankDiameter:2,step:.6,depth:.5,feed:800,plunge:150,rpm:15000,
 safe:8,top:0,marginX:0,marginY:0,direction:'x',originRef:'model',originZ:'model-top',resolution:.25,
 meshTolerance:.05,meshMode:'adaptive',pathControl:'continuous',allowance:.05,limitTopRef:'stock-top',
 limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock'};
const run=(model,p,reduceFragments,context={},precleared=true)=>generate(model,{...base,...p,
 leads:{enabled:true,precleared,optimizeTransfers:true,reduceFragments}},undefined,{machine,...context});
const seconds=result=>simulationTimingSummary(result,machine).duration;

// Replay the NC, including independently expanded G2/G3 moves. The original
// cuts must remain an ordered subsequence. Only connections at cutting feed
// may be new. Plunges and the separately protected lead rows are not cuts.
function posted(result){
 const text=gcode(result,{postProcessor:'mach3'});
 assert.match(text,/\bG64\b/);
 const {start,moves}=ncMotionRecords(text.split('\n')),cuts=[];
 let lifts=0,a=start;
 for(const [mode,x,y,z,feed] of moves){
  const b=[x,y,z];
  if(mode==='G0'&&z>a[2]+1e-8)lifts++;
  if(mode==='G1'&&feed===result.p.feed)cuts.push({a,b});
  a=b;
 }
 return {cuts,lifts};
}
function compare(model,p,selection,guard,context={}){
 const before=run(model,p,false,context),after=run(model,p,true,context);
 const old=posted(before),current=posted(after),added=[];
 let i=0;
 for(const move of current.cuts){
  if(JSON.stringify(move)===JSON.stringify(old.cuts[i]))i++;
  else added.push(move);
 }
 assert.equal(i,old.cuts.length);
 assert.ok(added.length>0);
 assert.equal(added.length,after.finishingLinks.joins);
 assert.equal(added.length,old.lifts-current.lifts);
 assert.ok(seconds(after)<seconds(before));
 assert.deepEqual(after.leadMarkers,before.leadMarkers);
 const leads=r=>r.finishingLeads.rows.map(i=>r.paths[i]);
 assert.deepEqual(leads(after),leads(before));
 const arcs=r=>r.pathArcs?.flat().map(({start,end,...arc})=>arc);
 assert.deepEqual(arcs(after),arcs(before));
 for(const check of [pathDirectLink,validatedParallelLoop]){
  const count=r=>r.paths.filter((_,i)=>check(r,i)).length;
  assert.equal(count(after),count(before));
 }
 const surface=createSurfaceOracle(model,after.p,()=>{},context.parallelCAD);
 for(const move of added){
  const [a,b]=[move.a,move.b].map(q=>fromWork(q,after.origin));
  assert.ok(selection.segmentClearance(a,b)>=guard-1e-9);
  assert.ok(surface.violation(a,b,true)<=1e-8);
  for(const q of [a,b])assert.ok(q[2]>=after.limits.bottom-1e-8&&q[2]<=after.limits.top+1e-8);
 }
 assert.ok(motionPlan(after).segments.length);
 return {before,after};
}

test('Parallel · two rotated pockets retain the solid web, protected leads and transfer-only fallback',()=>{
 const model=plate(),p={areaMode:'cavity',areaCavities:[15,57].map(x=>detectCavity(model,{x,y:15})),
  parallelAngle:42,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
 const selection=createCavityGeometry(model,p);
 const {before}=compare(model,p,selection,1.003);
 assert.ok(before.finishingLinks.transfers>0);
 assert.equal(before.finishingLinks.joins,0);
 assert.equal(gcode(run(model,p,true,{},false)),gcode(run(model,p,false,{},false)));
 const blocked={...p,flute:1,shankDiameter:40};
 assert.equal(run(model,blocked,true).finishingLinks.joins,0);
});

test('Parallel · matching the projected STEP trim keeps the full cutter out of the circular void',async()=>{
 const occt=await initializeOCCT();
 const data=readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
 const raw=occt.ReadStepFile(data,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw);
 const source={key:'test',name:'plate.step',format:'step',lastModified:0,size:data.byteLength,
  step:encodeSTEPSource(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),translationMM)};
 const faces=stepParallelFacesForModel(source,model,model);
 const top=faces.find(face=>face.kind==='plane'&&face.outline?.length===2&&face.outline[0][0][2]===0);
 const p={areaMode:'faces',cadParallelFaces:[top.id],parallelAngle:20,top:1};
 const parallelCAD=stepParallelJob(source,model,model,p.cadParallelFaces);
 const selection=createCavityGeometry(model,{areaCavities:parallelCAD.regions},{checkSeed:false});
 assert.equal(parallelCAD.regions[0].loops.length,2);
 compare(model,p,selection,1.005,{parallelCAD});
});

test('Parallel · retain the same posted finishing arcs when merging rows on a curved face',()=>{
 const triangles=[];
 const point=(x,y)=>[x,y,.65*Math.cos(x/2)-1.2];
 for(let x=0;x<16;x++){
  const a=point(x,0),b=point(x+1,0),c=point(x+1,12),d=point(x,12);
  triangles.push([...a,...b,...c],[...a,...c,...d]);
 }
 const model={size:[16,12,5],triangles};
 const p={areaMode:'faces',areaFaces:triangles.map((_,i)=>i),step:.5};
 const {before,after}=compare(model,p,createSelectionGeometry(model,p),1.003);
 assert.ok(before.pathArcs.flat().length>0);
 assert.equal(after.finishingLinks.transfers,0);
 assert.ok(before.finishingLinks.transfers>0);
});
