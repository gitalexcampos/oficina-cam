import assert from 'node:assert/strict';
import test from 'node:test';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {createFaceSideEntry} from '../../../src/cam/face-side-entry.js';
import {createAdaptiveGeometry} from '../../../src/cam/adaptive/adaptive-geometry.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

// A single planar annulus with shared edges, an actual descending outer
// wall, and a rectangular boss standing four millimetres above the floor.
function plate(walls=true){
 const triangles=[],areaFaces=[],quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const outer=[[0,0],[32,0],[32,26],[0,26]],inner=[[12,10],[20,10],[20,16],[12,16]];
 for(let i=0;i<4;i++){
  const j=(i+1)%4,a=outer[i],b=outer[j],c=inner[j],d=inner[i];
  areaFaces.push(triangles.length,triangles.length+1);
  quad([...a,-4],[...b,-4],[...c,-4],[...d,-4]);
  quad([...d,-4],[...c,-4],[...c,0],[...d,0]);
  if(walls)quad([...b,-4],[...a,-4],[...a,-7],[...b,-7]);
 }
 quad(...inner.map(a=>[...a,0]));quad(...outer.reverse().map(a=>[...a,-7]));
 return {model:{size:[32,26,7],triangles},areaFaces};
}
const params={tool:'flat',diameter:3,flute:8,reach:12,step:.75,resolution:.3,feed:800,plunge:150,rpm:12000,
 safe:8,depth:2,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'faces',meshMode:'adaptive',
 meshTolerance:.1,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.456,
 originAxis:'y-',limitTopRef:'stock-top',limitBottomRef:'model-bottom',limitBottomOffset:3};
const outside=([x,y])=>x<-1.5||x>33.5||y<-1.5||y>27.5;
for(const operation of ['adaptive3d','contours2d']){
 const {model,areaFaces}=plate();
 const p={...params,operation,areaFaces,...(operation==='adaptive3d'
  ?{adaptiveLoad:.75,adaptiveHelixDiameter:1.5,adaptiveRampAngle:3,adaptiveFineStep:0}
  :{contourMultiLayer:true})};
 test(operation+' opens the selected floor from air on each level, in simulation and G54',()=>{
  const r=generate(model,p),stock=createStock(r,{quality:'finish'});
  const levels=new Set();
  assert.ok(outside(r.paths[0][0]));
  for(const {a,b,kind} of motionPlan(r).segments){
   const before=stock.removed;removeSweep(stock,a,b,p);
   if(kind==='rapid')assert.ok(stock.removed-before<1e-7,'rapid removes material');
   if(b[2]<a[2]&&b[2]<0&&outside(b))levels.add(b[2]);
  }
  assert.equal(levels.size,2);
  const {start,moves}=ncMotionRecords(gcode(r).split(/\r?\n/));
  let a=fromWork(start,r.origin),firstCut=false;
  for(const [mode,x,y,z] of moves){
   const b=fromWork([x,y,z],r.origin);
   if(b[2]<0&&!firstCut){assert.ok(outside(b));firstCut=true;}
   assert.ok(b[2]>=-3.8-1e-8);
   if(a[2]<0&&b[2]<0&&mode!=='G0'){
    for(let i=0;i<=10;i++){
     const u=a[0]+(b[0]-a[0])*i/10,v=a[1]+(b[1]-a[1])*i/10;
     assert.ok(Math.hypot(Math.max(12-u,0,u-20),Math.max(10-v,0,v-16))>=1.7-1e-8);
    }
   }
   a=b;
  }
  assert.ok(firstCut);
 });
 test(operation+' keeps the existing entry with margins or unpaired edges',()=>{
  const naked=plate(false);
  for(const r of [generate(model,{...p,marginX:.01,marginY:.01}),generate(naked.model,{...p,areaFaces:naked.areaFaces})]){
   assert.ok(!outside(r.paths[0][0]));
   if(operation==='adaptive3d')assert.ok(r.pathRampEnds[0]>0);
  }
 });
 test(operation+' refuses exterior approaches through clamps',()=>{
  const fixtures=[[-2,13,2,30],[34,13,2,30],[16,-2,36,2],[16,28,36,2]].map(([x,y,width,depth],i)=>
   ({id:'clamp-'+i,name:'Clamp',type:'box',x,y,width,depth,z:-5,height:6,clearance:.1}));
  const r=generate(model,p,undefined,{fixtures});
  assert.ok(r.paths.every(row=>row.every(q=>!outside(q))));
 });
 if(operation==='adaptive3d')test('CAD floor uses the selected triangle ranges and keeps the raised island',()=>{
  const triangles=areaFaces.map(i=>model.triangles[i]).concat(model.triangles.filter((_,i)=>!areaFaces.includes(i)));
  const cad={...model,triangles,cadFaceRanges:[{id:'floor',first:0,last:areaFaces.length-1}],cadTessellationToleranceMM:.02};
  const r=generate(cad,{...p,areaFaces:[],cadFaces:['floor']});
  assert.ok(outside(r.paths[0][0]));
  assert.deepEqual(r.p.cadFaces,['floor']);
  assert.ok(r.paths.every(row=>row.every(([x,y])=>Math.hypot(Math.max(12-x,0,x-20),Math.max(10-y,0,y-16))>=1.7)));
 });
}

test('optional side passes respect the NC stepover, previous level, projection and work budget',()=>{
 const {model,areaFaces}=plate(),p={...params,operation:'contours2d',areaFaces,contourMultiLayer:true};
 const round=q=>q.map(v=>+v.toFixed(3)),plan=changes=>createFaceSideEntry(model,{...p,...changes},{},round);
 const geometry=createAdaptiveGeometry(model,p),level=geometry.level(-2);
 assert.equal(plan({step:.00099}),null);
 assert.equal(plan({operation:'adaptive3d',adaptiveLoad:.00099}),null);
 assert.equal(plan({adaptiveEngagement:true}),null);
 assert.equal(plan({leads:{enabled:true}}),null);
 assert.equal(plan({flute:1.9})([6,6,-2],level),null);
 const side=plan({step:.7009}),first=side([6,6,-2],level);
 assert.ok(outside(first[0]));
 for(let i=1;i<first.length;i++)assert.ok(Math.abs(first[i][0]-first[i-1][0])<=.70000001);
 const deeper=geometry.level(-3.8+.002);
 assert.equal(side([6,7,-3.8],deeper),null);
 assert.ok(side([6,6,-3.8],deeper));
 assert.equal(plan({})([14,12,-2],level),null);
 // This operation would require more than the entire optional entry
 // budget for any one approach, so the original planner keeps its entry.
 assert.equal(plan({step:.001,marginY:1})([16,5,-2],level),null);
});
