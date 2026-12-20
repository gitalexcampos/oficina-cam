import assert from 'node:assert/strict';
import {test} from 'node:test';
import {componentGeometry,prepareFixtureQuery,analyzeFixtureCollisions,simulationFixtureProbe} from '../../../src/safety/fixtures.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {drawSimulationTool,simulationToolBounds} from '../../../src/simulation/simulation-tool-view.js';
import {removeSweep,sweptTaperHeight} from '../../../src/simulation/simulation.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {resolveOrigin} from '../../../src/cam/engine.js';

const tip={tool:'roundover',diameter:6,cornerRadius:3,flute:6,reach:20,shankDiameter:8,holderDiameter:30,holderLength:24,safe:5};
const flat={...tip,diameter:8};
const cell=(x,y,top)=>({x0:x-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[top],top,bottom:-10,removed:0});
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
function edge(p,d){
 const x=p.diameter/2-d;
 return x<0?Infinity:x>=3?0:Math.sqrt(9-x*x);
}
for(const p of [tip,flat]){
 test('roundover D'+p.diameter+' R3 follows the concave profile through the entire swept cut',()=>{
  for(const y of [0,.1,.5,.99,1,1.2,1.5,2.7,3,3.1,3.9,4,4.1]){
   for(const [a,b] of [[[-5,0,-3],[5,0,-3]],[[0,0,2],[0,0,-3]]]){
    const stock=cell(0,y,2);
    removeSweep(stock,a,b,p);
    close(stock.heights[0],Math.min(2,-3+edge(p,y)));
    close(stock.removed,2-stock.heights[0]);
   }
  }
  // The first ramp passes extremely close to the cusp, with a second
  // local minimum at the trailing edge. A unimodal search misses the cut.
  for(const [x,y,end] of [[.25,.001,-3],[.3,.85,-2],[1.5,1.002,-1.5],[.9,1.5,-4],[1,2.76,-1],[.55,0,-1]]){
   const a=[0,0,0],b=[3,0,end],profile=cutterProfile(p);
   let best=Infinity;
   for(let i=0;i<=60000;i++){
    const t=i/60000;
    best=Math.min(best,t*end+edge(p,Math.hypot(3*t-x,y)));
   }
   for(const [u,v] of [[a,b],[b,a]])close(sweptTaperHeight(x,y,u,v,profile),best,.0001);
  }
 });
 test('roundover D'+p.diameter+' R3 stock replay never clears a whole square on a center sample',()=>{
  const model={size:[20,8,10],triangles:[]},grid={x0:0,y0:0,h:.1,nx:200,ny:80};
  const tool={...p,operation:'trace',direction:'x',marginX:0,marginY:0,top:0,feed:900,plunge:180,depth:3,step:.8,resolution:.5,rpm:12000};
  const result={p:tool,modelSize:model.size,origin:resolveOrigin(model.size,tool),paths:[[[1,4,-3],[19,4,-3]]]};
  const stock=createRestStock(model,tool,[{result}],grid);
  for(let j=40;j<80;j++){
   const d=(j+.5)*.1-4+.1*Math.SQRT2/2+.004,actual=stock.heights[j*200+100];
   close(actual,Math.min(0,-3+edge(p,d)+1e-9));
   assert.ok(actual>=Math.min(0,-3+edge(p,(j+1)*.1-4)));
  }
 });
 test('roundover D'+p.diameter+' R3 side view includes tip, shoulder, shank and holder',()=>{
  let outline;
  const paths=[],ctx={save(){},restore(){},translate(){},rotate(){},closePath(){},stroke(){},
   beginPath(){outline=[];},lineTo(x,y){outline.push([x,-y]);},fill(){paths.push(outline);},
   createLinearGradient(){return {addColorStop(){}};}};
  drawSimulationTool(ctx,([x,y,z])=>[x,-z,y],[0,0,0],p);
  assert.equal(paths.length,3);
  assert.ok(paths[0].length>30);
  for(const [x,z] of paths[0])close(Math.abs(x),p.diameter/2-Math.sqrt(Math.max(0,9-z*z)));
  close(paths[0][0][0],p.diameter/2-3);
  assert.deepEqual(simulationToolBounds(p),{height:44,radius:15});
 });
}

test('oblique and top views show only the visible edge of the concave head',()=>{
 for(const p of [tip,flat])for(const angle of [.3,1,Math.PI/2]){
  const up=Math.cos(angle),tilt=Math.sin(angle),outer=p.diameter/2;
  let path;
  const paths=[],ctx={save(){},restore(){},translate(){},rotate(){},closePath(){},stroke(){},ellipse(){},
   beginPath(){path=[];},lineTo(x,y){path.push([x,y]);},fill(){paths.push(path);},
   createLinearGradient(){return {addColorStop(){}};}};
  drawSimulationTool(ctx,([x,y,z])=>[x,y*tilt-z*up,y*up+z*tilt],[0,0,0],p);
  assert.ok(paths[0].length>40);
  for(const [px,py] of paths[0]){
   const x=Math.min(outer,Math.abs(px)),limit=Math.sqrt(outer*outer-x*x);
   let max=-Infinity;
   for(let i=0;i<=4000;i++){
    const y=limit*i/4000;
    max=Math.max(max,tilt*y-up*edge(p,Math.min(outer,Math.hypot(x,y))));
   }
   close(py,max,.0015);
  }
 }
});

const {components,missing}=componentGeometry(tip);
function checkCollision(a,b,x,y,z,expected){
 const fixtures=[{id:'clamp',name:'Clamp',type:'cylinder',diameter:.2,height:.01,x,y,z,clearance:0}];
 const {query,kernel}=prepareFixtureQuery(tip,fixtures);
 assert.equal(kernel,null);
 assert.equal(query.segmentClear(a,b),!expected);
 assert.equal(simulationFixtureProbe(fixtures,0)(components,a,b)?.component??null,expected);
 const report=analyzeFixtureCollisions({p:tip},fixtures,{segments:[{a,b,kind:'cut'}]});
 assert.equal(report.collisions[0]?.component??null,expected);
}
test('roundover fixtures use the actual cutting radius, shank and holder at each height',()=>{
 assert.deepEqual(missing,[]);
 for(const [y,z,expected] of [[.8,2,'cutter'],[.95,2,null],[3.05,3,'cutter'],[3.12,3,null],[3.9,8,'shank'],[14,25,'holder'],[15.2,25,null]]){
  checkCollision([-20,0,0],[20,0,0],0,y,z,expected);
 }
});

test('roundover checks for a short shoulder collision inside an XYZ ramp',()=>{
 const lo=[0,0,0],hi=[6,0,-3.15];
 for(const [a,b] of [[lo,hi],[hi,lo]]){
  for(const [y,expected] of [[1,'cutter'],[1.8,null]]){
   checkCollision(a,b,2.91,y,-.01,expected);
   const hit=simulationStockClearance(cell(2.91,y,0),components,a,b,0,{rapid:true});
   assert.equal(hit?.component??null,expected);
  }
 }
});
