import assert from 'node:assert/strict';
import {certifyTransferEngagement,sweptStock} from '../../../src/cam/adaptive/adaptive-2d.js';
import {adaptiveEnvelopeSpiral} from '../../../src/cam/adaptive/adaptive-3d-spiral.js';
import {createAdaptiveGeometry} from '../../../src/cam/adaptive/adaptive-geometry.js';

// Off-center pyramid. Each side expands one millimeter per millimeter of
// depth, so an unclipped projection would protect too much at the first Z.
const apex=[14,12,0],base=[[8,6,-6],[20,6,-6],[20,18,-6],[8,18,-6]];
const triangles=base.map((a,i)=>[...apex,...a,...base[(i+1)%4]]);
const model={size:[32,28,6],triangles};
const allowance=.2,geometry=createAdaptiveGeometry(model,{allowance});
const bounds={min:[-2,-2],max:[34,30]},radius=2,radialEngagement=.8;
const limit=Math.acos(1-radialEngagement/radius)*180/Math.PI;
const clearance=radius+allowance+.004,origin=[.1234,-.2345];
const snap=(value,i)=>origin[i]+Math.round((value-origin[i])*1000)/1000;
const params={model,bounds,radius,clearance,radialEngagement,tolerance:.1,snap};
assert.equal(adaptiveEnvelopeSpiral({...params,cutoff:0,advanceFactor:.95}),null);

for(const z of [-2,-5]){
 const level=geometry.level(z);
 let verified=false;
 for(const advanceFactor of [.95,.9,.8,.68]){
  const points=adaptiveEnvelopeSpiral({...params,cutoff:level.cutoff,advanceFactor});
  assert.ok(points?.length>4);
  const stock=sweptStock(radius,{stockBounds:bounds},bounds);
  assert.ok(stock.certifies(...points[0],radius+.002));
  const rim=points.indexOf(points.at(-1));
  assert.ok(rim>0&&rim<points.length-3,'the last lap closes on its own start');
  const rightmost=Math.max(...points.slice(rim).map(p=>p[0]));
  assert.ok(Math.abs(rightmost-(apex[0]-level.cutoff+clearance))<.005);
  verified=true;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   assert.notDeepEqual(a,b);
   assert.deepEqual(b.map(snap),b);
   assert.ok(level.segmentClearance(a,b)>=clearance);
   if(!certifyTransferEngagement(stock,a,b,radius,limit,radialEngagement)){
    verified=false;
    break;
   }
   stock.accept(a,b);
  }
  if(verified)break;
 }
 assert.ok(verified,'at least one complete candidate must fit the engagement limit');
}
console.log('PASS: clipped spiral sections, rounded external entry, closed final lap, clearance and continuous engagement.');
