import assert from 'node:assert/strict';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

const tool=defaultLibraryTools().find(t=>t.toolNumber===3);
const profile=cutterProfile(tool),rad=Math.PI/180;
const settings={mode:'model',strategy:'longitudinal',diameter:26,length:20,offsetX:0,offsetY:0,offsetZ:0,
 angle:0,clearance:3,reverse:false,step:.5,scallop:.12,tolerance:.04,depth:1,prepared:true};
const run=(config={},params={})=>rotarySurfacePaths(part,{...tool,operation:'parallel',rotaryFinish:{...settings,...config},...params});

// A 1.70 mm wide, 8 mm deep annular recess. An ordinary 1 mm ball fits
// against the floor. T3 can reach only until its flanks touch the rims.
const half=.85,outer=12,floor=4,N=16;
const stations=[[-5,0],[-5,outer],[-half,outer],[-half,floor],[half,floor],[half,outer],[5,outer],[5,0]];
const part={size:[10,24,24],triangles:[]};
function vertex(i,j){
 const [x,r]=stations[i],a=j*2*Math.PI/N;
 return [5+x,outer+r*Math.sin(a),r*Math.cos(a)-outer];
}
for(let i=1;i<stations.length;i++)for(let j=0;j<N;j++){
 const a=vertex(i-1,j),b=vertex(i-1,j+1),c=vertex(i,j),d=vertex(i,j+1);
 if(stations[i-1][1])part.triangles.push([...a,...b,...c]);
 if(stations[i][1])part.triangles.push([...c,...b,...d]);
}
const ball=run({},{tool:'ball'}),t3=run();
const lowest=out=>Math.min(...out.paths[0].map(q=>q[2]));
assert(Math.abs(lowest(ball)-floor-ball.stats.margin)<.00101);
const limit=outer-profile.offset(half)+t3.stats.margin/Math.sin(tool.taperAngle*rad);
assert(Math.abs(lowest(t3)-limit)<.00101,'tangent cone reaches both rims within NC rounding');
assert(lowest(t3)>lowest(ball)+2);

// Check actual elbow vertices and the interior of each straight rim edge
// against the library profile between rounded poses, including the seam.
let checks=0,minGap=Infinity;
for(const strategy of ['longitudinal','circular','spiral']){
 const out=strategy==='longitudinal'?t3:run({strategy});
 for(const path of out.paths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  for(let n=0;n<=8;n++){
   const interp=j=>a[j]+(b[j]-a[j])*n/8;
   const x=interp(0),angle=interp(1)*rad,z=interp(2);
   const phase=angle-Math.floor(angle*N/(2*Math.PI))*2*Math.PI/N;
   const d=Math.max(0,half-Math.abs(x));
   for(const delta of [-phase,2*Math.PI/N-phase,0]){
    const r=delta===0?outer*Math.cos(Math.PI/N)/Math.cos(phase-Math.PI/N):outer;
    const h=r*Math.cos(delta)-z;
    if(h<=0)continue;
    const gap=Math.hypot(d,r*Math.sin(delta))-profile.radiusAtHeight(h);
    minGap=Math.min(minGap,gap);checks++;
    assert(gap>=-1e-7,JSON.stringify({strategy,x,angle,z,gap}));
   }
  }
 }
}
assert(checks>1000);

// Turn the same interference through 90 degrees. The dark stripe in
// this heightmap wraps into a groove along X across the +/-180 seam.
const R=13,C=R*Math.PI*2,relief={size:[6,C,8],triangles:[]};
const rows=[[0,0],[C/2-half,0],[C/2-half+.001,-8],[C/2+half-.001,-8],[C/2+half,0],[C,0]];
for(let i=1;i<rows.length;i++){
 const [a,b]=rows[i-1],[c,d]=rows[i];
 relief.triangles.push([0,a,b,6,a,b,6,c,d],[6,c,d,0,c,d,0,a,b]);
}
const rimZ=R*Math.cos(half/R),rimDistance=R*Math.sin(half/R);
for(const strategy of ['longitudinal','circular','spiral']){
 const f={...settings,mode:'relief',depth:8,strategy,step:.4,scallop:.08,angle:180};
 const out=rotarySurfacePaths(relief,{...tool,operation:'parallel',rotaryFinish:f});
 const minZ=rimZ-profile.offset(rimDistance)+out.stats.margin/Math.sin(tool.taperAngle*rad);
 assert(Math.abs(out.stats.minZ-minZ)<.00101);
 let tested=0;
 for(const line of out.paths)for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i];
  for(let j=0;j<=10;j++){
   const angle=(a[1]+(b[1]-a[1])*j/10)*rad,z=a[2]+(b[2]-a[2])*j/10;
   for(const delta of [angle-Math.PI-half/R,angle-Math.PI+half/R]){
    const h=R*Math.cos(delta)-z;
    if(h<=0)continue;
    assert(Math.abs(R*Math.sin(delta))>=profile.radiusAtHeight(h)-1e-7);
    tested++;
   }
  }
 }
 assert(tested>50);
}
const region={x0:-4,x1:4,a0:339,span:66};
const bounded=run({regions:[region]},{rotarySides:{left:7,right:6}});
for(const path of bounded.paths)for(const [x,a,z] of path){
 const angle=Math.atan2(profile.radius,z)/rad;
 assert(x-profile.radius>=-3&&x+profile.radius<=4);
 assert(a-angle>=-21&&a+angle<=45);
}
assert.throws(()=>run({regions:[{...region,x0:-1,x1:1}]}));
for(const taperAngle of [0,-1,NaN,46])assert.throws(()=>run({},{taperAngle}),/taper/i);
assert.throws(()=>run({},{flute:.2}),/taper/i);
assert.throws(()=>run({},{flute:2}),/cutting length/);
assert.throws(()=>run({roughing:true,allowance:0,stepDown:1,prepared:false,useRest:false}),/flat or ball/);
console.log('PASS: T3 annular groove, rim clearance, X/A limits and tool validation',
 {ballZ:lowest(ball),t3Z:lowest(t3),minGap,checks});
