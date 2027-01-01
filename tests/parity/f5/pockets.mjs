// Endpoint oracle for a single closed DXF pocket. The original JS engine
// receives the same imported drawing and parameters as the Rust worker.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';

function stock(entity){
 const drawing=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,...entity,0,'ENDSEC',0,'EOF',''].join('\n'));
 return dxfStockModel(prepareDXFDrawing(drawing,{unit:'mm',thickness:2,name:'pocket.dxf'}));
}
const rectangle=(w,h)=>stock(['LWPOLYLINE',90,4,70,1,10,0,20,0,10,w,20,0,10,w,20,h,10,0,20,h]);
const circle=w=>stock(['CIRCLE',10,0,20,0,40,w/2]);
const contour={operation:'contours2d',tool:'flat',diameter:4,step:1,resolution:.5,top:0,margin:0,safe:5,
 feed:800,plunge:120,rpm:12000,flute:10,reach:20,depth:1,allowance:0,direction:'x',
 areaMode:'dxf-profile',dxfProfileIds:[0],contourDepthMode:'fixed',contourDepth:.5,
 limitBottomRef:'stock-bottom',meshMode:'fixed'};
const adaptive={...contour,operation:'adaptive2d',meshTolerance:.24,contourDepth:.05,adaptive2dRampAngle:8};

export function cases(){
 const rows=[];
 function run(name,model,p,refusal=false){
  const id='pockets-'+name,input={model,p};
  let result;
  try{result=generate(model,p);}
  catch(error){
   if(!refusal)throw error;
   assert(error instanceof Error&&error.message,id);
   rows.push({id,input,error:error.message});
   return;
  }
  assert(!refusal&&result.paths.length>0,id);
  if(p.operation==='adaptive2d'){
   assert.equal(result.adaptive2d.flowCuts,0,id);
   assert(result.pathRampEnds.every(n=>n>=128),id);
   rows.push({id,input,expected:result});
  }else{
   // Replay of remaining stock and local retracts belongs to F6. Compare
   // all generated cuts, direct links, arc flags, layers and coverage now.
   const {paths,pathArcs,pathDirectLinks,modelSize,orientation,origin,limits,contours:{wallClearance,...contours}}=result;
   assert.equal(wallClearance.active,false,id);
   assert.equal(contours.coverage.remainingCells,0,id);
   rows.push({id,input,expected:{paths,pathArcs,pathDirectLinks,modelSize,orientation,origin,limits,p:result.p,contours}});
  }
 }
 for(const w of [5,6,7,8,9,10,11,12,20])run('rectangle-'+w,rectangle(w,10),contour);
 for(const [key,patch] of Object.entries({
  layers:{contourDepth:1.8,contourMultiLayer:true},radial:{allowance:.1},axis:{originAxis:'y+'},
  spacing:{step:.7},stock:{top:.2},mesh:{resolution:.25},
 }))run('rectangle-'+key,rectangle(10,10),{...contour,...patch});
 for(const [key,patch] of Object.entries({
  diameter:{diameter:0},step:{step:4},rpm:{rpm:0},direction:{direction:'z'},flutes:{flutes:0},
  order:{contourOrder:'x'},fixed:{contourDepth:0},limit:{contourDepth:3},flute:{flute:.3},
  empty:{dxfProfileIds:[]},multi:{contourMultiLayer:3},mesh:{meshMode:'bogus'},
  origin:{originAxis:'hi'},safe:{safe:.001},margins:{top:-1},reach:{reach:3},fit:{diameter:10},
  side:{silhouetteSide:'x'},cad:{cadFaces:[]},parallel:{parallelMultiLayer:true},
  hybrid:{adaptiveHybrid:true},strategy:{adaptive2dStrategy:'auto'},
 }))run('rectangle-reject-'+key,rectangle(8,10),{...contour,...patch},true);
 for(const w of [4.3,4.45,4.5,5,5.5,6,6.5,7,7.5])run('circle-'+w,circle(w),adaptive);
 for(const [key,patch] of Object.entries({
  radial:{allowance:.1},layers:{contourDepth:.21,depth:.1},axis:{originAxis:'y+'},
  step:{step:2},refined:{step:.4},center:{originPoint:4},
 }))run('circle-'+key,circle(5),{...adaptive,...patch});
 run('circle-reject-fit',circle(4.25),adaptive,true);
 for(const reach of [.6,undefined]){
  const cut={limitTopRef:'stock-top',limitTopOffset:-.1,contourDepth:.5,allowance:.4,flute:.6,reach};
  for(const [model,p] of [[rectangle(10,10),contour],[circle(5.5),{...adaptive,depth:.5}]]){
   run(p.operation+'-reject-ceiling-'+(reach?'measured':'default'),model,{...p,...cut},true);
  }
 }
 for(const [key,patch] of Object.entries({
  diameter:{diameter:0},radial:{step:2.2},step:{step:.01},ramp:{adaptive2dRampAngle:11},tool:{tool:'ball'},
  depth:{depth:12},tolerance:{meshTolerance:0},limit:{contourDepth:3},
  strategy:{adaptive2dStrategy:'zigzag'},motion:{adaptive2dMotion:'continuous'},
  finish:{adaptive2dFinish:true},reserve:{adaptive2dStrategy:'auto',adaptive2dFinish:true,adaptive2dReserve:1.1},
  engagement:{adaptive2dStrategy:'engagement',step:.04},
  helix:{adaptive2dStrategy:'trochoidal',adaptive2dHelixDiameter:3.3},
 }))run('circle-reject-'+key,circle(5),{...adaptive,...patch},true);
 return rows;
}
