import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {componentGeometry,componentRadiusBetween,prepareFixtureQuery,simulationFixtureProbe,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {createFixtureObstacles} from '../../../src/safety/fixture-obstacles.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {removeSweep,sweptTaperHeight} from '../../../src/simulation/simulation.js';
import {drawSimulationTool,simulationToolBounds} from '../../../src/simulation/simulation-tool-view.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';

const tool={tool:'barrel',diameter:10,cornerRadius:2,tipDiameter:4,barrelRadius:50,flute:21,reach:34,
 shankDiameter:10,holderDiameter:30,holderLength:20,safe:6,top:0,marginX:0,marginY:0,
 operation:'parallel',direction:'x',feed:600,plunge:120,step:.4,resolution:.2,rpm:9000};
const peak=2+Math.sqrt(95);
const profile=cutterProfile(tool);
const {components}=componentGeometry(tool);
const close=(a,b,epsilon=1e-7)=>assert.ok(Math.abs(a-b)<epsilon,a+' != '+b);
function surface(d){
 if(d>5)return Infinity;
 if(d<=2)return 0;
 if(d<=2+2*47/48)return 2-Math.sqrt(4-(d-2)**2);
 return peak-Math.sqrt(2500-(45+d)**2);
}
function cell(x,y,top){
 return {x0:x-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[top],top:0,maxInitialHeight:0,bottom:-24,removed:0};
}
test('Barrel · horizontal sweep distinguishes tip flat, corner and flank, preserving intact lips',()=>{
 for(const d of [0,2,2.8,3.957,4.05,4.63,4.9,5,5.01]){
  for(const [level,stockZ] of [[-6,0],[-18,0],[-18,-7],[-18,-5]]){
   const stock=cell(0,d,stockZ);
   removeSweep(stock,[-8,0,level],[8,0,level],tool);
   const depth=stockZ-level;
   const exposed=depth<=peak||d<=Math.sqrt(2500-(depth-peak)**2)-45;
   const expected=exposed?Math.min(stockZ,level+surface(d)):stockZ;
   close(stock.heights[0],expected);
   close(stock.removed,stockZ-expected);
  }
 }
});
test('Barrel · XYZ sweep agrees with an independent dense replay and can open a roof mid-ramp',()=>{
 const a=[0,0,-5],b=[5,0,-19];
 for(const [x,y] of [[1,0],[2,3.25],[1.75,4.8],[2.4,4.98],[4.4,4.9]]){
  let lowest=Infinity,opens=false;
  for(let i=0;i<=60000;i++){
   const t=i/60000,d=Math.hypot(x-5*t,y),z=-5-14*t;
   lowest=Math.min(lowest,z+surface(d));
   if(d<=Math.sqrt(2500-(-z-peak)**2)-45)opens=true;
  }
  for(const [u,v] of [[a,b],[b,a]]){
   close(sweptTaperHeight(x,y,u,v,profile),lowest,.0001);
   const stock=cell(x,y,0);
   removeSweep(stock,u,v,tool);
   close(stock.heights[0],opens?Math.min(0,lowest):0,.0001);
  }
 }
});
test('Barrel · rest machining never certifies removal below a surviving top',()=>{
 const model={size:[30,12,24],triangles:[]};
 const result={p:tool,modelSize:model.size,origin:resolveOrigin(model.size,tool),paths:[[[1,6,-18],[29,6,-18]]]};
 const grid={x0:0,y0:0,h:.1,nx:300,ny:120};
 const {heights}=createRestStock(model,tool,[{result}],grid);
 for(let j=60;j<120;j++){
  const d=(j+.5)*.1-6+.1*Math.SQRT2/2+.004;
  const exposed=d<=Math.sqrt(2500-(18+.004-peak)**2)-45;
  close(heights[j*300+150],exposed?-18+surface(d):0);
 }
});

const fixture=(y,z,height=.02)=>({id:'clip',name:'clip',type:'cylinder',diameter:.2,height,x:0,y,z,clearance:0});
test('Barrel · fixture height tests the widest section in range and mounting components',()=>{
 close(componentRadiusBetween(components[0],8,19),5);
 close(componentRadiusBetween(components[0],15,18),Math.sqrt(2500-(15-peak)**2)-45);
 const a=[-12,0,0],b=[12,0,0];
 for(const [f,expected] of [[fixture(5.09,7,13),'cutter'],[fixture(5.11,7,13),null],[fixture(5.05,18),null],
  [fixture(5.05,22),'shank'],[fixture(14.98,36),'holder'],[fixture(15.12,36),null]]){
  const {kernel,query}=prepareFixtureQuery(tool,[f]);
  assert.equal(kernel,null);
  assert.equal(query.segmentClear(a,b),!expected);
  assert.equal(simulationFixtureProbe([f],0)(components,a,b)?.component??null,expected);
  const report=analyzeFixtureCollisions({p:tool},[f],{segments:[{a,b,kind:'cut'}]});
  assert.equal(report.collisions[0]?.component??null,expected);
 }
 const highClamp=[fixture(5.08,18)];
 const obstacles=createFixtureObstacles(highClamp,tool);
 assert.ok(!obstacles.segmentClear(a,b),'the widest ring crosses the clamp during retraction');
 assert.ok(obstacles.segmentClear(a,b,0,{vertical:false}));
});
test('Barrel · interior maximum on a vertical move, diagonal rapid and short wall contact',()=>{
 const a=[0,0,-6],b=[0,0,-18];
 const {query}=prepareFixtureQuery(tool,[fixture(5.08,0)]);
 assert.ok(query.segmentClear(a,a)&&query.segmentClear(b,b));
 assert.equal(query.segmentClear(a,b),false);
 assert.equal(query.segmentClear([-1,0,-6],[1,0,-18],0,'rapid'),false);
 for(const [u,v] of [[a,b],[b,a]]){
  const hit=simulationStockClearance(cell(0,4.97,0),components,u,v,0,{rapid:true});
  assert.equal(hit?.component,'cutter');
  assert.ok(hit.collision);
 }
 assert.equal(simulationStockClearance(cell(0,5.01,0),components,a,b,0,{rapid:true}),null);
});
test('Barrel · side view follows both arcs, reloading when only the flank radius changes',()=>{
 function render(p){
  const paths=[];let row;
  const ctx={save(){},restore(){},translate(){},rotate(){},closePath(){},stroke(){},
   beginPath(){row=[];},lineTo(x,y){row.push([x,-y]);},fill(){paths.push(row);},
   createLinearGradient(){return {addColorStop(){}};}};
  drawSimulationTool(ctx,([x,y,z])=>[x,-z,y],[0,0,0],p);
  return paths[0];
 }
 const points=render(tool);
 assert.deepEqual(simulationToolBounds(tool),{height:54,radius:15});
 assert.ok(points.some(([r,z])=>r===5&&Math.abs(z-peak)<1e-7));
 for(const [x,z] of points)close(Math.abs(x),z<=2*(1-Math.sqrt(95)/48)?2+Math.sqrt(z*(4-z)):Math.sqrt(2500-(z-peak)**2)-45);
 assert.notDeepEqual(points,render({...tool,barrelRadius:60}));
});
