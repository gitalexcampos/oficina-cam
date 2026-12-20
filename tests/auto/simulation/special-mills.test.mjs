import assert from 'node:assert/strict';
import {test} from 'node:test';
import {componentGeometry,prepareFixtureQuery,analyzeFixtureCollisions,simulationFixtureProbe} from '../../../src/safety/fixtures.js';
import {analyzeToolReach} from '../../../src/safety/tool-reach-analysis.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {drawSimulationTool,simulationToolBounds} from '../../../src/simulation/simulation-tool-view.js';
import {removeSweep} from '../../../src/simulation/simulation.js';

const mounted={flute:8,shankDiameter:8,reach:28,holderDiameter:32,holderLength:25,safe:5};
const bull={...mounted,tool:'bull',diameter:10,cornerRadius:2};
const taper={...mounted,tool:'tapered-flat',diameter:4,taperAngle:20};
const face={...mounted,tool:'face-mill',diameter:20,leadAngle:45,flute:2,bodyDiameter:22,bodyLength:8,shankDiameter:12};
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
const cell=(x,y,top)=>({x0:x-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[top],top,bottom:-10,removed:0});
const slope=Math.tan(Math.PI/9);
for(const [tool,height] of [
 [bull,r=>r<=3?0:r<=5?2-Math.sqrt(4-(r-3)**2):Infinity],
 [taper,r=>r<=2?0:r<=2+8*slope?(r-2)/slope:Infinity],
 [face,r=>r<=10?0:r<=12?r-10:Infinity],
 [{...face,leadAngle:90},r=>r<=10?0:Infinity]
]){
 test(tool.tool+(tool.leadAngle?' '+tool.leadAngle:'')+' removes the flat bottom and curved/inclined rim only',()=>{
  for(const y of [0,2,2.25,3,3.75,4.5,5,5.1,10,10.5,11.5,12.1]){
   const stock=cell(0,y,6);
   removeSweep(stock,[-1,0,0],[1,0,0],tool);
   close(stock.heights[0],Math.min(6,height(y)));
   close(stock.removed,6-stock.heights[0]);
  }
  // Check a ramp against an independent dense 1-D sweep of the physical profile.
  const y=tool.diameter/2-(tool.tool==='bull'?.5:.2),stock=cell(0,y,2);
  removeSweep(stock,[-3,0,1],[3,0,-2],tool);
  let best=Infinity;
  for(let i=0;i<=20000;i++){
   const t=i/20000;
   best=Math.min(best,1-3*t+height(Math.hypot(6*t-3,y)));
  }
  close(stock.heights[0],best,.0002);
 });
}
const cut={a:[-20,0,0],b:[20,0,0],kind:'cut'};
for(const [tool,cases] of [
 [bull,[[3.7,0,null],[3.7,.3,'cutter'],[5.09,2,'cutter'],[5.11,2,null]]],
 [taper,[[3.2,1,null],[3.2,4,'cutter'],[5,7.9,null]]],
 [face,[[11,.1,null],[11,1,'cutter'],[11.2,3,null],[10.9,3,'body'],[10,11,null],[5.9,11,'shank']]]
]){
 test(tool.tool+' fixture checks and stock clearance use the actual head and mounting',()=>{
  const {components,missing}=componentGeometry(tool);
  assert.deepEqual(missing,[]);
  for(const [y,z,expected] of [...cases,[3.9,15,'shank'],[15.9,30,'holder'],[16.2,30,null]]){
   const fixtures=[{id:'clamp',name:'Clamp',type:'cylinder',diameter:.2,height:.01,x:0,y,z,clearance:0}];
   const {query,kernel}=prepareFixtureQuery(tool,fixtures);
   assert.equal(kernel,null);
   assert.equal(query.segmentClear(cut.a,cut.b),!expected);
   assert.equal(simulationFixtureProbe(fixtures,0)(components,cut.a,cut.b)?.component??null,expected);
   const report=analyzeFixtureCollisions({p:tool},fixtures,{segments:[cut]});
   assert.equal(report.collisions[0]?.component??null,expected);
  }
  const rim=tool.diameter/2+(tool===bull?-.25:.5);
  const probe=depth=>simulationStockClearance(cell(0,rim,depth),components,cut.a,cut.b,0,{rapid:true});
  assert.equal(probe(.1),null);
  assert.equal(probe(1.8)?.component,'cutter');
 });
}
test('insert body has its own envelope, cannot cut and cannot be confused with the shank',()=>{
 const {components}=componentGeometry(face);
 assert.deepEqual(components.map(c=>[c.low,c.high,c.radius]),[[0,2,12],[2,10,11],[10,28,6],[28,53,16]]);
 const check=(y,z)=>simulationStockClearance(cell(0,y,z),components,cut.a,cut.b,0);
 assert.equal(check(10.8,1.8),null);
 assert.equal(check(10.8,2.1)?.component,'body');
 assert.equal(check(11.2,3),null);
 assert.equal(simulationToolBounds(face).radius,16);
 assert.equal(simulationToolBounds({...face,bodyDiameter:38}).radius,19);
 assert.throws(()=>componentGeometry({...face,reach:9}),/corpo/);
});

test('side view uses the same analytical radii and responds to changes of corner and insert angle',()=>{
 function draw(p){
  let outline;
  const paths=[];
  const ctx={save(){},restore(){},translate(){},rotate(){},closePath(){},stroke(){},
   beginPath(){outline=[];},lineTo(x,y){outline.push([x,-y]);},fill(){paths.push(outline);},
   createLinearGradient(){return {addColorStop(){}};}};
  drawSimulationTool(ctx,([x,y,z])=>[x,-z,y],[0,0,0],p);
  const parts=componentGeometry(p).components;
  assert.equal(paths.length,parts.length);
  paths.forEach((path,i)=>path.forEach(([x,z])=>close(Math.abs(x),parts[i].radiusAt(z))));
  return paths;
 }
 const corner=draw(bull)[0];
 assert.ok(corner.length>15);
 close(corner[0][0],3);
 close(draw({...bull,cornerRadius:1})[0][0][0],4);
 close(draw(taper)[0][1][0],2+8*slope);
 close(draw(face)[0][1][0],12);
 close(draw({...face,leadAngle:90})[0][1][0],10);
});

test('reach distinguishes flat-tip contact from collision higher up in a 3 mm slot',()=>{
 const floor=(x,z)=>[[x,0,z,x+3,0,z,x+3,4,z],[x,0,z,x+3,4,z,x,4,z]];
 const wall=x=>[[x,0,-4,x,4,-4,x,4,0],[x,0,-4,x,4,0,x,0,0]];
 const model={size:[9,4,4],triangles:[...floor(3,-4),...floor(0,0),...floor(6,0),...wall(3),...wall(6)]};
 for(const [tool,expected] of [
  [{...bull,diameter:2,cornerRadius:.3},'reachable'],[{...bull,diameter:6},'unreachable'],
  [{...taper,diameter:2,taperAngle:1},'reachable'],[{...taper,diameter:2},'unreachable']
 ]){
  const res=analyzeToolReach(model,tool,{resolution:.5,maxSamples:10000});
  const interior=res.statuses.filter((_,i)=>{
   const t=res.triangles[i],x=(t[0]+t[3]+t[6])/3,y=(t[1]+t[4]+t[7])/3;
   return res.sourceTriangleIndices[i]<2&&Math.abs(x-4.5)<.25&&Math.abs(y-2)<1;
  });
  assert.ok(interior.length>0&&interior.every(status=>status===expected));
 }
});

test('reach analysis uses the fillet or flat rim against an inclined face',()=>{
 const model={size:[4,4,6],triangles:[[0,0,-6,4,0,-2,4,4,-2],[0,0,-6,4,4,-2,0,4,-6]]};
 for(const [tool,dx,dz] of [[bull,3+Math.SQRT2,2-Math.SQRT2],[taper,2,0]]){
  const result=analyzeToolReach(model,tool,{resolution:.5});
  assert.ok(result.stats.reachable>0);
  assert.ok(result.statuses.every(s=>s==='reachable'));
  result.poses.forEach((pose,i)=>{
   const t=result.triangles[i];
   close(pose[0],(t[0]+t[3]+t[6])/3-dx);
   close(pose[2],(t[2]+t[5]+t[8])/3-dz);
  });
 }
});
