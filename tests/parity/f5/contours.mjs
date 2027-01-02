// @ts-check
// Complete plans of Desbaste 2D: meshes, CAD floors, outlines and drawings, with polygons, arcs and islands, in layers and
// by pocket. Solids and choices from tests/auto/2d/{contours-2d,pocket-order,contours-silhouette-side}.test.mjs and
// tests/auto/3d/{multi-cavity,roughing-2d-layers}.test.mjs. The active wall clearance and the open ends still wait for F2.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {leadGeometryKey} from '../../../src/cam/leads/options.js';
import {pocket,sloped,terraces} from './area.mjs';

const unsupported='UNSUPPORTED_OPERATION';
const list=value=>ArrayBuffer.isView(value)?Array.from(/** @type {any} */(value)):value;
const arrays=data=>data&&Object.fromEntries(Object.entries(data).map(([key,value])=>[key,list(value)]));

/** Every field that the port returns. `links` only has the counters of the local replay. @param {any} planned */
export function report(planned){
 const fields=['p','modelSize','origin','limits','orientation','contours','mesh','leadMarkers','leadSignature'];
 /** @type {Record<string,any>} */
 const expected={};
 for(const [key,value] of Object.entries(planned))if(fields.includes(key)||key.startsWith('path'))expected[key]=value;
 expected.area=arrays(planned.area);
 if(planned.stockEnvelope)expected.stockEnvelope=arrays(planned.stockEnvelope);
 return expected;
}

const within=(x,y,[a,b,c,d])=>x>a&&x<c&&y>b&&y<d;
// Two floors of their own, one of them with an island, and a third at the height of the first.
export const trio=terraces([0,3,6,9,12,16,20,29,32,36,44,48],[0,3,8,12,17,20],(x,y)=>{
 if(within(x,y,[3,3,12,17]))return within(x,y,[6,8,9,12])?0:-6;
 return within(x,y,[20,3,29,17])?-4:within(x,y,[36,3,44,17])?-6:0;
},-11);
// One opening whose two arms end at different heights, so that a pocket splits on the way down.
export const split=terraces([0,4,14,22,32,36],[0,4,16,20],(x,y)=>
 within(x,y,[4,4,14,16])?-6:within(x,y,[22,4,32,16])?-6:within(x,y,[14,4,22,16])?-2:0,-9);
// A floor that leaves the block through one side, where the cutter may enter from outside.
const step=terraces([0,20,30],[0,16,20],(x,y)=>within(x,y,[0,0,20,16])?-4:0,-9);
const prism=(points,z)=>points.flatMap(([x,y],i)=>{
 const [u,v]=points[(i+1)%points.length];
 const wall=[[x,y,z,u,v,z,u,v,0],[x,y,z,u,v,0,x,y,0]];
 if(!i||i===points.length-1)return wall;
 return [[...points[0],0,x,y,0,u,v,0],[...points[0],z,u,v,z,x,y,z],...wall];
});
export const hexagon={size:[30,26,6],triangles:prism([[7,0],[23,0],[30,13],[23,26],[7,26],[0,13]],-6)};
const circle=Array.from({length:48},(_,i)=>[12+12*Math.cos(i*Math.PI/24),12+12*Math.sin(i*Math.PI/24)].map(v=>Number(v.toFixed(6))));
export const disk={size:[24,24,5],triangles:prism(circle,-5)};

export function drawing(...entities){
 const raw=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',...entities.flatMap(e=>[0,...e]),0,'ENDSEC',0,
  'EOF',''];
 return dxfStockModel(prepareDXFDrawing(readDXF(raw.join('\n')),{unit:'mm',thickness:6,name:'contours.dxf'}));
}
const polygon=points=>['LWPOLYLINE',90,points.length,70,1,...points.flatMap(([x,y,bulge])=>[10,x,20,y,...(bulge?[42,bulge]:[])])];
const round=(x,y,r)=>['CIRCLE',10,x,20,y,40,r];
const shapes={
 triangle:drawing(polygon([[0,0],[26,4],[9,21]])),
 arcs:drawing(polygon([[0,4],[4,0,0],[24,0,1],[24,14],[4,14,.4142135623730951]])),
 notch:drawing(polygon([[0,0],[30,0],[30,20],[18,20],[18,9],[12,9],[12,20],[0,20]])),
 ring:drawing(round(13,13,13),round(13,13,4)),
 frame:drawing(polygon([[0,0],[32,0],[32,22],[0,22]]),round(9,11,3),polygon([[19,7],[26,9],[21,15]])),
 pair:drawing(polygon([[0,0],[16,0],[16,16],[0,16]]),round(34,8,8)),
};

export const base={operation:'contours2d',tool:'flat',diameter:3,flute:12,reach:25,step:1.2,resolution:.5,
 meshMode:'adaptive',meshTolerance:.05,feed:1100,plunge:250,rpm:15000,safe:6,depth:2,allowance:0,
 marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x'};
const layers={contourMultiLayer:true,limitBottomRef:'model-bottom',limitBottomOffset:2};
const vector={...base,areaMode:'dxf-profile',dxfProfileIds:[0],contourDepthMode:'fixed',contourDepth:3.5,contourMultiLayer:true,
 limitBottomRef:'stock-bottom'};
const at=(model,...points)=>({areaMode:'cavity',areaCavities:points.map(([x,y])=>detectCavity(model,{x,y}))});
const facing=(model,x,y)=>({areaMode:'faces',areaFaces:model.triangles.flatMap((t,i)=>{
 const level=t[2]===t[5]&&t[2]===t[8]&&t[2]<0&&t[2]>-model.size[2];
 const [u,v]=[0,1].map(k=>(t[k]+t[k+3]+t[k+6])/3);
 return level&&within(u,v,[x[0],y[0],x[1],y[1]])?[i]:[];
})});
const outside={areaMode:'silhouette',silhouetteSide:'outside',marginX:8,marginY:8,originRef:'stock'};
// An opening is saved at its rim. The floor of a CAD pocket has the same loops at its own height.
const sunk=(selection,...zs)=>({...selection,areaCavities:selection.areaCavities.map((c,i)=>({...c,planeZ:zs[i]}))});
const three=sunk(at(trio,[4,4],[24,10],[40,10]),-6,-4,-6);
const floors=three.areaCavities.map((c,i)=>({...c,matchKey:'floor-'+i}));
const cad=(...ids)=>({areaMode:'cad-pocket',cadPocket:floors[ids[0]],...(ids.length>1?{cadPockets:ids.map(i=>floors[i])}:{})});
const open=at(split,[8,10]);
const bull={tool:'bull',cornerRadius:.5};
const cone={tool:'tapered-flat',taperAngle:5};
const special={shankDiameter:3,step:1};

/** @type {Record<string,[any,Record<string,any>]>} */
export const accepted={
 'island':[pocket,sunk(at(pocket,[6,6]),-6)],
 'island-rim':[pocket,at(pocket,[6,6])],
 'island-fixed':[pocket,{...at(pocket,[6,6]),meshMode:'fixed'}],
 'island-layers':[pocket,{...at(pocket,[6,6]),...layers}],
 'island-cavity':[pocket,{...at(pocket,[6,6]),...layers,contourOrder:'cavity'}],
 'island-allowance':[pocket,{...at(pocket,[6,6]),...layers,allowance:.35,originRef:'stock',originPoint:4,originAxis:'y+'}],
 'island-lower':[pocket,{...at(pocket,[6,6]),contourHeight:'lower',limitBottomRef:'model-bottom',limitBottomOffset:3}],
 'island-previous':[pocket,{...at(pocket,[6,6]),contourPreviousZ:-4,contourPreviousName:'Desbaste 1',allowance:.1}],
 'island-cleared':[pocket,{...at(pocket,[6,6]),...layers,limitTopRef:'model-top',limitTopOffset:-2}],
 'island-coarse':[pocket,{...sunk(at(pocket,[6,6]),-6),resolution:1.5,diameter:2.5,step:2}],
 'inclined':[sloped(),{...at(sloped(),[15,15]),...layers}],
 'inclined-cavity':[sloped(),{...at(sloped(),[15,15]),...layers,contourOrder:'cavity',depth:1.1}],
 'heights':[trio,three],
 'heights-fixed':[trio,{...three,meshMode:'fixed',allowance:.2}],
 'heights-lower':[trio,{...three,contourHeight:'lower',limitBottomRef:'model-bottom',limitBottomOffset:8}],
 'heights-layers':[trio,{...three,...layers,limitBottomOffset:5}],
 'heights-cavity':[trio,{...three,...layers,limitBottomOffset:5,contourOrder:'cavity'}],
 'split-layers':[split,{...open,...layers,limitBottomOffset:3}],
 'split-cavity':[split,{...open,...layers,limitBottomOffset:3,contourOrder:'cavity'}],
 'split-single':[split,{...open,contourOrder:'cavity',limitBottomRef:'model-bottom',limitBottomOffset:3}],
 'cad':[trio,cad(0)],
 'cad-layers':[trio,{...cad(1),contourMultiLayer:true,depth:1.5}],
 'cad-three':[trio,{...cad(2,0,1),contourMultiLayer:true,allowance:.15}],
 'cad-three-single':[trio,{...cad(0,1),contourOrder:'layer'}],
 'face':[pocket,facing(pocket,[4,26],[4,26])],
 'face-other-lists':[pocket,{...facing(pocket,[4,26],[4,26]),areaCavities:null}],
 'face-layers':[pocket,{...facing(pocket,[4,26],[4,26]),...layers,meshMode:'fixed'}],
 'face-cavity':[trio,{...facing(trio,[3,44],[3,17]),...layers,contourOrder:'cavity',limitBottomOffset:5}],
 'silhouette':[pocket,{areaMode:'silhouette',contourMultiLayer:true,limitBottomRef:'model-bottom',limitBottomOffset:5,marginX:2,marginY:2}],
 'hexagon-outside':[hexagon,{...outside,...layers}],
 'hexagon-outside-fixed':[hexagon,{...outside,meshMode:'fixed',contourHeight:'lower',limitBottomRef:'model-bottom'}],
 'hexagon-outside-cavity':[hexagon,{...outside,...layers,contourOrder:'cavity',allowance:.2}],
 'disk-outside':[disk,{...outside,...layers,limitBottomOffset:0}],
 'disk-inside':[disk,{areaMode:'silhouette',contourHeight:'surface',marginX:3,marginY:3}],
 'bull':[pocket,{...at(pocket,[6,6]),...layers,...bull,...special}],
 'bull-cavity':[trio,{...three,...layers,...bull,...special,limitBottomOffset:5,contourOrder:'cavity'}],
 'cone':[pocket,{...at(pocket,[6,6]),...layers,...cone,...special,diameter:2,flute:9}],
 'triangle':[shapes.triangle,vector],
 'triangle-fixed':[shapes.triangle,{...vector,meshMode:'fixed',allowance:.2}],
 'arcs':[shapes.arcs,vector],
 'arcs-fixed':[shapes.arcs,{...vector,meshMode:'fixed',pathControl:'exact'}],
 'arcs-turned':[shapes.arcs,{...vector,allowance:.3,originAxis:'x-',originPoint:8,marginX:3,marginY:3}],
 'notch':[shapes.notch,vector],
 'ring':[shapes.ring,{...vector,dxfPocketIslands:[{id:0,islands:[1]}]}],
 'ring-thick':[shapes.ring,{...vector,dxfPocketIslands:[{id:0,islands:[1]}],allowance:.25,meshTolerance:.2,depth:1}],
 'frame':[shapes.frame,{...vector,dxfPocketIslands:[{id:0,islands:[4,5]}]}],
 'frame-fixed':[shapes.frame,{...vector,meshMode:'fixed',dxfPocketIslands:[{id:0,islands:[4,5]}]}],
 'pair-layer':[shapes.pair,{...vector,dxfProfileIds:[0,4]}],
 'pair-cavity':[shapes.pair,{...vector,dxfProfileIds:[4,0],contourOrder:'cavity'}],
 'pair-returns':[shapes.pair,{...vector,dxfProfileIds:[0,4],contourOrder:'cavity',allowance:.25,depth:.9}],
};

const edge=(x,y,kind='edge',mode='preferred')=>({mode,x,y,kind});
/** @type {Record<string,[string,Record<string,any>,boolean?]>} */
const ends={
 'island-layers':['island-layers',{entry:edge(10,4),in:{length:.8}}],
 'island-cavity':['island-cavity',{entry:edge(26,20),exit:edge(4,20),in:{length:.5,radius:.6,angle:60}}],
 'heights':['heights',{entry:{...edge(3,10),additional:[{x:29,y:10,kind:'edge'},{x:44,y:10,kind:'edge'}]},in:{length:.6}}],
 'outside':['hexagon-outside',{entry:edge(-4,13,'point'),reverse:true,in:{length:1}}],
 'arcs':['arcs',{entry:edge(14,0),in:{length:.7,vertical:.4},reverse:true}],
 'pair':['pair-cavity',{entry:{...edge(8,0),additional:[{x:34,y:0,kind:'edge'}]},in:{radius:.7,angle:90}}],
 'required':['ring',{entry:edge(13,0,'edge','required'),in:{length:.5}},true],
};

const inside=at(pocket,[6,6]);
/** @type {Record<string,[any,Record<string,any>]>} */
export const refused={
 'stock':[pocket,{}],'ball':[pocket,{...inside,tool:'ball'}],'drill':[pocket,{...inside,tool:'drill'}],
 'vbit':[pocket,{...inside,tool:'vbit',vAngle:60,tipDiameter:0}],'thread':[pocket,{...inside,tool:'threadMill'}],
 'roundover':[pocket,{...inside,tool:'roundover',cornerRadius:1}],'bull-step':[pocket,{...inside,...bull,cornerRadius:1.2}],
 'bull-corner':[pocket,{...inside,...bull,cornerRadius:2}],
 'mode':[pocket,{areaMode:'region'}],'empty':[pocket,{areaMode:'cavity',areaCavities:[]}],
 'no-face':[pocket,{areaMode:'faces',areaFaces:[]}],
 'holder-half':[pocket,{...inside,holderDiameter:20}],'holder-text':[pocket,{...inside,holderDiameter:'20',holderLength:30}],
 'shank':[pocket,{...inside,shankDiameter:-1}],'step':[pocket,{...inside,step:2.5}],'tolerance':[pocket,{...inside,meshTolerance:9}],
 'fit':[pocket,{...inside,diameter:12,step:3}],'fit-layers':[pocket,{...inside,...layers,diameter:12,step:3}],
 'fit-cavity':[pocket,{...inside,...layers,diameter:12,step:3,contourOrder:'cavity'}],
 'fit-heights':[trio,{...three,diameter:8.5,step:2}],
 'fit-pockets':[trio,{...three,...layers,limitBottomOffset:5,diameter:10,step:2,contourOrder:'cavity'}],
 'fit-cad':[trio,{...cad(0),diameter:9,step:2}],'fit-cad-layers':[trio,{...cad(0),contourMultiLayer:true,diameter:9,step:2}],
 'fit-cad-three':[trio,{...cad(0,1,2),contourMultiLayer:true,diameter:9,step:2}],
 'cad-none':[trio,{areaMode:'cad-pocket'}],'cad-twice':[trio,{...cad(0),cadPockets:[floors[0],floors[0]]}],
 'cad-first':[trio,{...cad(0),cadPockets:[floors[1],floors[0]]}],
 'cad-high':[trio,{areaMode:'cad-pocket',cadPocket:{...floors[0],planeZ:0}}],
 'uneven':[trio,facing(trio,[3,44],[3,17])],'range':[pocket,{...inside,limitTopRef:'model-top',limitTopOffset:-2,contourHeight:'surface'}],
 'flute':[shapes.ring,{...vector,contourMultiLayer:false,flute:3}],'descent':[pocket,{...inside,...layers,depth:13}],
 'nothing':[pocket,{...inside,...layers,allowance:6,safe:9}],'outside-margin':[pocket,{...outside,marginX:0,marginY:0}],
 'outside-fit':[hexagon,{...outside,marginX:.2,marginY:.2,diameter:8,step:3}],'height':[pocket,{...inside,contourHeight:'middle'}],
 'order':[pocket,{...inside,contourOrder:'depth'}],'safe':[pocket,{...inside,safe:.001}],'moved':[pocket,{areaMode:'cavity',
  areaCavities:[{...inside.areaCavities[0],seed:[1,1]}]}],
 'ambiguous':[shapes.ring,{...vector,dxfProfileIds:[0,1],dxfPocketIslands:[{id:0,islands:[1]}]}],
 'drawing-area':[shapes.ring,{...vector,areaMode:'silhouette'}],
};

// What the next delivery brings. Until then the port has to refuse, never to answer with another path.
const later={
 'wall':[pocket,{...inside,...layers,flute:4}],
 'holder':[pocket,{...inside,...layers,flute:4,holderDiameter:20,holderLength:30}],
 'edge':[step,facing(step,[0,20],[0,16])],
};

const plain=value=>JSON.parse(JSON.stringify(value));
export function cases(){
 const rows=[];
 const seen={arcs:0,residual:0,direct:0,returns:0,local:0,split:0,restored:0};
 function run(id,model,patch,refusal=false){
  const input=plain({model,p:{...base,...patch}});
  let planned;
  try{planned=generate(structuredClone(input.model),structuredClone(input.p));}
  catch(error){
   assert(refusal&&error instanceof Error&&!(error instanceof TypeError),id+': '+error);
   rows.push({id,input,error:error.message});
   return;
  }
  assert(!refusal&&planned.paths.length>0,id+' was expected to fail in the original');
  const {contours,pathArcs,pathDirectLinks,pathRetractHeights,p}=planned;
  assert.equal(contours.wallClearance.active,false,id);
  assert.equal(contours.coverage.remainingCells,0,id);
  seen.arcs+=pathArcs.flat().length;
  seen.residual+=contours.residualPathIndices.length;
  seen.direct+=pathDirectLinks.filter(Boolean).length;
  seen.returns+=contours.optimization.levelReturns?.length??0;
  seen.local+=pathRetractHeights?.some(z=>z<p.safe)?1:0;
  seen.split+=contours.cavities?.length>(p.areaCavities?.length??9)?1:0;
  seen.restored+=contours.coverage.wallSegments>0?1:0;
  rows.push({id,input,expected:report(planned)});
 }
 for(const [name,[model,patch]] of Object.entries(accepted))run('contours-'+name,model,patch);
 for(const [name,[from,leads,refusal]] of Object.entries(ends)){
  const [model,patch]=accepted[from];
  const p={...base,...patch};
  const key=leadGeometryKey(p);
  const entry=leads.entry&&{...leads.entry,id:key};
  run('contours-ends-'+name,model,{...patch,leads:{enabled:true,...leads,...(entry?{entry}:{})}},refusal);
 }
 for(const [name,[model,patch]] of Object.entries(refused))run('contours-reject-'+name,model,patch,true);
 for(const [name,[model,patch]] of Object.entries(later)){
  const input=plain({model,p:{...base,...patch}});
  const planned=generate(structuredClone(input.model),structuredClone(input.p));
  assert(planned.paths.length>0&&planned.contours.wallClearance.active===(name!=='edge'),name);
  rows.push({id:'contours-later-'+name,input,error:unsupported});
 }
 // The original breaks on a single floor saved only in the list, and no path may come out of it here.
 const lone=plain({model:trio,p:{...base,areaMode:'cad-pocket',cadPockets:[floors[0]],limitBottomRef:'model-bottom',limitBottomOffset:8}});
 assert.throws(()=>generate(structuredClone(lone.model),structuredClone(lone.p)),TypeError);
 rows.push({id:'contours-lone-floor',input:lone,error:unsupported});
 for(const [kind,count] of Object.entries(seen))assert(count>0,kind);
 return rows;
}
