import assert from 'node:assert/strict';
import {generate,gcode,toWork,fromWork} from './dist/engine.js';
import {motionPlan} from './dist/simulation.js';
import {ncDuration,ncMotionRecords} from './nc-test-parser.mjs';

// A densely faceted cylindrical cap extruded along Y. Its source sections are
// piecewise lines, so tool contact can be solved independently in 1D without
// importing the planner's surface oracle, arc fitter, or cutter implementation.
const width=40,depth=12,count=128,ny=6,dx=width/count,z=x=>Math.sqrt(625-(x-20)**2)-25,triangles=[],edges=[];
for(let i=0;i<count;i++){
 const x=i*dx,xx=(i+1)*dx,m=(z(xx)-z(x))/dx;edges.push({lo:x,hi:xx,m,c:z(x)-m*x});
 for(let j=0;j<ny;j++){const y=j*depth/ny,yy=(j+1)*depth/ny,a=[x,y,z(x)],b=[xx,y,z(xx)],c=[xx,yy,z(xx)],d=[x,yy,z(x)];triangles.push([...a,...b,...c],[...a,...c,...d]);}
}
const model={size:[width,depth,10],triangles},slopeBound=Math.max(...edges.map(e=>Math.abs(e.m)));
const base={operation:'parallel',tool:'ball',diameter:4,flute:20,taperAngle:4.18,step:1.6,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,allowance:.2,marginX:0,marginY:0,top:1,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.06,originRef:'custom',originX:.123,originY:-.234,originZ:'custom',originZValue:.4567};
function independentTool(p){
 const r=p.diameter/2,angle=p.taperAngle*Math.PI/180,join=r*Math.cos(angle),joinZ=r-r*Math.sin(angle),radius=p.tool==='tapered-ball'?join+(p.flute-joinZ)*Math.tan(angle):r;
 const offset=d=>p.tool==='flat'?0:p.tool==='tapered-ball'&&d>join?joinZ+(d-join)/Math.tan(angle):r-Math.sqrt(Math.max(0,r*r-d*d));
 return {r,join,radius,offset};
}
function independentContact(x,p,tool){
 let best=-10;const begin=Math.max(0,Math.floor((x-tool.radius)/dx)),end=Math.min(count-1,Math.floor((x+tool.radius)/dx));
 for(let i=begin;i<=end;i++){
  const e=edges[i],lo=Math.max(e.lo,x-tool.radius),hi=Math.min(e.hi,x+tool.radius);if(lo>hi)continue;
  const candidates=[lo,hi];
  if(p.tool!=='flat'){
   const delta=tool.r*e.m/Math.sqrt(1+e.m*e.m),point=x+delta;
   if(point>=lo&&point<=hi&&(p.tool==='ball'||Math.abs(delta)<=tool.join))candidates.push(point);
   if(p.tool==='tapered-ball')for(const point of [x-tool.join,x+tool.join])if(point>=lo&&point<=hi)candidates.push(point);
  }
  for(const u of candidates)best=Math.max(best,e.m*u+e.c-tool.offset(Math.abs(u-x)));
 }
 return best;
}

// Read the emitted controller words directly. Circular interpolation is done
// independently here, including G18's ZX order, rather than from pathArcs.
function actualNcCuts(code){
 let current=[null,null,null],motion=null,feed=0,plane=17,incremental=null;const cuts=[];
 for(const raw of code.split('\n')){
  const words=[...raw.replace(/\([^)]*\)/g,'').matchAll(/([A-Z])(-?\d+(?:\.\d+)?)/g)],next=current.slice(),offsets=[0,0,0];let axes=false;
  for(const [,letter,text] of words){const value=+text;if(letter==='G'){if([0,1,2,3].includes(value))motion=value;else if([17,18,19].includes(value))plane=value;else if(value===91.1)incremental=true;else if(value===90.1)incremental=false;}else if(letter==='F')feed=value;else if('XYZ'.includes(letter)){next['XYZ'.indexOf(letter)]=value;axes=true;}else if('IJK'.includes(letter))offsets['IJK'.indexOf(letter)]=value;}
  if(!axes)continue;
  if(current.every(Number.isFinite)&&next.every(Number.isFinite)&&motion!==0){
   const segment={a:current.slice(),b:next.slice(),motion,feed,plane,length:Math.hypot(...next.map((n,i)=>n-current[i]))};
   if(motion===2||motion===3){
    assert.equal(incremental,true,'the public NC explicitly selects incremental IJK');
    const [u,v,w]=plane===18?[2,0,1]:plane===19?[1,2,0]:[0,1,2],center=offsets.map((n,i)=>n+current[i]),radius=Math.hypot(offsets[u],offsets[v]),theta=Math.atan2(current[v]-center[v],current[u]-center[u]),end=Math.atan2(next[v]-center[v],next[u]-center[u]),sign=motion===2?-1:1;let sweep=sign*(end-theta);while(sweep<=0)sweep+=Math.PI*2;
    assert.equal(current[w],next[w],'parallel fitting never introduces a helix');assert.ok(sweep<=Math.PI+1e-8);assert.ok(Math.abs(Math.hypot(next[u]-center[u],next[v]-center[v])-radius)<.000002);
    Object.assign(segment,{u,v,w,center,radius,theta,sign,sweep,length:radius*sweep});
   }
   if(segment.length>1e-9)cuts.push(segment);
  }
  current=next;
 }
 return cuts;
}

function audit(result,{selection=null}={}){
 const {p,origin}=result,tool=independentTool(p),code=gcode(result),cuts=actualNcCuts(code).filter(move=>move.feed===p.feed),plan=motionPlan(result),records=ncMotionRecords(code.split('\n'));
 assert.ok(Math.abs(ncDuration(code.split('\n'),toWork(plan.start,origin))-plan.duration)<1e-8);
 assert.equal(records.moves.length,plan.segments.length);
 for(let i=0;i<records.moves.length;i++){const endpoint=toWork(plan.segments[i].b,origin);assert.ok(Math.hypot(...endpoint.map((n,j)=>n-records.moves[i][j+1]))<1e-8);}
 let arcCount=0,minGap=Infinity,maxGap=-Infinity,samples=0,certifiedIntervals=0;
 for(const move of cuts){
  if(move.radius)arcCount++;
  // The section contact is Lipschitz with the maximum source slope. The tip
  // and contact gap therefore varies by at most (1+slopeBound)*arcLength.
  // Dense samples plus this bound cover every intervening point, not merely
  // the sampled tips. Source contact extrema above are solved analytically.
  const intervals=Math.max(1,Math.ceil(move.length/.002)),bound=(1+slopeBound)*move.length/intervals/2;let sampledMin=Infinity,sampledMax=-Infinity;
  for(let i=0;i<=intervals;i++){
   const t=i/intervals,work=move.a.map((n,k)=>n+t*(move.b[k]-n));
   if(move.radius&&i!==0&&i!==intervals){const angle=move.theta+move.sign*move.sweep*t;work[move.u]=move.center[move.u]+move.radius*Math.cos(angle);work[move.v]=move.center[move.v]+move.radius*Math.sin(angle);}
   const point=fromWork(work,origin),contact=independentContact(point[0],p,tool),gap=point[2]-contact-p.allowance;
   sampledMin=Math.min(sampledMin,gap);sampledMax=Math.max(sampledMax,gap);samples++;
   assert.ok(point[0]>=-1e-8&&point[0]<=width+1e-8&&point[1]>=-1e-8&&point[1]<=depth+1e-8,'raster projection remains on the part');
   if(result.limits.enabled)assert.ok(point[2]>=result.limits.bottom-1e-8&&point[2]<=result.limits.top+1e-8,'actual circular cut stays in the Z band');
   if(selection)assert.ok(selection.some(([lo,hi])=>point[0]-tool.radius>=lo-1e-8&&point[0]+tool.radius<=hi+1e-8),'the entire cutter stays within one selected strip');
  }
  assert.ok(sampledMin-bound>=-1e-7,'independent continuous surface bound found a gouge: '+JSON.stringify({sampledMin,bound,plane:move.plane,tool:p.tool}));
  assert.ok(sampledMax+bound<=p.meshTolerance+.006,'finishing error exceeds requested tolerance plus the documented axial/NC guard: '+JSON.stringify({sampledMax,bound,tool:p.tool}));
  minGap=Math.min(minGap,sampledMin-bound);maxGap=Math.max(maxGap,sampledMax+bound);certifiedIntervals+=intervals;
 }
 assert.ok(arcCount>0,'curved fixture must actually exercise G2/G3');
 return {arcCount,samples,certifiedIntervals,minGap,maxGap,lines:code.split('\n').length,points:result.paths.reduce((n,row)=>n+row.length,0)};
}

const summary=[];
for(const originAxis of ['x+','y+','x-','y-'])for(const tool of ['flat','ball','tapered-ball']){
 const direction=originAxis.startsWith('y')?'y':'x',p={...base,originAxis,direction,tool,diameter:tool==='tapered-ball'?1:4,step:tool==='tapered-ball'?.8:base.step},result=generate(model,p),metrics=audit(result);
 assert.equal(result.mesh.arcOptimization.linearTolerance,p.meshTolerance*.8);assert.ok(result.mesh.arcOptimization.replacedSegments>0);summary.push({originAxis,tool,...metrics});
}
const strips=[[5,15],[25,35]],areaFaces=[];
for(let i=0;i<count;i++)if(strips.some(([lo,hi])=>i*dx>=lo&&(i+1)*dx<=hi))for(let j=0;j<ny*2;j++)areaFaces.push(i*ny*2+j);
const selected=generate(model,{...base,tool:'flat',diameter:2,step:1,originAxis:'y-',direction:'y',areaMode:'faces',areaFaces,limitTopRef:'model-top',limitTopOffset:-.4,limitBottomRef:'model-top',limitBottomOffset:-7});
summary.push({selected:true,...audit(selected,{selection:strips})});
assert.ok(selected.paths.length>2);assert.ok(selected.pathArcs.flat().some(arc=>arc.plane==='G19'));
console.log('PASS: dense cylindrical STL finishing with flat/ball/taper cutters, four G54 orientations, independent analytic contact and continuous error bounds on actual G18/G19 NC, selected disjoint regions, Z bands and NC/simulation parity. '+JSON.stringify(summary));
