// @ts-check
// XYZ only. Compute work coordinates and each path with the frozen JS engine.
import assert from 'node:assert/strict';
import {generate,fromWork,toWork,resolveOrigin} from '../../../src/cam/engine.js';
import {cases} from './holes.mjs';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {DRILL_MAX_HOLES} from '../../../src/cam/2d/drilling.js';
import {matchingHoleCenters} from '../../../src/ui/hole-milling-ui.js';

// Keep the original three source IDs. Add a near duplicate, a different
// diameter, and a complete rim built from two arcs (DXF drillCircle).
function drawing(){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,50,20,0,10,50,20,40,10,0,20,40,
  ...[[10,10],[25,18],[40,30],[10.0003,10]].flatMap(([x,y])=>[0,'CIRCLE',10,x,20,y,40,3.4]),
  0,'CIRCLE',10,12,20,29,40,3.400002,
  ...[0,180].flatMap(start=>[0,'ARC',10,37,20,10,40,3.4,50,start,51,start+180]),
  0,'ENDSEC',0,'EOF',''].join('\n');
 return dxfStockModel(prepareDXFDrawing(readDXF(raw),{name:'bores.dxf',unit:'mm',thickness:12}));
}

const langs=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const ids=['drill-ream','drill-countersink','tap-right','tap-rotated','bore-helical','bore-pilot','thread-iso-M6x1',
 'seat-counterbore','seat-g54','drill-offset','bore-dxf'];
export function scenarios(){
 const source=cases();
 return ids.map((id,i)=>{
  const locale=langs[i%langs.length];
  const request=structuredClone(source.find(r=>r.id==='holes-'+id).input);
  if(id==='bore-dxf'){
   request.model=drawing();
   request.p.pilotDiameter=5;
   request.p.blankConfirmed=true;
  }
  const {p,model,...context}=structuredClone(request);
  const pilot=p.blankConfirmed===true;
  const origin=resolveOrigin(model.size,p);
  const steps=[];
  const add={click:'add-drill-point'};
  steps.push(add,{error:'Informe coordenadas X e Y válidas em G54.'});
  const list=()=>{
   for(const [i,h] of p.drillHoles.entries()){
    const [x,y]=toWork([...h.xy,0],origin);
    const diameter=h.radius?' · Ø'+(h.radius*2).toFixed(3):'';
    steps.push({field:'center-'+i,text:(i+1)+' · X '+x.toFixed(3)+' · Y '+y.toFixed(3)+diameter});
   }
  };
  list();
  const point=toWork([17.125,26.0625,0],origin);
  const xy=fromWork(point.slice(0,2).concat(0),origin).slice(0,2);
  steps.push({key:'drill-x',type:String(point[0])},{key:'drill-y',type:String(point[1])},add);
  p.drillHoles.push({kind:'manual',xy});
  list();
  if(pilot)steps.push({field:'pilot',text:'false'},{click:'pilot'},{field:'pilot',text:'true'});
  steps.push(add,{error:'Há centros de furação repetidos.'});
  if(pilot)steps.push({field:'pilot',text:'true'});
  const run=()=>{
   const result=generate(model,structuredClone(p),undefined,context);
   assert(result.paths.length);
   steps.push({click:'calculate'},{result});
  };
  if(id==='bore-dxf'){
   let error;
   try{run()}catch(e){error=e.message}
   assert(error);
   steps.push({click:'calculate'},{error},{invalidated:true},{click:'remove-3'});
   p.drillHoles.pop();
  }else{
   run();
   steps.push({click:'remove-0'},{invalidated:true});
   p.drillHoles.shift();
  }
  list();
  if(pilot){
   steps.push({field:'pilot',text:'false'});
   if(locale==='pt'){
    const unconfirmed={...p,blankConfirmed:false};
    let error;
    try{generate(model,unconfirmed,undefined,context)}catch(e){error=e.message}
    assert(error);
    steps.push({click:'calculate'},{error},{invalidated:true});
   }
   steps.push({click:'pilot'});
  }
  run();
  if(id==='bore-dxf'){
   // Remove two different centers, keeping the last selected circle first.
   steps.push({click:'remove-0'},{invalidated:true},{click:'remove-0'},{field:'pilot',text:'false'});
   p.drillHoles.splice(0,2);
   list();
   steps.push({click:'pilot'});
   run();
   // Even an unchanged set must revoke confirmation and the prior result.
   for(let repeat=0;repeat<2;repeat++){
    p.drillHoles=matchingHoleCenters(p.drillHoles,'dxf',dxfPaths(model.dxf),DRILL_MAX_HOLES);
    assert.deepEqual(p.drillHoles.map(h=>h.profileId),[6,4,5,9]);
    steps.push({click:'pick-same-holes'},{invalidated:true},{field:'pilot',text:'false'});
    list();
    steps.push({click:'pilot'},{field:'pilot',text:'true'});
    run();
   }
  }
  steps.push({click:'save'});
  return {id,request,locale,steps};
 });
}
