import assert from 'node:assert/strict';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';

const tool={tool:'tapered-ball',diameter:1,flute:20,reach:40,taperAngle:4.18,allowance:0,operation:'parallel'};
const angle=4.18*Math.PI/180,tipRadius=.5,joinRadius=tipRadius*Math.cos(angle),joinZ=tipRadius*(1-Math.sin(angle)),coneSlope=Math.tan(angle),radius=joinRadius+(20-joinZ)*coneSlope;
const independentOffset=d=>d<=joinRadius?tipRadius-Math.sqrt(Math.max(0,tipRadius*tipRadius-d*d)):joinZ+(d-joinRadius)/coneSlope;

// A near-vertical STL triangle used to cancel large plane/support terms and
// report a contact below the top edge. It also incorrectly pruned that same
// edge from the continuous collision certificate. The value below comes from
// an explicit source edge and the physical cone rim, not the CAM oracle.
for(const winding of [false,true])for(const shift of [0,900]){
 const x0=10+shift,x1=x0+1e-12,triangle=[x0,0,-10,x1,0,0,x1,10,0],t=winding?[...triangle.slice(6),...triangle.slice(3,6),...triangle.slice(0,3)]:triangle;
 const oracle=createSurfaceOracle({size:[1000,10,40],triangles:[t]},tool),x=x1-radius,expected=-20+.004;
 assert.ok(oracle.height(x,1)>=expected-1e-8,'a near-vertical top edge cannot be lost through cancellation');
 const a=[x,1,-20.011],b=[x,9,-20.011];
 assert.ok(oracle.violation(a,b,true)>=.015-1e-8,'continuous certificate must reject a cone that intersects the top edge');
 assert.ok(oracle.violation(b,a,true)>=.015-1e-8,'reverse sweep retains the complete wall protection');
}

// An interior rim candidate is still required: the highest vertex lies beyond
// the footprint. Checking only triangle edges is not a replacement for the
// plane's interior support. The 1e-6 projection width forces the guarded plane
// path, while leaving the remote high edge outside the footprint epsilon.
{
 const x0=1000,x1=x0+1e-6,target=x0+(x1-x0)*.5,triangle=[x0,0,-10,x1,0,0,x1,10,0],x=target-radius;
 const oracle=createSurfaceOracle({size:[1100,10,40],triangles:[triangle]},tool);
 const actualSupportX=x+radius,sourceZ=-10+10*(actualSupportX-x0)/(x1-x0),expected=sourceZ-20+.004;
 assert.ok(oracle.height(x,1)>=expected-1e-7,'interior cone-rim contact survives the ill-conditioned-plane fallback');
 assert.ok(oracle.violation([x,1,expected-.02],[x,2,expected-.02],true)>=.01999,'continuous interior contact cannot be replaced by edge-only checks');
}

// Closed rectangular pocket: narrow enough for the spherical tip to enter but
// not for the cone to reach the floor. The walls remain full height even when
// the machining top is below them. Its exact contact is determined by the
// nearest wall and the independent tool formula above.
const triangles=[],rect=(x0,y0,x1,y1,z)=>triangles.push([x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]),wall=(a,b)=>triangles.push([...a,-16,...b,-16,...b,0],[...a,-16,...b,0,...a,0]);
rect(0,0,12,2,0);rect(0,10,12,12,0);rect(0,2,5,10,0);rect(7,2,12,10,0);rect(5,2,7,10,-16);rect(0,0,12,12,-16);
const corners=[[5,2],[7,2],[7,10],[5,10]];for(let i=0;i<4;i++)wall(corners[i],corners[(i+1)%4]);
const model={size:[12,12,16],triangles};
const contact=(x,y)=>{if(x<5||x>7||y<2||y>10)return 0;const d=Math.min(x-5,7-x,y-2,10-y);return Math.max(-16,d>radius?-Infinity:-independentOffset(d));};
const parameters={...tool,step:.5,resolution:.5,feed:1800,plunge:333,rpm:18000,safe:5,depth:2,top:0,marginX:0,marginY:0,areaMode:'stock',meshMode:'adaptive',meshTolerance:.02,limitTopRef:'model-top',limitTopOffset:-1,limitBottomRef:'model-bottom',limitBottomOffset:8,originRef:'custom',originX:.123,originY:-.234,originZ:'custom',originZValue:.4567};

// Decode actual controller words independently, including circular G18/G19
// interpolation. Audit every complete move, including plunges and links.
function auditNc(result){
 let position=[null,null,null],mode=null,plane=17,incremental=null,feed=0,samples=0,cutMoves=0,minGap=Infinity,deepest=Infinity;
 for(const raw of gcode(result).split('\n')){
  const words=[...raw.replace(/\([^)]*\)/g,'').matchAll(/([A-Z])(-?\d+(?:\.\d+)?)/g)],next=position.slice(),offsets=[0,0,0];let axes=false;
  for(const [,key,text] of words){const value=+text;if(key==='G'){if([0,1,2,3].includes(value))mode=value;else if([17,18,19].includes(value))plane=value;else if(value===91.1)incremental=true;else if(value===90.1)incremental=false;}else if(key==='F')feed=value;else if('XYZ'.includes(key)){next['XYZ'.indexOf(key)]=value;axes=true;}else if('IJK'.includes(key))offsets['IJK'.indexOf(key)]=value;}
  if(!axes)continue;
  if(position.every(Number.isFinite)&&next.every(Number.isFinite)){
   let length=Math.hypot(...next.map((v,i)=>v-position[i])),at=t=>position.map((v,i)=>v+(next[i]-v)*t);
   if(mode===2||mode===3){
    assert.equal(incremental,true);const [u,v,w]=plane===18?[2,0,1]:plane===19?[1,2,0]:[0,1,2],center=position.map((p,i)=>p+offsets[i]),r=Math.hypot(offsets[u],offsets[v]),start=Math.atan2(position[v]-center[v],position[u]-center[u]),end=Math.atan2(next[v]-center[v],next[u]-center[u]),sign=mode===2?-1:1;let sweep=sign*(end-start);while(sweep<=0)sweep+=2*Math.PI;
    length=Math.hypot(r*sweep,next[w]-position[w]);at=t=>{const point=position.slice(),theta=start+sign*sweep*t;point[u]=center[u]+r*Math.cos(theta);point[v]=center[v]+r*Math.sin(theta);point[w]=position[w]+(next[w]-position[w])*t;return point;};
   }
   // Nearest-wall distance is 1-Lipschitz; the tapered profile's maximum
   // derivative is cot(angle). This covers the intervals between samples,
   // instead of treating sampled clearance alone as a continuous proof.
   const boundRate=1+1/coneSlope,n=Math.max(1,Math.ceil(length*boundRate/.002)),bound=length*boundRate/(2*n);let sampledGap=Infinity;
   for(let i=0;i<=n;i++){
    const point=fromWork(at(i/n),result.origin),gap=point[2]-contact(point[0],point[1]);sampledGap=Math.min(sampledGap,gap);samples++;
    if(mode!==0&&feed===parameters.feed){deepest=Math.min(deepest,point[2]);assert.ok(point[2]>=result.limits.bottom-1e-8&&point[2]<=result.limits.top+1e-8,'cutting tip stays inside the selected Z band');}
   }
   minGap=Math.min(minGap,sampledGap-bound);assert.ok(sampledGap-bound>=-1e-7,'actual NC cone intersects a protected pocket wall: '+JSON.stringify({mode,plane,sampledGap,bound}));if(mode!==0&&feed===parameters.feed)cutMoves++;
  }
  position=next;
 }
 assert.ok(cutMoves>2,'the audit must include multiple actual cutting moves');assert.ok(deepest>-7.5&&deepest<-7,'the cone stops above the -8 mm lower limit when the walls prevent descending further');
 return {samples,cutMoves,minGap,deepest};
}
const cases=[];
for(const direction of ['x','y'])for(const originAxis of ['x+','y-']){
 const result=generate(model,{...parameters,direction,originAxis});cases.push({direction,originAxis,...auditNc(result)});
}
console.log('PASS: tapered cone near-vertical cancellation, retained interior-rim contact, full-height pocket walls with base+8 Z limit, both raster directions/G54 rotations, and independent continuous clearance of actual NC. '+JSON.stringify(cases));
