// @ts-check
// Separate P24 evidence. Keep these cases outside the passing suite while
// close external circles are still rejected as unsupported in Rust.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';

function drawing(circles){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,80,20,0,10,80,20,65,10,0,20,65,
  ...circles.flatMap(([x,y,r=4])=>[0,'CIRCLE',10,x,20,y,40,r]),0,'ENDSEC',0,'EOF',''].join('\n');
 return dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:8,name:'pair.dxf'}));
}
function pair(distance,angle=0){
 const a=angle*Math.PI/180;
 return drawing([[20,20],[20+distance*Math.cos(a),20+distance*Math.sin(a)]]);
}
const settings={
 operation:'profile2d',profilePassMode:'multiple',tool:'flat',diameter:2,flute:12,reach:25,flutes:2,
 feed:1200,plunge:300,rpm:12000,direction:'x',step:1,resolution:.15,depth:1.5,safe:10,allowance:0,
 top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0,
 areaMode:'dxf-profile',limitTopRef:'stock-top',limitBottomRef:'custom',limitBottomOffset:-3,
 profileWidth:0,profileRampAngle:5,silhouetteSide:'outside'
};
const rejected='O percurso externo invade outro contorno selecionado. Ajuste o offset, a largura ou a fresa.';

export function cases(){
 const rows=[];
 function sample(tag,model,patch={},refuse=false){
  const id='profile-extra-'+tag;
  const dxfProfileIds=dxfPaths(model.dxf).filter(path=>path.circle).map(path=>path.id);
  assert.equal(dxfProfileIds.length,2,id);
  const p={...settings,dxfProfileIds,...patch};
  const input=structuredClone({model,p});
  let plan;
  try{
   plan=generate(model,{...p});
  }catch(e){
   if(!refuse||!(e instanceof Error))throw e;
   assert.equal(e.message,rejected,id);
   rows.push({id,input,error:e.message});
   return;
  }
  assert(!refuse,id);
  assert(plan.paths.length>0,id);
  assert.equal(plan.profile2d.targetCircles.length,2,id);
  const expected=Object.fromEntries(Object.entries(plan).filter(([key])=>
   key.startsWith('path')||['modelSize','limits','origin','mesh','profile2d'].includes(key)));
  rows.push({id,input,expected});
 }
 sample('separate',pair(20));
 sample('interior',pair(8),{silhouetteSide:'inside'});
 // Radius 4 mm on both sources. The centerline compensation is 1.004 mm
 // and the reference requires 1.0015 mm from each segment to its neighbor.
 sample('below',pair(10.005499999),{},true);
 sample('boundary',pair(10.0055));
 sample('above',pair(10.005500001));
 sample('crossing',pair(7),{},true);
 sample('tangent',pair(8),{},true);
 sample('nested',drawing([[20,20,10],[20,20,4]]),{},true);
 // The sampled chords do not have a rotation-invariant distance.
 sample('diagonal-below',pair(10.0045,45),{},true);
 sample('diagonal-above',pair(10.005,45));
 sample('oblique-below',pair(10.004,17),{},true);
 sample('oblique-above',pair(10.0045,17));
 sample('y-axis',pair(10.0045,90));
 const close=pair(10.0054,17);
 sample('multiple',close);
 sample('single',close,{profilePassMode:'single'});
 sample('steep',close,{profileRampAngle:34});
 sample('directed',close,{profileDirection:'conventional'});
 sample('continuous',close,{profilePassMode:'continuous',profileRampStep:.8,profileDirection:'climb'});
 sample('tabs',close,{profileTabs:true,profileTabPosition:'count',profileTabCount:3,profileTabHeight:.8,profileTabWidth:1});
 sample('width',close,{profileWidth:.1},true);
 sample('offset',close,{profileOffsetEnabled:true,profileOffset:.1},true);
 sample('allowance',close,{allowance:.1},true);
 return rows;
}
