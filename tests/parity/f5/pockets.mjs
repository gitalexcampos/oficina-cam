// Endpoint oracle for a single closed DXF pocket. The original JS engine
// receives the same imported drawing and parameters as the Rust worker.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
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

/** contours-2d.js: height of one pass on a mesh, against the probe of the port. */
function heights(rows){
 const flat=(x,y,w,h,z)=>[[x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]];
 const plate={size:[40,30,10],triangles:[...flat(0,0,40,30,-10),...flat(10,8,20,14,-4)]};
 const wall=(a,b,z,Z)=>[[...a,z,...b,z,...b,Z],[...a,z,...b,Z,...a,Z]];
 const ring=(x,y,X,Y)=>[[x,y],[X,y],[X,Y],[x,Y]];
 const sides=(points,z,Z)=>points.flatMap((a,i)=>wall(a,points[(i+1)%4],z,Z));
 const top=[...flat(0,0,40,8,0),...flat(0,22,40,8,0),...flat(0,8,10,14,0),...flat(30,8,10,14,0)];
 const box={size:[40,30,10],triangles:[...flat(0,0,40,30,-10),...top,...flat(10,8,20,14,-6),
  ...sides(ring(0,0,40,30),-10,0),...sides(ring(10,8,30,22),-6,0)]};
 const opening=detectCavity(box,{x:20,y:15});
 const common={...contour,diameter:4,step:3,flute:20,reach:30,top:1,safe:10,margin:8,meshMode:'adaptive',meshTolerance:.05,
  areaMode:'silhouette',dxfProfileIds:undefined,contourDepthMode:undefined,contourDepth:undefined,limitBottomRef:'model-bottom',
  originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567};
 const cavity={areaMode:'cavity',areaCavities:[opening]};
 const faces={areaMode:'faces',areaFaces:[2,3]};
 const fine={originZValue:.45673};
 const list={
  default:[plate,{}],lower:[plate,{contourHeight:'lower'}],allowance:[plate,{contourHeight:'lower',allowance:.1234}],
  surface:[plate,{contourHeight:'surface'}],
  previous:[plate,{contourPreviousZ:-4,contourPreviousName:'Desbaste anterior'}],
  named:[plate,{contourHeight:'previous',contourPreviousZ:-4.00049,allowance:.25}],
  below:[plate,{contourPreviousZ:-100}],above:[plate,{contourPreviousZ:100}],
  ignored:[plate,{contourHeight:'lower',contourPreviousZ:-4}],text:[plate,{contourPreviousZ:'-4'}],
  faces:[plate,{...faces,contourHeight:'surface'}],fallback:[plate,faces],'faces-previous':[plate,{...faces,contourPreviousZ:-4}],
  cavity:[box,{...cavity,contourHeight:'surface'}],tie:[box,{...cavity,...fine,limitTopRef:'model-top',contourHeight:'surface'}],
  'cavity-previous':[box,{...cavity,contourPreviousZ:-5.5}],
  unknown:[plate,{contourHeight:'middle'}],uneven:[plate,{...faces,areaFaces:[0,2]}],
  high:[plate,{limitTopRef:'model-top',limitTopOffset:-2,contourHeight:'surface'}],
  over:[box,{...cavity,limitTopRef:'model-top',contourHeight:'surface',allowance:.1}],
 };
 const messages=/^(Escolha a referência de altura|Altura automática exige|A altura do acabamento)/;
 for(const [name,[model,patch]] of Object.entries(list)){
  const p=JSON.parse(JSON.stringify({...common,...patch}));
  const id='pockets-level-'+name;
  const input={model,p,probe:'height',cavityZ:p.areaCavities?.[0].planeZ};
  try{
   const {origin,limits,contours:{z,heightSource}}=generate(model,{...p});
   rows.push({id,input,expected:{z,heightSource,origin,limits}});
  }catch(error){
   assert(error instanceof Error&&messages.test(error.message),id+': '+error);
   rows.push({id,input,error:error.message});
  }
 }
 assert.equal(rows.filter(r=>r.id.startsWith('pockets-level-')&&'error' in r).length,4);
}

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
   // Compare all generated cuts, direct links, local heights, arc flags,
   // layers and coverage. An undefined field must not exist in the Rust reply.
   const {paths,pathArcs,modelSize,orientation,origin,limits,contours:{wallClearance,...contours}}=result;
   const {pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks}=result;
   const links={pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks};
   assert.equal(wallClearance.active,false,id);
   assert.equal(contours.coverage.remainingCells,0,id);
   rows.push({id,input,expected:{...links,paths,pathArcs,modelSize,orientation,origin,limits,p:result.p,contours}});
  }
 }
 for(const w of [5,6,7,8,9,10,11,12,20])run('rectangle-'+w,rectangle(w,10),contour);
 for(const [key,patch] of Object.entries({
  layers:{contourDepth:1.8,contourMultiLayer:true},radial:{allowance:.1},axis:{originAxis:'y+'},
  spacing:{step:.7},stock:{top:.2},mesh:{resolution:.25},
 }))run('rectangle-'+key,rectangle(10,10),{...contour,...patch});
 // contour-transfer-proof.js: with and without allowance, tolerance, shank
 // and margin, so that a return at the cutting feed, a lower height and the
 // plain local replay all appear.
 const passes={contourMultiLayer:true,contourDepth:1.8};
 const kinds=new Set();
 const narrow={diameter:2,step:.88,resolution:.46,margin:2,safe:3.63,depth:.53,contourDepth:.73,meshTolerance:.05};
 for(const [w,h,list] of [[9,9],[14,8],[22,12],[20,5,{air:narrow,shallow:{...narrow,allowance:.05}}]])for(const [key,patch] of Object.entries(list??{
  size:{},skim:{allowance:.2},coarse:{allowance:.2,meshTolerance:.2},shank:{allowance:.2,shankDiameter:3,flute:3,reach:12},
  blank:{allowance:.2,top:.4,margin:2},turned:{allowance:.2,originAxis:'y-',originPoint:5},wide:{allowance:.3,step:2.4,depth:.6},
 })){
  run(['transfer',w,h,key].join('-'),rectangle(w,h),{...contour,...passes,...patch});
  const {contours:{optimization},pathEntryHeights}=rows.at(-1).expected;
  kinds.add(optimization.levelReturns?.length?'return':optimization.levelReturns?'height':'plain');
  assert(pathEntryHeights.length>0,w+key);
 }
 assert.equal(kinds.size,3,[...kinds].join());
 for(const shankDiameter of ['',null,2000])run('shank-'+shankDiameter,rectangle(10,10),{...contour,shankDiameter});
 for(const shankDiameter of [0,-3,'3',true,2001])run('shank-reject-'+shankDiameter,rectangle(10,10),{...contour,shankDiameter},true);
 // A drawing sets its own levels: these two options have no effect on it.
 for(const [key,patch] of Object.entries({
  surface:{contourHeight:'surface'},lower:{contourHeight:'lower'},previous:{contourHeight:'previous',contourPreviousZ:-.7},
  'previous-z':{contourPreviousZ:5},unknown:{contourHeight:'middle'},
 })){
  run('height-'+key,rectangle(10,10),{...contour,...patch});
  const {p:echoed,...row}=rows.at(-1).expected;
  const {p:plain,...same}=rows.find(r=>r.id==='pockets-rectangle-10').expected;
  assert.deepEqual(row,same,key);
 }
 heights(rows);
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
