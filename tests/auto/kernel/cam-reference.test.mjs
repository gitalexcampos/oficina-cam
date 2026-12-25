import test from 'node:test';
import assert from 'node:assert/strict';
import {drillPointLength} from '../../../src/cam/2d/drilling.js';
import {stepHolesForModel,stepPocketFloorsForModel} from '../../../src/importers/step-profiles.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';
import {referenceIds,referenceCase,referenceHash,plateProject,calculateReference,postReference,fingerprint} from '../../helpers/cam-reference.mjs';
import expected from '../../fixtures/cam-reference.json' with {type:'json'};

test('CAM reference / measured 2D, 3D and heavy inputs',async()=>{
 // The standalone benchmark also verifies the full cold and warm outputs.
 for(const id of ['2d','3d','heavy']){
  const input=await referenceCase(id);
  assert.equal(referenceHash(input),expected[id].sha256.input,id);
 }
 assert.deepEqual(Object.keys(expected),referenceIds);
});

for(const id of ['face','p01'])test('CAM reference / '+id,async()=>{
 const input=await referenceCase(id);
 const result=calculateReference(structuredClone(input)),nc=postReference(result);
 assert.deepEqual(fingerprint(input,result,nc,toolpathDisplay(result)),expected[id]);
 if(id==='face'){
  assert.deepEqual(result.face.levels,[1.5,1,.5,0]);
  assert.equal(result.face.cutPasses,156);
 }
 if(id==='p01'){
  assert.deepEqual(result.origin.position,[0,0,0]);
  assert.equal(result.toolChanges,1);
  const [pocket,drill]=result.operations.map(entry=>entry.result);
  assert.deepEqual(pocket.contours.zs,[-2,-4]);
  assert.equal(pocket.contours.coverage.remainingCells,0);
  assert.deepEqual(drill.paths.map(row=>row.at(-1)),[[10,10,-11.7],[70,10,-11.7],[70,40,-11.7],[10,40,-11.7]]);
  const penetration=-drill.paths[0].at(-1)[2]-input.model.size[2];
  assert.ok(penetration>drillPointLength(drill.p.diameter,drill.p.drillAngle)&&penetration<=2);
 }
});

test('P01 / five STEP regions survive an in-memory OFCAM round trip',async()=>{
 const project=await plateProject();
 const {originalModel:model,source}=project;
 assert.deepEqual(model.size,[80,50,10]);
 const floors=stepPocketFloorsForModel(source,model,model),holes=stepHolesForModel(source,model,model);
 assert.equal(floors.length,1);
 assert.equal(holes.length,4);
 assert.equal(new Set([...floors,...holes].map(region=>region.matchKey)).size,5);
 const [floor]=floors;
 assert.equal(floor.planeZ,-4);
 assert.deepEqual(floor.bounds,{min:[18,13],max:[62,37]});
 assert.equal(floor.loops.length,1);
 for(const [x,y] of floor.loops[0]){
  // Distance from the inner 32 x 12 rectangle to the R6 boundary.
  assert.ok(Math.abs(Math.hypot(Math.max(0,Math.abs(x-40)-16),Math.max(0,Math.abs(y-25)-6))-6)<1e-6);
 }
 for(const hole of holes){
  assert.equal(hole.circle.radius,2.5);
  assert.deepEqual(hole.drilling,{type:'through',entryZ:0,bottomZ:-10});
 }
 const reopened=parseProject(serializeProject(project));
 assert.ok(reopened.source.step.data===source.step.data,'original STEP survives reopening');
 assert.equal(reopened.operations[0].parameters.cadPocket.matchKey,floor.matchKey);
 assert.deepEqual(reopened.operations[1].parameters.drillHoles.map(h=>h.matchKey),holes.map(h=>h.matchKey));
 const input={model:reopened.originalModel,operations:reopened.operations};
 const result=calculateReference(input);
 const capture=fingerprint(input,result,postReference(result),toolpathDisplay(result));
 // The reader normalizes parameter objects. Check only regenerated outputs.
 for(const key of ['paths','links','motion','mach3','display']){
  assert.equal(capture.sha256[key],expected.p01.sha256[key],key);
 }
});
