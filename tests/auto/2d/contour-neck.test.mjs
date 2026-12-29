// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateReference,postReference} from '../../helpers/cam-reference.mjs';
import {neckCase,necks,inspectNeck} from '../../helpers/contour-neck.mjs';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {createProgram,requiresToolChange} from '../../../src/postprocessors/program.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';

function verify(input,gap=null){
 const result=calculateReference(input);
 const {p}=input,stats=inspectNeck(input,postReference(result));
 const detail=JSON.stringify(stats);
 assert.ok(stats.film.every(v=>v<=p.meshTolerance),detail);
 assert.ok(stats.clearance>=.003-1e-7,detail);
 assert.ok(stats.rapid<=1e-7,detail);
 assert.ok(Math.abs(stats.minZ+5-p.allowance)<1e-7,detail);
 assert.ok(stats.axial<=(p.contourMultiLayer?p.depth:5-p.allowance)+1e-7,detail);
 if(gap!==null)for(const ys of stats.crossings){
  // A full slot opening followed by the small increment on the island
  // side. No extra full-width pass or deep plunge inside the corridor.
  if(gap<=0)assert.deepEqual(ys,[]);
  else{
   assert.equal(ys.length,2,detail);
   const width=Math.abs(ys[1]-ys[0]);
   assert.ok(width<=p.step&&width<=gap-.006+1e-7,detail);
  }
 }
 assert.equal(result.contours.coverage.remainingCells,0);
 assert.ok(result.contours.coverage.wallSegments>0);
 return result;
}

for(const [name,options] of necks)test('NC wall sweep / '+name,async()=>{
 const input=await neckCase(options);
 const gap=name==='islands-b'?.4:options.angle?null:options.gap??null;
 const result=verify(input,gap);
 if(name==='islands-b'){
  assert.equal(result.contours.coverage.residualPaths,0);
  for(const {firstPath,paths} of result.contours.sequence){
   const passes=result.contours.passIndices.slice(firstPath,firstPath+paths);
   assert.equal(passes.filter(i=>i===0).length,3);
  }
 }
});

test('removing the wall pass breaks the certificate even with all centre strokes intact',async()=>{
 const {pocketWalls,missingWallSegments}=await import('../../../src/cam/2d/pocket-walls.js');
 const input=await neckCase({single:true});
 const {p}=input,result=calculateReference(input);
 const walls=pocketWalls(p.areaCavities,3.303,p.meshTolerance);
 const audit=paths=>missingWallSegments(walls,paths,p.meshTolerance);
 assert.equal(audit(result.paths),0);
 assert.ok(audit(result.paths.slice(1))>0);
});

test('assembly selects the first instance only',async()=>{
 const input=await neckCase({});
 input.model=assemblyCamModel({size:[150,54,12],selectedId:'i1',sources:[{id:'s',name:'Pocket',model:input.model}],
  instances:[0,80].map((x,i)=>({id:'i'+(i+1),name:'A'+i,sourceId:'s',rotation:[0,0,0],position:[x,0,0]}))});
 input.p.assemblyIds=['i1'];
 const result=verify(input);
 assert.ok(result.paths.every(row=>row.every(([x])=>x<70)));
});

test('3+1 reopens the same neck after indexing to A90',async()=>{
 const {model,p}=await neckCase({});
 const source=rotateModel(model,[-90,0,0]),box=indexedDefaults(source);
 const geo=createIndexedGeometry(source,[0,0,0],box,rotateModel);
 const angle=90,pose=geo.pose(angle),parameters=geo.parameters({...p,rotaryAngle:angle});
 const result=calculateReference({model:pose.model,p:parameters});
 const entry={id:1,name:'Pocket',angle,result,parameters,toolNumber:1};
 const options={...box,sweepRadius:sweptRadius(box),postProcessor:'mach3'};
 const program=createRotaryProgram([entry],options,{createProgram,requiresToolChange,gcodeLines});
 const nc=[...program.lines()].join('\n');
 assert.match(nc,/G1 A90/);
 assert.equal(result.contours.coverage.remainingCells,0);
 assert.ok(result.contours.coverage.wallSegments>0);
 for(const z of result.contours.zs){
  const points=result.paths.filter(row=>row[0][2]===z).flat();
  assert.ok(points.some(([x,y])=>x<41&&y>=11.303&&y<11.4));
  assert.ok(points.some(([x,y])=>x>51&&y>=11.303&&y<11.4));
 }
});
