import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
import {generate,gcode,validatedHybridStops} from '../../../src/cam/engine.js';
import {sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';

// Separate processes keep the two engines' modules, caches and startup options independent.
const reference=process.argv[2]==='--reference';
const w=16,h=9,depth=2.2,loop=[[0,0],[w,0],[w,h],[0,h]],bounds={min:[0,0],max:[w,h]};
const stock=sweptStock(2,{stockBounds:bounds},bounds);
if(reference)assert.equal(stock.kernel??null,null);
else assert.equal(stock.kernel?.kernel_version(),1,'Expected a Rust-backed stock');

// The same two-level slot via a planar cavity and a pair of selected floor faces.
const [a,b,c,d]=loop.map(pt=>[...pt,-depth]);
const floor=[[...a,...b,...c],[...a,...c,...d]],walls=[];
for(let i=0;i<4;i++){
 const x=loop[i],y=loop[(i+1)%4];
 walls.push([...x,-depth,...y,-depth,...y,0],[...x,-depth,...y,0,...x,0]);
}
const planar={...fixture(false).p,step:1.5,meshTolerance:.2,adaptive2dHelixDiameter:3,adaptive2dMotion:'hybrid',
 areaCavities:[{loops:[loop],bounds,seed:[4.5,h/2],planeZ:0}]};
const spatial={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',diameter:4,flute:18,step:1,
 meshMode:'adaptive',meshTolerance:.2,resolution:.3,feed:800,plunge:120,rpm:12000,safe:8,depth:1.4,
 allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'faces',areaFaces:[0,1],
 adaptiveLoad:1.8,adaptiveFineStep:0,adaptiveHelixDiameter:3,adaptiveRampAngle:5,adaptiveMotion:'hybrid'};
const digest=text=>createHash('sha256').update(text).digest('hex');
const signatures={};
for(const two of [true,false]){
 const model={size:[w,h,depth],triangles:two?floor:[...floor,...walls]};
 for(const strategy of ['engagement','trochoidal','auto']){
  const p=two?{...planar,adaptive2dStrategy:strategy}:
   {...spatial,adaptiveStrategy:strategy==='engagement'?undefined:strategy};
  const progress=[],r=generate(model,p,event=>progress.push(event));
  const stats=r.adaptive2d??r.adaptive3d;
  assert.ok(stats.cuts>0&&stats.hybrid.blended>0);
  if(strategy!=='engagement')assert.ok(stats.trochoidal.cycles>0);
  assert.equal(validatedHybridStops(r),r.pathExactStops);
  assert.ok(progress.some(e=>e.fraction>0&&e.fraction<1));
  signatures[p.operation+'-'+strategy]={
   // The entire result includes unrounded points, feeds, entry and exit heights,
   // checked links, exact stops, load limits and all remaining stock statistics.
   result:digest(JSON.stringify(r)),mach3:digest(gcode(r,{postProcessor:'mach3'})),
   progress:digest(JSON.stringify(progress))
  };
 }
}
if(reference)console.log(JSON.stringify(signatures));
else{
 const baseline=execFileSync(process.execPath,[process.argv[1],'--reference'],
  {encoding:'utf8',env:{...process.env,OFICINA_CAM_CORE_JS:'1'}});
 assert.deepEqual(signatures,JSON.parse(baseline));
 console.log('Rust and JS agree on adaptive, trochoidal and automatic 2D/3D results, progress and Mach3.');
}
