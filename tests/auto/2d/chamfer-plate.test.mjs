import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import test from 'node:test';
import {fromWork,gcode,generate,parseSTL} from '../../../src/cam/engine.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {defaultVBits} from '../../../src/tools/tool-library.js';
import {profileLineSources} from '../../../src/ui/profile-line-ui.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const width=131,height=60,depth=30,facets=96;
const holes=[{x:width/4,r:10},{x:3*width/4,r:12}];

// Two rectangular cells share a seam, with no internal wall. Fan each
// quarter of a bore to the corresponding corners of the cell's top and base.
function plateSTL(){
 const triangles=[];
 function caps(a,b,c){
  triangles.push([...a,0,...b,0,...c,0],[...c,-depth,...b,-depth,...a,-depth]);
 }
 function wall(a,b){
  triangles.push([...a,-depth,...b,-depth,...b,0],[...a,-depth,...b,0,...a,0]);
 }
 for(const [index,{x,r}] of holes.entries()){
  const lo=index*width/2,hi=lo+width/2;
  const corners=[[hi,height],[lo,height],[lo,0],[hi,0]];
  const ring=Array.from({length:facets},(_,i)=>{
   const angle=Math.PI/4+i*2*Math.PI/facets;
   return [x+r*Math.cos(angle),height/2+r*Math.sin(angle)];
  });
  for(let side=0;side<4;side++){
   const a=corners[side],b=corners[(side+1)%4],start=side*facets/4,mid=start+facets/8;
   if(side!==(index===0?3:1))wall(a,b);
   caps(a,b,ring[mid]);
   for(let i=start;i<start+facets/4;i++){
    const u=ring[i],v=ring[(i+1)%facets];
    caps(i<mid?a:b,v,u);wall(v,u);
   }
  }
 }
 return parseSTL(exportBinarySTL({triangles}));
}

function plateProject(){
 const originalModel=plateSTL(),tool=defaultVBits().find(t=>t.vAngle===90);
 const {name,id,notes,toolNumber,...shape}=tool;
 const setup={top:0,bottomMargin:0,marginX:0,marginY:0,originRef:'stock',originZ:'model-top',originPoint:0,originAxis:'x+'};
 // Interleave picks from different sides of each bore, just as an unordered
 // mesh selection can. The six outside edges include two coplanar splits.
 const profileLines=modelContourLines(originalModel).filter(line=>line.a[2]===0).sort((a,b)=>a.a[0]-b.a[0]);
 const parameters={...shape,...setup,operation:'chamfer',areaMode:'model-lines',profileLines,
  chamferAutoChain:true,chamferAutoSide:true,profileLineSide:'left',silhouetteSide:'outside',
  libraryToolId:id,chamferMode:'sharp',chamferWidth:.5,chamferDepth:.5,chamferDimension:'width',
  chamferPasses:1,millDirection:'climb',chamferTipOffset:.2,blankConfirmed:true,meshTolerance:.01,
  allowance:0,resolution:.5,depth:1,step:1,direction:'x',safe:6,limitTopRef:'model-top',limitBottomRef:'model-bottom',
  limitTopOffset:0,limitBottomOffset:0,meshMode:'adaptive',pathControl:'continuous'};
 return {name:'Chanfro 2D · Placa 131 × 60 × 30 mm',originalModel,modelName:'Placa-131x60.stl',
  machine:defaultMachineProfile(),rotation:[0,0,0],setup,tools:[tool],draft:{parameters,toolNumber},
  operations:[{id:1,name:'Chanfro de 0,5 mm · contorno e dois furos',parameters,toolNumber}]};
}

function calculate({originalModel:model,operations,machine}){
 const p=operations[0].parameters;
 return generate(model,p,undefined,{machine,profileLineSources:profileLineSources(model,{},p.profileLines)});
}

test('one STL chamfer chains the outside and two bores, with independent sides and safe Mach3 transfers',()=>{
 const project=plateProject(),result=calculate(project);
 assert.deepEqual(project.originalModel.size,[131,60,30]);
 const {edges,levels,offset}=result.chamfer;
 assert.deepEqual(edges.map(e=>e.side),['outside','inside','inside']);
 assert.deepEqual(edges.map(e=>e.members.length),[6,facets,facets]);
 assert.ok(edges.every(e=>e.closed&&!e.circle));
 assert.deepEqual(levels,[-.7]);
 assert.deepEqual(result.pathContinuations,[false,true,false,true,false,true]);
 for(const [i,edge] of edges.entries()){
  const ramp=result.paths[2*i],cut=result.paths[2*i+1];
  assert.deepEqual(ramp.at(-1),cut[0]);
  assert.deepEqual(cut[0],cut.at(-1));
  const winding=cut.slice(1).reduce((sum,[x,y],j)=>sum+cut[j][0]*y-cut[j][1]*x,0);
  assert.equal(Math.sign(winding),edge.side==='outside'?-1:1);
  for(const [x,y,z] of cut){
   assert.equal(z,-.7);
   if(i===0){
    const outside=Math.hypot(Math.max(-x,0,x-width),Math.max(-y,0,y-height));
    assert.ok(Math.abs(outside-offset)<.001);
   }else{
    // The STL stays polygonal: compensate each flat, including its miter.
    const hole=holes[i-1],radius=hole.r-offset/Math.cos(Math.PI/facets);
    assert.ok(Math.abs(Math.hypot(x-hole.x,y-height/2)-radius)<.001);
   }
  }
 }
 const nc=gcode(result,{postProcessor:'mach3'}),{moves}=ncMotionRecords(nc.split('\n'));
 const {segments}=motionPlan(result);
 assert.equal(segments.length,moves.length);
 let transfers=0;
 for(const [i,{a,b,kind,feed}] of segments.entries()){
  const [mode,x,y,z,f]=moves[i];
  assert.equal(mode,kind==='rapid'?'G0':'G1');
  fromWork([x,y,z],result.origin).forEach((v,k)=>assert.ok(Math.abs(v-b[k])<1e-8));
  if(mode==='G1')assert.equal(f,feed);
  else if(a[0]!==b[0]||a[1]!==b[1]){
   transfers++;
   assert.equal(Math.min(a[2],b[2]),result.p.safe);
  }
 }
 assert.equal(transfers,2);
 const saved=serializeProject(project),reopened=parseProject(saved);
 const again=calculate(reopened);
 assert.deepEqual(again.chamfer.edges,edges);
 assert.deepEqual(again.paths,result.paths);
 assert.equal(gcode(again,{postProcessor:'mach3'}),nc);
 if(process.env.CHAMFER_PLATE_DEMO)writeFileSync(process.env.CHAMFER_PLATE_DEMO,saved);
});
