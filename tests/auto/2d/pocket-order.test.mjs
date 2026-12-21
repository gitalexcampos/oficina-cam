import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {createAssembly,duplicateInstance} from '../../../src/assembly/assembly.js';
import {assemblyCamModel,updateAssemblyParameters} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {stepPocketFloorAt} from '../../../src/importers/step-profiles.js';
import {generate,gcode} from '../../../src/cam/engine.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {detectCavity,cavityOpeningGroups,createCavityGeometry} from '../../../src/cam/3d/cavity.js';

const base={operation:'contours2d',tool:'flat',diameter:4,flute:12,reach:25,step:1.3,resolution:.45,
 meshMode:'adaptive',meshTolerance:.05,feed:1100,plunge:250,rpm:15000,safe:6,depth:1.5,allowance:0,
 marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',originRef:'stock',originPoint:0,
 originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'model-bottom',contourMultiLayer:true};
const encoded=(result,options)=>ncMotionRecords(gcode(result,options).split(/\r?\n/));
function extractTransfers(result,nc=encoded(result)){
 const {start,moves}=nc,travel=[];
 let from=start;
 for(const [mode,...to] of moves){
  if(Math.abs(to[0]-from[0])>400){
   assert.equal(mode,'G0');
   assert.ok(from[2]>0&&to[2]===from[2]);
   travel.push(Math.hypot(to[0]-from[0],to[1]-from[1]));
  }
  from=to;
 }
 const rapids=motionPlan(result).segments.filter(({a,b})=>Math.abs(a[0]-b[0])>400);
 assert.equal(rapids.length,travel.length);
 for(const {a,b,kind} of rapids)assert.ok(kind==='rapid'&&a[2]>0&&a[2]===b[2]);
 return travel;
}
function checkTravel(model,p){
 const legacy=generate(model,p),layer=generate(model,{...p,contourOrder:'layer'}),cavity=generate(model,{...p,contourOrder:'cavity'});
 assert.deepEqual(encoded(layer),encoded(legacy));
 const before=extractTransfers(layer),after=extractTransfers(cavity);
 assert.equal(before.length,4);assert.equal(after.length,1);
 assert.ok(before.reduce((a,b)=>a+b,0)>1900&&after[0]<510);
 assert.deepEqual(cavity.contours.zs,[-1.5,-3,-4.5,-6]);
 assert.equal(cavity.contours.coverage.remainingCells,0);
 assert.equal(cavity.contours.passIndices.length,cavity.paths.length);
 assert.equal(cavity.pathArcs.length,cavity.paths.length);
 assert.equal(cavity.pathDirectLinks.length,cavity.paths.length);
 assert.deepEqual(cavity.contours.sequence.map(s=>s.index),[1,1,1,1,2,2,2,2]);
 for(const {index,z,firstPath,paths} of cavity.contours.sequence){
  assert.equal(cavity.pathDirectLinks[firstPath],null);
  for(const row of cavity.paths.slice(firstPath,firstPath+paths))
   for(const point of row)assert.ok(point[2]===z&&(point[0]<250)===(index===1));
 }
 return cavity;
}
test('DXF: the old order is unchanged while two pockets 500 mm apart need only one transfer by cavity',()=>{
 const raw=[0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,15,20,15,40,10,0,'CIRCLE',10,515,20,15,40,10,0,'ENDSEC',0,'EOF',''].join('\n');
 const drawing=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:6,name:'pockets.dxf'}));
 const ids=dxfPaths(drawing.dxf).map(p=>p.id);
 const p={...base,areaMode:'dxf-profile',dxfProfileIds:ids,contourDepthMode:'fixed',contourDepth:6};
 const result=checkTravel(drawing,p);
 assert.ok(result.pathArcs.some(arcs=>arcs.length));
 for(const [kind,x,y,z] of encoded(result).moves)
  if(kind==='G1'&&z<0)assert.ok(Math.hypot(x-(x<250?10:510),y-10)<8.001);
 const fixtures=[{id:'clamp',name:'Clamp',type:'cylinder',x:260,y:10,z:-6,height:10,diameter:8,clearance:.5}];
 const clamped=generate(drawing,{...p,contourOrder:'cavity',shankDiameter:4,holderDiameter:12,holderLength:20},()=>{},{fixtures});
 assert.equal(clamped.fixtureReport.status,'clear');
 const transfers=motionPlan(clamped).segments.filter(({a,b})=>Math.abs(a[0]-b[0])>400);
 assert.equal(transfers.length,1);
 assert.equal(transfers[0].b[2],base.safe);
 assert.throws(()=>generate(drawing,{...p,contourOrder:'other'}),/Ordem/);
});

// A solid mesh with two 20 mm pockets. The support grid of the second
// pocket must be addressed in the original stock frame, not at x=0.
function meshPlate(left=6,right=left,pitch=500){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 function rectangle(x0,y0,x1,y1,z){
  const corners=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
  quad(...corners);return corners;
 }
 function walls(points,z){
  for(let i=0;i<4;i++){
   const a=points[i],b=points[(i+1)%4];
   quad(a,b,[b[0],b[1],z],[a[0],a[1],z]);
  }
 }
 const width=pitch+30,xs=[0,5,25,pitch+5,pitch+25,width],ys=[0,5,25,30];
 for(let j=1;j<ys.length;j++)for(let i=1;i<xs.length;i++){
  const pocket=j===2&&(i===2||i===4);
  const points=rectangle(xs[i-1],ys[j-1],xs[i],ys[j],pocket?-(i===2?left:right):0);
  if(pocket)walls(points,0);
 }
 const thickness=Math.max(left,right)+2;
 walls(rectangle(0,0,width,30,-thickness),0);
 return {size:[width,30,thickness],triangles};
}

// Issue #8: the projected silhouette is one rectangle, but its cuttable
// region at Z -4 consists of two openings. Check the posted motion too.
for(const areaMode of ['faces','silhouette']){
 test(`STL ${areaMode}: 4 mm stepdowns finish each pocket before the 500 mm transfer in Estlcam`,()=>{
  const model=meshPlate(12);
  const areaFaces=model.triangles.flatMap((t,i)=>t[2]===-12&&t[5]===-12&&t[8]===-12?[i]:[]);
  const p={...base,depth:4,flute:16,areaMode,...(areaMode==='faces'?{areaFaces}:{silhouetteSide:'inside'})};
  const post={postProcessor:'estlcam'};
  const legacy=generate(model,p),layer=generate(model,{...p,contourOrder:'layer'});
  const oldNC=encoded(layer,post);
  assert.deepEqual(oldNC,encoded(legacy,post));
  assert.equal(extractTransfers(layer,oldNC).length,3);
  const result=generate(model,{...p,contourOrder:'cavity'}),nc=encoded(result,post);
  assert.equal(extractTransfers(result,nc).length,1);
  assert.equal(result.contours.coverage.remainingCells,0);
  const batches=[];
  for(const [kind,x,y,z] of nc.moves){
   if(kind!=='G1'||z>=0)continue;
   const center=x<250?15:515;
   assert.ok(Math.abs(x-center)<=8&&Math.abs(y-15)<=8,'tool stays inside its 20 mm pocket');
   if(batches.at(-1)?.center!==center||batches.at(-1).z!==z)batches.push({center,z});
  }
  assert.equal(batches.length,6);
  for(const center of [15,515])
   assert.deepEqual(batches.filter(b=>b.center===center).map(b=>b.z),[-4,-8,-12]);
  const entry={name:'Desbaste 2D',toolNumber:1,parameters:{...p,contourOrder:'cavity'}};
  const reopened=parseProject(serializeProject({name:'Two pockets',originalModel:model,rotation:[0,0,0],
   setup:{},tools:[],draft:entry,operations:[{id:1,...entry}]}));
  const saved=reopened.operations[0].parameters;
  assert.equal(saved.contourOrder,'cavity');
  assert.equal(saved.areaMode,areaMode);
  assert.deepEqual(encoded(generate(reopened.originalModel,saved),post),nc);
 });
}

test('STL silhouette: a shallower pocket stops at its own floor without truncating the deeper one',()=>{
 const model=meshPlate(8,12);
 const p={...base,depth:4,flute:16,areaMode:'silhouette',silhouetteSide:'inside',contourOrder:'cavity'};
 const result=generate(model,p);
 assert.equal(extractTransfers(result).length,1);
 for(const [left,expected] of [[true,[-4,-8]],[false,[-4,-8,-12]]]){
  const levels=result.paths.filter(row=>(row[0][0]<250)===left).map(row=>row[0][2]);
  assert.deepEqual([...new Set(levels)],expected);
 }
});

test('STL silhouette: clear the common top before the two independent pockets appear',()=>{
 const model=meshPlate(12,12,52);
 const p={...base,top:4,depth:4,flute:20,areaMode:'silhouette',silhouetteSide:'inside',contourOrder:'cavity'};
 const result=generate(model,p);
 const split=result.paths.findIndex(row=>row[0][2]<0);
 assert.ok(split>0);
 assert.ok(result.paths.slice(0,split).some(row=>row.some(([x])=>x<25)&&row.some(([x])=>x>57)));
 const pockets=result.paths.slice(split);
 assert.ok(pockets.every(row=>row[0][2]<0),'never return to the shared top after descending');
 const sides=pockets.map(row=>row[0][0]<41);
 assert.equal(sides.filter((s,i)=>i&&s!==sides[i-1]).length,1);
 for(const side of [true,false]){
  const levels=pockets.filter((_,i)=>sides[i]===side).map(row=>row[0][2]);
  assert.deepEqual([...new Set(levels)],[-4,-8,-12]);
 }
});
test('Outside silhouette: keep both strips separate with negative stock coordinates and a rotated work origin',()=>{
 const model={size:[32,20,9],triangles:[[0,0,0,32,0,0,32,20,0],[0,0,0,32,20,0,0,20,0]]};
 const p={...base,marginX:10,marginY:0,depth:4,areaMode:'silhouette',silhouetteSide:'outside',allowance:.3,
  originAxis:'y-',originRef:'custom',originX:7.25,originY:3.5};
 for(const contourOrder of ['cavity','layer']){
  const result=generate(model,{...p,contourOrder});
  const sides=result.paths.map(row=>row[0][0]<0);
  assert.equal(sides.filter((side,i)=>i&&side!==sides[i-1]).length,contourOrder==='cavity'?1:3);
  for(const side of [true,false]){
   const paths=result.paths.filter((_,i)=>sides[i]===side);
   assert.deepEqual([...new Set(paths.map(row=>row[0][2]))],[-4,-8,-8.7]);
   assert.ok(paths.every(row=>row.every(([x,y])=>y>=2&&y<=18&&(side?x>=-8&&x<=-2.3:x>=34.3&&x<=40))));
  }
  assert.equal(result.contours.coverage.remainingCells,0);
  assert.equal(result.pathDirectLinks.length,result.paths.length);
  assert.ok(encoded(result,{postProcessor:'estlcam'}).moves.length>0);
 }
});

test('Projected pockets replay their own stock for short flutes and do not descend through a finished floor',()=>{
 const model=meshPlate(8,12,52);
 const p={...base,areaMode:'silhouette',depth:4,flute:6,shankDiameter:5,contourOrder:'cavity'};
 const result=generate(model,p);
 assert.ok(result.contours.wallClearance.active);
 assert.equal(result.contours.targetZ,-14);
 assert.deepEqual(result.contours.sequence.map(({index,z})=>[index,z]),[[1,-4],[1,-8],[2,-4],[2,-8],[2,-12]]);
 for(const {firstPath,paths,index,z} of result.contours.sequence){
  assert.equal(result.pathDirectLinks[firstPath],null);
  const center=index===1?15:67,r=z<-6?2.5:2;
  for(const row of result.paths.slice(firstPath,firstPath+paths))
   for(const [x,y] of row)assert.ok(Math.max(Math.abs(x-center),Math.abs(y-15))<=10-r);
 }
 assert.equal(result.contours.coverage.remainingCells,0);
 assert.ok(gcode(result,{postProcessor:'estlcam'}).length);
});

test('Roughing links: mesh faces, silhouette, and cavities preserve per-pocket Z order and short-flute clearance',()=>{
 const model=meshPlate(8,12,52);
 const areaFaces=model.triangles.flatMap((t,i)=>[-8,-12].includes(t[2])&&t[2]===t[5]&&t[2]===t[8]?[i]:[]);
 const areaCavities=[15,67].map(x=>detectCavity(model,{x,y:15}));
 for(const selection of [{areaMode:'faces',areaFaces},{areaMode:'silhouette'},{areaMode:'cavity',areaCavities}]){
  const p={...base,...selection,depth:4,flute:6,shankDiameter:5,contourOrder:'cavity'};
  const leads={enabled:true,entry:{mode:'required',kind:'point',x:67,y:15},exit:{mode:'required',kind:'point',x:15,y:14}};
  const r=generate(model,{...p,leads});
  assert.equal(r.contours.wallClearance.active,true);
  assert.equal(r.contours.coverage.remainingCells,0);
  assert.deepEqual(r.contours.sequence.map(s=>[s.index,s.z]),[[1,-4],[1,-8],[2,-4],[2,-8],[2,-12]]);
  for(const {index,z,firstPath,paths} of r.contours.sequence){
   if(index===1)assert.deepEqual(r.paths[firstPath+paths-1].at(-1),[15,14,z]);
   else assert.deepEqual(r.paths[firstPath][0],[67,15,z]);
  }
  assert.ok(encoded(r,{postProcessor:'estlcam'}).moves.some(([kind,x,y])=>kind==='G0'&&x===67&&y===15));
 }
});

test('Roughing links: the selected position follows the second pocket after a common top splits',()=>{
 const model=meshPlate(12,12,52);
 const p={...base,top:4,depth:4,flute:20,areaMode:'silhouette',silhouetteSide:'inside',contourOrder:'cavity'};
 const r=generate(model,{...p,leads:{enabled:true,entry:{mode:'required',kind:'point',x:67,y:15}}});
 assert.deepEqual(r.leadMarkers.filter(m=>m.requested).map(m=>m.actual),[[67,15,0],[67,15,-4],[67,15,-8],[67,15,-12]]);
 assert.equal(r.contours.coverage.remainingCells,0);
});

test('Mesh: preserve exact cavities, floor heights and retract at each batch boundary',()=>{
 const model=meshPlate();
 const areaCavities=[15,515].map(x=>detectCavity(model,{x,y:15}));
 const p={...base,areaMode:'cavity',areaCavities};
 const result=checkTravel(model,p);
 const geometry=createCavityGeometry(model,p);
 for(const row of result.paths)for(const [x,y] of row)assert.ok(geometry.query(x,y).distance>=2);
 const duplicate=generate(model,{...p,areaCavities:[...areaCavities,areaCavities[0]],contourOrder:'cavity'});
 assert.deepEqual(encoded(duplicate),encoded(result));
 const one={...p,areaCavities:areaCavities.slice(0,1)};
 assert.deepEqual(encoded(generate(model,one)),encoded(generate(model,{...one,contourOrder:'cavity'})));
});

test('Connected pockets stay together across a narrow neck, islands and disjoint outlines are independent',()=>{
 const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const region=(points,...holes)=>{
  const axes=[0,1].map(i=>points.map(p=>p[i]));
  return {loops:[points,...holes],bounds:{min:axes.map(a=>Math.min(...a)),max:axes.map(a=>Math.max(...a))}};
 };
 const left=region(rect(0,0,10,10)),right=region(rect(20,0,10,10)),neck=region(rect(9,4,12,2));
 const annulus=region(rect(50,0,25,25),rect(55,5,15,15)),child=region(rect(58,8,9,9));
 const triangle=region([[90,0],[110,0],[90,20]]),other=region([[110,20],[92,20],[110,2]]);
 assert.deepEqual(cavityOpeningGroups([left,right,neck,annulus,child,triangle,other]),[[0,1,2],[3],[4],[5],[6]]);
 const model=meshPlate(),opening={...region([[5,5],[14,5],[14,14],[16,14],[16,5],[25,5],[25,25],[16,25],[16,16],[14,16],[14,25],[5,25]]),
  seed:[9,10],planeZ:0};
 const areaCavities=[opening,detectCavity(model,{x:515,y:15})];
 const result=generate(model,{...base,areaMode:'cavity',areaCavities,contourOrder:'cavity'});
 const geometry=createCavityGeometry(model,{areaCavities});
 const {moves,start}=encoded(result);
 let from=start;
 const sides=new Set();
 for(const [kind,...to] of moves){
  if(kind==='G1'&&from[2]<0&&to[2]<0){
   assert.ok(geometry.segmentClearance(from,to)>1.999,'no feed move crosses the 2 mm neck with a 4 mm mill');
   if(to[0]<30)sides.add(to[0]<15);
  }
  from=to;
 }
 assert.equal(sides.size,2);
 assert.equal(extractTransfers(result).length,1);
});

test('Two STEP instances retain their own original floors and islands, in either machining order',async()=>{
 const occt=await initializeOCCT();
 const bytes=Uint8Array.from(readFileSync(new URL('../../fixtures/adaptive-rounded-island.step',import.meta.url)));
 const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={name:'example.step',format:'step',size:bytes.length,key:'test',lastModified:0,step:encodeSTEPSource(bytes.buffer,translationMM)};
 const [w,d,h]=model.size;
 const layout=duplicateInstance(createAssembly({model,source,size:[2*w+20,d+8,h+2],position:[4,4,2]}),'i1');
 layout.instances[1].position=[w+15,4,0];
 const scene=assemblyCamModel(layout),ids=['i1','i2'],cad=assemblyCAD(layout,scene),catalog=cad.pocketFloors(ids);
 const floors=[[10,10],[80,10]].map(xy=>stepPocketFloorAt(catalog,scene,xy));
 assert.deepEqual(floors.map(f=>[f.planeZ,f.loops.length]),[[-10,2],[-12,2]]);
 const p={...base,assemblyIds:ids,areaMode:'cad-pocket',cadPocket:floors[0],cadPockets:floors,allowance:.4,depth:4,meshTolerance:.1};
 cad.validate(p);
 for(const contourOrder of ['cavity','layer']){
  const data={...p,contourOrder},result=generate(scene,data);
  const entry={name:'Bolsões',toolNumber:1,parameters:data};
  const project={name:'Bolsões STEP',modelName:source.name,originalModel:model,source,assembly:layout,
   setup:{originRef:'stock'},tools:[],draft:entry,operations:[{id:1,...entry}]};
  const reopened=parseProject(serializeProject(project));
  for(const item of [reopened.draft,reopened.operations[0]]){
   assert.equal(item.parameters.contourOrder,contourOrder);
   assert.deepEqual(item.parameters.cadPockets.map(f=>f.matchKey),floors.map(f=>f.matchKey));
   const m=assemblyCamModel(reopened.assembly);
   assemblyCAD(reopened.assembly,m).validate(item.parameters);
   assert.deepEqual(encoded(generate(m,item.parameters)),encoded(result));
  }
  assert.deepEqual(result.p.cadPockets,floors);
  assert.deepEqual(result.p.cadPocket,floors[0]);
  assert.deepEqual(result.contours.cadPocketFloorZs,[-10,-12]);
  assert.deepEqual(result.contours.sequence.map(s=>s.index),contourOrder==='cavity'?[1,1,1,2,2,2]:[1,2,2,1,1,2]);
  assert.equal(result.contours.coverage.remainingCells,0);
  for(const {index,z,firstPath,paths} of result.contours.sequence){
   assert.ok(z>=floors[index-1].planeZ+.4-1e-8);
   assert.equal(result.pathDirectLinks[firstPath],null);
   for(const row of result.paths.slice(firstPath,firstPath+paths))for(const [x,y] of row){
    const dx=x-(index===1?34:105);
    assert.ok(Math.hypot(dx,y-27)>=16.39,'protect the 14 mm island, radius and allowance');
   }
  }
  const moves=encoded(result).moves;
  for(const [mode,x,y,z] of moves)if(mode==='G1'&&z<0){
   const first=x<70;
   assert.ok(z>=(first?-9.6:-11.6)-.00001);
   assert.ok(Math.hypot(x-(first?34:105),y-27)>16.38);
  }
 }
 const singlePass=generate(scene,{...p,contourMultiLayer:false,contourOrder:'cavity'});
 assert.deepEqual(singlePass.contours.sequence.map(s=>s.z),[-9.6,-11.6]);
 const damaged=structuredClone(p);damaged.cadPockets[1].loops[1][0][0]+=.1;
 assert.throws(()=>cad.validate(damaged),/assembly.cadUnavailable/);
 const changed=updateAssemblyParameters(p,layout);
 assert.ok(changed.review&&!changed.param.cadPocket&&!changed.param.cadPockets);
 assert.throws(()=>generate(scene,{...p,assemblyIds:['i1']}),/assembly.wrongArea/);
 assert.throws(()=>generate(scene,{...p,cadPockets:[floors[0],floors[0]]}),/STEP/);
});
