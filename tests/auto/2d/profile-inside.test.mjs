import assert from 'node:assert/strict';
import {generate,gcode,fromWork,toWork} from '../../../src/cam/engine.js';
import {profileSilhouetteLoops} from '../../../src/cam/2d/profile-2d.js';
import {motionPlan,sweptHeight} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const rect=(x,y,w,h)=>[[x,y,0,x+w,y,0,x+w,y+h,0],[x,y,0,x+w,y+h,0,x,y+h,0]];
const model={size:[40,30,5],triangles:rect(0,0,40,30)};
const base={operation:'profile2d',tool:'flat',diameter:4,flute:15,reach:40,step:1,resolution:.5,meshMode:'adaptive',meshTolerance:.03,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowance:.4,marginX:10,marginY:10,top:0,bottomMargin:0,direction:'x',areaMode:'silhouette',profilePassMode:'multiple',profileRampAngle:2,profileWidth:0,profileTabs:false,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const rounded=(result,p)=>fromWork(toWork(p,result.origin).map(v=>+v.toFixed(3)),result.origin);
const distanceToSegment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segmentDistance(a,b,c,d){
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
 return Math.min(distanceToSegment(a,c,d),distanceToSegment(b,c,d),distanceToSegment(c,a,b),distanceToSegment(d,a,b));
}
function inside(p,loop){let yes=false;for(let i=0,j=loop.length-2;i<loop.length-1;j=i++){const a=loop[i],b=loop[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
function assertContained(result,loops,clearance){
 for(const row of result.paths)for(let i=1;i<row.length;i++){
  const a=rounded(result,row[i-1]),b=rounded(result,row[i]);
  assert(loops.some(loop=>inside(a,loop)&&inside(b,loop)&&loop.slice(1).every((d,j)=>segmentDistance(a,b,loop[j],d)>=clearance-1e-8)),'every exported segment keeps the complete cutter inside one outer silhouette');
 }
}

const implicit=generate(model,base),explicit=generate(model,{...base,silhouetteSide:'outside'});
assert.deepEqual(implicit.paths,explicit.paths,'legacy projects keep their original outside path');
assert.deepEqual(implicit.pathContinuations,explicit.pathContinuations);
assert.equal(implicit.profile2d.silhouetteSide,'outside');
assert.throws(()=>generate(model,{...base,silhouetteSide:'hole'}),/silhueta/);
const inner=generate(model,{...base,silhouetteSide:'inside'});
assert.equal(inner.profile2d.silhouetteSide,'inside');
assert.equal(inner.mesh.method,'internal-silhouette-contours');
assert.deepEqual(inner.profile2d.levels,implicit.profile2d.levels);
assertContained(inner,profileSilhouetteLoops(model),base.diameter/2+base.allowance);
const all=inner.paths.flat();
assert(Math.min(...all.map(p=>p[0]))<2.5&&Math.max(...all.map(p=>p[0]))>37.5,'inward compensation includes radius and remaining stock');
const single=generate(model,{...base,silhouetteSide:'inside',profilePassMode:'single',profileWidth:3});
assert.equal(single.profile2d.layers,1);assert.equal(single.profile2d.radialPasses,4);
assert.deepEqual(single.profile2d.radialOffsets,[3,2,1,0]);
const startX=single.paths.filter((_,i)=>!single.pathContinuations[i]).map(row=>Math.min(...row.map(p=>p[0])));
assert(startX[0]>5.4&&startX.at(-1)<2.5,'additional width grows toward the interior');
assertContained(single,profileSilhouetteLoops(model),base.diameter/2+base.allowance);
const plan=motionPlan(single),nc=ncMotionRecords(gcode(single).split('\n'));
assert.equal(nc.moves.length,plan.segments.length);
for(let i=0;i<nc.moves.length;i++){
 const [mode,x,y,z,feed]=nc.moves[i],move=plan.segments[i];
 assert.equal(mode==='G0',move.kind==='rapid');assert.equal(feed,move.feed);
 fromWork([x,y,z],single.origin).forEach((v,k)=>assert(Math.abs(v-move.b[k])<1e-8));
 if(move.kind==='plunge')assert(Math.min(move.a[2],move.b[2])>=base.top,'no vertical entry in stock');
 if(move.kind==='cut'&&move.b[2]<move.a[2]-1e-8)assert(Math.hypot(move.b[0]-move.a[0],move.b[1]-move.a[1])>1e-8,'descent stays a ramp');
}

for(const shape of ['rectangular','triangular']){
 const p={...base,silhouetteSide:'inside',allowance:0,profileWidth:3,profileTabs:true,profileTabShape:shape,profileTabPosition:'manual',profileTabPoints:[[20,0]],profileTabWidth:4,profileTabHeight:1};
 const result=generate(model,p),moves=motionPlan(result).segments.filter(s=>s.kind!=='rapid');
 assert.equal(result.profile2d.tabs,1);assert.equal(result.profile2d.unsupportedTabs,0);
 assert(result.profile2d.tabPositions[0].normal[0]===0&&result.profile2d.tabPositions[0].normal[1]===1,'guide points into the selected side');
 const height=(x,y)=>moves.reduce((z,s)=>Math.min(z,sweptHeight(x,y,s.a,s.b,2,false)),0);
 for(let x=18.1;x<=21.91;x+=.3)for(let y=.1;y<=6.91;y+=.4){
  const expected=-5+(shape==='rectangular'?1:Math.max(0,1-Math.abs(x-20)/2));
  assert(height(x,y)>=expected-1e-8,`${shape} inward guide survives all ramps, heights and radial passes`);
 }
 assert(height(12,3)<-4.99,'next to the guide the channel reaches full depth');
 assert.equal(height(20,-.1),0,'the exterior remains uncut');
}
const corner=generate(model,{...base,silhouetteSide:'inside',allowance:0,profileTabs:true,profileTabShape:'rectangular',profileTabPosition:'manual',profileTabPoints:[[40,0]],profileTabWidth:4,profileTabHeight:1}),cornerMoves=motionPlan(corner).segments.filter(s=>s.kind!=='rapid');
assert.equal(corner.profile2d.unsupportedTabs,0,'a corner guide has support on both adjacent inward strips');
for(const [x,y] of [[38.1,.2],[39,1],[39.9,2],[39.8,1.9],[38,1.9]]){
 const height=cornerMoves.reduce((z,s)=>Math.min(z,sweptHeight(x,y,s.a,s.b,2,false)),0);
 assert(height>=-4-1e-8,'inward guide survives around both edges of a convex corner');
}

const concave={size:[30,30,5],triangles:[...rect(0,0,30,10),...rect(0,10,10,20)]};
const concaveResult=generate(concave,{...base,silhouetteSide:'inside',allowance:0});
assertContained(concaveResult,profileSilhouetteLoops(concave),2);
assert(concaveResult.paths.some(row=>row.some(([x,y])=>x>12&&y<8.1)),'horizontal arm retained');
assert(concaveResult.paths.some(row=>row.some(([x,y])=>y>12&&x<8.1)),'vertical arm retained');
const neck={size:[30,12,5],triangles:[...rect(0,0,12,12),...rect(12,5,6,2),...rect(18,0,12,12)]};
const split=generate(neck,{...base,silhouetteSide:'inside',allowance:0,profilePassMode:'single'});
assert.equal(split.pathContinuations.filter(value=>!value).length,2,'narrow neck splits into separate retracting contours');
assertContained(split,profileSilhouetteLoops(neck),2);
const disjoint={size:[90,30,5],triangles:[...model.triangles,...rect(50,0,40,30)]};
const separate=generate(disjoint,{...base,silhouetteSide:'inside',profileTabs:true,profileTabPosition:'count',profileTabCount:2});
assert.equal(separate.profile2d.tabs,4);assert.equal(separate.pathContinuations.filter(value=>!value).length,2);
assertContained(separate,profileSilhouetteLoops(disjoint),2.4);

// A thin annulus cannot fit this cutter in its material. Nevertheless the
// whole-silhouette INSIDE choice must follow the outer chain, not the hole.
const ring={size:[40,40,5],triangles:[]},n=64,point=(r,i)=>[20+r*Math.cos(i*2*Math.PI/n),20+r*Math.sin(i*2*Math.PI/n),0];
for(let i=0;i<n;i++){const a=point(20,i),b=point(20,(i+1)%n),c=point(18,i),d=point(18,(i+1)%n);ring.triangles.push([...a,...b,...d],[...a,...d,...c]);}
const ringResult=generate(ring,{...base,silhouetteSide:'inside',allowance:0,profilePassMode:'single'});
assert.equal(ringResult.profile2d.silhouettes.length,1);
assert(ringResult.paths.flat().every(([x,y])=>Math.hypot(x-20,y-20)<18),'hole boundary never becomes an extra selected chain');
assertContained(ringResult,profileSilhouetteLoops(ring),2);
const curve=generate(ring,{...base,silhouetteSide:'inside',allowance:0,profileWidth:1,meshTolerance:.01,profileTabs:true,profileTabShape:'rectangular',profileTabPosition:'manual',profileTabPoints:[[40,20]],profileTabWidth:4,profileTabHeight:1}),curveMoves=motionPlan(curve).segments.filter(s=>s.kind!=='rapid');
for(let along=-1.8;along<=1.81;along+=.2)for(const radial of [.2,.5,1]){
 const angle=along/20,x=20+(20-radial)*Math.cos(angle),y=20+(20-radial)*Math.sin(angle);
 const height=curveMoves.reduce((z,s)=>Math.min(z,sweptHeight(x,y,s.a,s.b,2,false)),0);
 assert(height>=-4-1e-8,'inward guide follows curved silhouette');
}
assert.throws(()=>generate({size:[3,20,5],triangles:rect(0,0,3,20)},{...base,silhouetteSide:'inside'}),/não cabem por dentro/);
assert.throws(()=>generate(model,{...base,silhouetteSide:'inside',profileWidth:20}),/não cabem por dentro/);
console.log('PASS: whole-silhouette inner/outer compensation, legacy outside paths, stock allowance, inward width and swept guides, ramp-only entry, NC parity, concavity, split necks, disjoint pieces and cutter fit errors.');
