import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {parseSTL} from '../../../src/cam/engine.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';

const defaults={mode:'model',strategy:'longitudinal',diameter:14,length:12,offsetX:0,offsetY:0,offsetZ:0,
 angle:13,clearance:4,reverse:false,step:1.25,scallop:.025,tolerance:.06,depth:2,
 roughing:true,stepDown:1.2,allowance:.25,useRest:false,prepared:false};
const params=(tool,options={},cutter={})=>({operation:'parallel',tool,diameter:2,flute:10,
 rotaryFinish:{...defaults,...options},...cutter});
const eps=1e-7;
function lathe(stations,n=128){
 const R=Math.max(...stations.map(p=>p[1])),L=stations.at(-1)[0],triangles=[];
 function vertex(i,k){
  const [x,r]=stations[i],theta=k*2*Math.PI/n;
  return [x,R+r*Math.sin(theta),r*Math.cos(theta)-R];
 }
 for(let k=0;k<n;k++){
  for(let i=1;i<stations.length;i++){
   const a=vertex(i-1,k),b=vertex(i-1,k+1),c=vertex(i,k),d=vertex(i,k+1);
   triangles.push([...a,...b,...c],[...b,...d,...c]);
  }
  const last=stations.length-1;
  triangles.push([0,R,-R,...vertex(0,k),...vertex(0,k+1)],[L,R,-R,...vertex(last,k+1),...vertex(last,k)]);
 }
 return {size:[L,2*R,2*R],triangles};
}

// Upper bound independent of both the generated facets and the planner.
// Revolve the exact sloping sections, including both vertical shoulders.
// At each axial coordinate the highest surface is attained at zero lateral
// offset. For a ball the remaining maximum is over the line segment plus
// the circular section of the expanded sphere. The flat disk must clear
// the entire expanded interval, including the sides of a narrow rib.
function requiredTip(stations,x,p){
 const r=p.diameter/2,A=p.rotaryFinish.allowance,R=r+A;
 let required=-Infinity;
 for(let i=1;i<stations.length;i++){
  const [a,ra]=stations[i-1],[b,rb]=stations[i],lo=Math.max(a,x-R),hi=Math.min(b,x+R);
  if(hi<lo)continue;
  const slope=a===b?0:(rb-ra)/(b-a);
  const radius=u=>a===b?Math.max(ra,rb):ra+(u-a)*slope;
  if(p.tool==='flat'){
   required=Math.max(required,radius(lo)+A,radius(hi)+A);
  }else{
   const peak=Math.max(lo,Math.min(hi,x+R*slope/Math.hypot(1,slope)));
   required=Math.max(required,radius(peak)+Math.sqrt(Math.max(0,R*R-(peak-x)**2))-r);
  }
 }
 return required;
}
let checked=0,minimum=Infinity;
function verifyLayers({paths,stats},p,stations){
 const f=p.rotaryFinish,stock=f.diameter/2;
 assert.ok(stats.roughing&&stats.layers>1);
 assert.equal(stats.layerStarts.length,stats.layers);
 assert.equal(stats.layerStarts[0],0);
 assert.ok(stats.step<=f.step+eps&&stats.stepDown<=f.stepDown+eps);
 assert.equal(stats.passes,paths.length);
 assert.equal(stats.points,paths.reduce((n,path)=>n+path.length,0));
 assert.ok(Math.abs(stats.maxDepth-(stock-stats.minZ))<eps);
 let prev;
 for(let j=0;j<stats.layers;j++){
  const top=stock-j*stats.stepDown,floor=top-stats.stepDown;
  const lines=paths.slice(stats.layerStarts[j],stats.layerStarts[j+1]);
  assert.ok(lines.length>0);
  for(const line of lines){
   assert.ok(line.length>=2&&line.some(pt=>pt[2]<top-eps));
   if(f.strategy==='spiral'&&prev)assert.ok(Math.abs(line[0][1]-prev[1])<=180+eps,'unnecessary A unwind');
   prev=line.at(-1);
   for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    if(f.strategy==='longitudinal')assert.equal(a[1],b[1]);
    if(f.strategy==='circular')assert.equal(a[0],b[0]);
    if(f.strategy==='spiral')assert.ok((b[1]-a[1])*(j%2?-1:1)>=-eps,'winding changed in cut');
    for(let k=0;k<=6;k++){
     const x=a[0]+(b[0]-a[0])*k/6,z=a[2]+(b[2]-a[2])*k/6;
     assert.ok(z>=floor-eps&&z<=top+.001+eps,'radial step exceeded');
     assert.ok(z>=stock-p.flute-eps);
     if(!stations)continue;
     const u=x+stations.at(-1)[0]/2-f.offsetX;
     assert.ok(u>=-eps&&u<=stations.at(-1)[0]+eps);
     const clearance=z-requiredTip(stations,u,p);
     minimum=Math.min(minimum,clearance);checked++;
     assert.ok(clearance>=-eps,JSON.stringify({x,z,clearance,layer:j,tool:p.tool,strategy:f.strategy}));
    }
   }
  }
 }
}

// At the rib the protected part rises above stock. No path may cross
// from one side to the other at cutting height, even on the first layer.
const profile=[[0,4],[2.6,5],[2.6,7],[3,7],[3,4],[5,4],[6.5,5],[8,5]];
const model=lathe(profile),original=structuredClone(model);
for(const strategy of ['longitudinal','circular','spiral'])for(const tool of ['flat','ball']){
 const p=params(tool,{strategy}),progress=[];
 const result=rotarySurfacePaths(model,p,x=>progress.push(x));
 verifyLayers(result,p,profile);
 assert.ok(result.stats.skippedAir>0);
 assert.equal(progress[0],0);assert.equal(progress.at(-1),1);
 assert.ok(progress.every((v,i)=>!i||v>=progress[i-1]));
 assert.ok(result.paths.every(line=>line.every(pt=>pt[0]<-1.4)||line.every(pt=>pt[0]>-1)));
 // The wide flat rim rides higher on the taper than the ball nose.
 assert.ok(tool==='flat'?result.stats.maxDepth>2.2&&result.stats.maxDepth<2.4:
  result.stats.maxDepth>2.7&&result.stats.maxDepth<2.76);
}
assert.deepEqual(model,original);

// Continuous helix per layer when no islands interrupt the cut. A new
// layer begins exactly at the previous X/A endpoint, irrespective of the
// number of turns. The outward cut is retained instead of unwinding.
const cylinder=lathe([[0,4],[8,4]],64);
const spiral=params('flat',{strategy:'spiral',angle:0,reverse:true,stepDown:1});
const simple=rotarySurfacePaths(cylinder,spiral);
assert.equal(simple.stats.layers,3);assert.equal(simple.paths.length,3);
verifyLayers(simple,spiral,null);
for(const [i,line] of simple.paths.entries()){
 assert.ok(Math.abs(line.at(-1)[1]-line[0][1])>=7*360);
 if(i)assert.deepEqual(line[0].slice(0,2),simple.paths[i-1].at(-1).slice(0,2));
}
assert.ok(simple.stats.maxDepth>2.70&&simple.stats.maxDepth<2.76);
assert.throws(()=>rotarySurfacePaths(cylinder,params('flat',{stepDown:0})),/stepdown/);
assert.throws(()=>rotarySurfacePaths(cylinder,params('ball',{allowance:-.1})),/allowance/);
assert.throws(()=>rotarySurfacePaths(cylinder,params('flat',{allowance:4})),/No accessible/);
assert.throws(()=>rotarySurfacePaths(cylinder,params('flat',{prepared:true})),/stock/);
assert.throws(()=>rotarySurfacePaths(cylinder,params('flat',{}, {flute:1})),/cutting length/);
assert.throws(()=>rotarySurfacePaths(cylinder,params('vbit')),/flat or ball/);
assert.throws(()=>rotarySurfacePaths(cylinder,params('flat',{roughing:false})),/ball end/);

// Exercise the local example if installed alongside the worktree. The
// analytic regression fixtures above are self-contained in a fresh checkout.
const handleURL=new URL('../../../../surface-examples/Cabo-canelado.stl',import.meta.url);
if(existsSync(handleURL)){
 const file=readFileSync(handleURL),part=parseSTL(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
 const sequence=[['flat',10,3,.6],['ball',6,1.25,.2],['ball',4,.6,null]];
 for(const [tool,diameter,step,allowance] of sequence){
  const roughing=allowance!==null;
  const p=params(tool,{mode:'model',diameter:40,length:90,angle:0,strategy:'spiral',step,
   roughing,stepDown:1.5,allowance,tolerance:.04,scallop:.025,prepared:!roughing},{diameter,flute:25});
  const result=rotarySurfacePaths(part,p);
  if(roughing){
   verifyLayers(result,p,null);
   assert.ok(result.stats.layers>=4);
   assert.deepEqual(result.paths[0].at(-1).slice(0,2),result.paths[1][0].slice(0,2));
  }else{
   assert.equal(result.paths.length,1);
   assert.equal(result.stats.turns,109);
  }
 }
}
console.log('Rotary roughing OK', {checked,minClearanceMM:minimum});
