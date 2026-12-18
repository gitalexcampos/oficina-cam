import assert from 'node:assert/strict';
import {generate,gcode,fromWork,toWork} from '../../../src/cam/engine.js';
import {profileSilhouetteLoops} from '../../../src/cam/2d/profile-2d.js';
import {demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {createAdaptiveGeometry} from '../../../src/cam/adaptive/adaptive-geometry.js';
import {motionPlan,sweptHeight} from '../../../src/simulation/simulation.js';
import {motionDisplayParts} from '../../../src/ui/path-display.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';

const rectangle=(width=40,height=30,depth=5)=>({size:[width,height,depth],triangles:[[0,0,0,width,0,0,width,height,0],[0,0,0,width,height,0,0,height,0],[0,0,-depth,width,0,-depth,width,height,-depth],[0,0,-depth,width,height,-depth,0,height,-depth]]});
const model=rectangle(),base={operation:'profile2d',tool:'flat',diameter:4,flute:15,reach:40,step:1,resolution:.5,meshMode:'adaptive',meshTolerance:.05,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowance:0,marginX:10,marginY:10,top:0,bottomMargin:0,direction:'x',areaMode:'silhouette',profilePassMode:'multiple',profileRampAngle:2,profileWidth:0,profileTabs:false,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const plain=generate(model,base),round=(result,point)=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);
assert.equal(plain.profile2d.layers,3);assert.equal(plain.profile2d.radialPasses,1);assert.ok(plain.paths.length===6);assert.deepEqual(plain.pathContinuations,[false,true,true,true,true,true]);
const geometry=createAdaptiveGeometry(model,base).level(-6);
for(const row of plain.paths)for(let i=1;i<row.length;i++)assert.ok(geometry.segmentClearance(round(plain,row[i-1]),round(plain,row[i]))>=2-1e-8,'rounded cutter disk stays outside model along entire segment');
const plan=motionPlan(plain);assert.ok(plan.segments.every(segment=>segment.kind!=='plunge'||Math.min(segment.a[2],segment.b[2])>=base.top),'vertical approach stops above stock');
assert.ok(plan.segments.some(segment=>segment.a[2]>segment.b[2]&&Math.hypot(segment.a[0]-segment.b[0],segment.a[1]-segment.b[1])>1));
assert.ok(plan.segments.some(segment=>motionDisplayParts(segment,plain).some(part=>part.kind==='entry')),'ramps use existing red display category');
assert.ok(plan.segments.filter(segment=>segment.kind==='cut'&&plain.pathRampEnds[segment.pathIndex]).every(segment=>segment.feed===base.plunge));
assert.ok(gcode(plain).includes('CONTORNO 2D /'));assert.ok(gcode(plain).includes('LADO DA SILHUETA: EXTERNO'));

const tabParams={...base,profileTabs:true,profileTabPosition:'manual',profileTabPoints:[[20,0]],profileTabWidth:4,profileTabHeight:1,profileWidth:3};
for(const shape of ['rectangular','triangular']){
 const result=generate(model,{...tabParams,profileTabShape:shape}),segments=motionPlan(result).segments.filter(segment=>segment.kind!=='rapid');
 assert.equal(result.profile2d.radialPasses,4);assert.equal(result.profile2d.tabs,1);
 // Independent swept-tool check across the whole tab strip, covering every
 // radial pass and every ramp revolution (not just their sampled vertices).
 for(let x=18;x<=22+1e-9;x+=.25)for(let y=-6.9;y<-.05;y+=.35){
  let top=base.top;for(const segment of segments)top=Math.min(top,sweptHeight(x,y,segment.a,segment.b,2,false));
  const expected=-5+(shape==='rectangular'?1:Math.max(0,1-Math.abs(x-20)/2));assert.ok(top>=expected-1e-8,`${shape} tab removed at ${x},${y}: ${top} < ${expected}`);
 }
 for(const segment of segments)if(segment.b[2]<segment.a[2]-1e-8&&segment.b[2]<-.001)assert.ok(Math.hypot(segment.b[0]-segment.a[0],segment.b[1]-segment.a[1])>1e-8,'no vertical re-entry after a tab');
 let beside=0;for(const segment of segments)beside=Math.min(beside,sweptHeight(12,-3,segment.a,segment.b,2,false));assert.ok(beside<-4.99,'material away from holding bridges reaches final depth');
}
const inactive=generate(model,{...base,profileTabs:false,profileTabWidth:NaN,profileTabHeight:NaN,profileWidth:0,step:NaN,profilePassMode:'single',depth:NaN});assert.equal(inactive.profile2d.layers,1);
const single=generate(model,{...base,profilePassMode:'single'});assert.equal(single.profile2d.layers,1);assert.ok(single.paths[0].at(-1)[2]>=-5);assert.ok(single.paths[0].length>10);
assert.throws(()=>generate(model,{...base,flute:3,profilePassMode:'single'}),/Corte útil/);
assert.throws(()=>generate(model,{...base,flute:1}),/Corte útil/);
assert.throws(()=>generate(model,{...tabParams,profileTabHeight:5}),/altura da guia/);
assert.throws(()=>generate(model,{...tabParams,profileTabPoints:[]}),/guia manual/);
assert.throws(()=>generate(model,{...base,tool:'ball'}),/topo reto/);
assert.ok(generate(model,{...base,areaMode:'faces',areaFaces:[0,1]}).paths.length,'the projected planar face forms a closed profile');
const count=generate(model,{...tabParams,profileTabPosition:'count',profileTabCount:3,profileWidth:0});assert.equal(count.profile2d.tabs,3);
const distance=generate(model,{...tabParams,profileTabPosition:'distance',profileTabSpacing:32,profileWidth:0});assert.equal(distance.profile2d.tabs,5);
const noStock=generate(model,{...tabParams,marginX:0,marginY:0});assert.equal(noStock.profile2d.unsupportedTabs,1);
const below=generate(model,{...tabParams,bottomMargin:2,limitBottomOffset:-2});assert.equal(below.profile2d.tabsBelowModelBase,true);assert.ok(below.profile2d.levels.at(-1)>=-7);
assert.throws(()=>generate(model,{...base,limitBottomOffset:-1}),/limite inferior/);
const corner=generate(model,{...tabParams,profileTabPoints:[[40,0]],profileWidth:0}),cornerMoves=motionPlan(corner).segments.filter(segment=>segment.kind!=='rapid');
for(const [x,y] of [[38.1,-.2],[39,-1],[39.9,-2],[40.2,.1],[41,1],[42,1.9]]){let remaining=0;for(const move of cornerMoves)remaining=Math.min(remaining,sweptHeight(x,y,move.a,move.b,2,false));assert.ok(remaining>=-4-1e-8,'guide width follows both sides of a corner');}

const circleTriangles=[],circleN=64,circleR=5,circlePoint=i=>[circleR+circleR*Math.cos(i*2*Math.PI/circleN),circleR+circleR*Math.sin(i*2*Math.PI/circleN),0];
// sin(2*pi) deliberately differs from sin(0): this must not leave an exposed
// zero-area seam that prevents the otherwise closed silhouette from working.
for(let i=0;i<circleN;i++)circleTriangles.push([circleR,circleR,0,...circlePoint(i),...circlePoint(i+1)]);
const circle={size:[10,10,5],triangles:circleTriangles};assert.equal(profileSilhouetteLoops(circle).length,1);
const curvedTab=generate(circle,{...tabParams,profileTabPoints:[[10,5]],profileWidth:1,meshTolerance:.01}),curveMoves=motionPlan(curvedTab).segments.filter(segment=>segment.kind!=='rapid');
for(let distance=-1.9;distance<=1.91;distance+=.2)for(const radial of [.05,.25,.5]){const angle=distance/circleR,x=circleR+(circleR+radial)*Math.cos(angle),y=circleR+(circleR+radial)*Math.sin(angle);let remaining=0;for(const move of curveMoves)remaining=Math.min(remaining,sweptHeight(x,y,move.a,move.b,2,false));assert.ok(remaining>=-4-1e-8,'guide width follows a curved source wall');}

// A ring keeps only the outside silhouette; it must never generate a cut in
// its internal hole. The concave L keeps the re-entrant corner, not a hull.
const ring=demoContours2D();assert.equal(profileSilhouetteLoops(ring).length,1);
const ringResult=generate(ring,{...base,depth:2});for(const row of ringResult.paths)for(const point of row)assert.ok(((point[0]-32)/32)**2+((point[1]-24)/24)**2>1);
const L={size:[30,30,5],triangles:[[0,0,0,30,0,0,30,10,0],[0,0,0,30,10,0,0,10,0],[0,10,0,10,10,0,10,30,0],[0,10,0,10,30,0,0,30,0]]};
const concave=generate(L,base);assert.ok(concave.paths.some(row=>row.some(([x,y])=>x>12&&x<28&&y>12&&y<20)),'concavity is retained');
const two={size:[90,30,5],triangles:model.triangles.concat(model.triangles.map(t=>t.map((v,i)=>i%3===0?v+50:v)))};assert.equal(profileSilhouetteLoops(two).length,2);
const separate=generate(two,{...base,profileTabs:true,profileTabPosition:'count',profileTabCount:2});assert.equal(separate.profile2d.tabs,4);assert.ok(separate.pathContinuations.filter(value=>!value).length===2);
const program=createProgram([{result:plain,toolNumber:1},{result:single,toolNumber:1}]);assert.equal(programGcode(program).split('\n').filter(line=>line==='M30').length,1);
console.log('PASS: external silhouette compensation, nested holes, concave/disjoint shapes, rounded cutter clearance, single/multiple depths, radial widening, ramp-only entries, swept rectangular/triangular tabs across all passes, manual/automatic tab placement, stock/base warnings and NC/simulation integration.');
