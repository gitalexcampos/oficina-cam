import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {outsideRoughingArea} from '../../../src/ui/geometry-feedback.js';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {cadFaceIdAt,cadFaceSelection,cadFaceOutline,createCADFaceGeometry,isCADFaceAvailable} from '../../../src/geometry/selection-geometry.js';
import {generate,gcode,rotateModel} from '../../../src/cam/engine.js';
import {stepParallelJob} from '../../../src/importers/step-profiles.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const occt=await initializeOCCT();
const readerOptions={linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25};
const base={tool:'flat',diameter:2,flute:12,reach:70,step:.8,resolution:.32,meshMode:'adaptive',meshTolerance:.12,feed:800,plunge:120,rpm:12000,safe:6,depth:1.1,allowance:.2,marginX:0,marginY:0,top:.6,direction:'x',areaMode:'faces',areaFaces:[],adaptiveLoad:.8,adaptiveFineStep:0,adaptiveHelixDiameter:.7,adaptiveRampAngle:3,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'stock-top',limitBottomOffset:-2.5};
const text=fs.readFileSync(new URL('../../../src/app/app.js',import.meta.url),'utf8');
const pickingFunctions=text.slice(text.indexOf('function visibleMeshHitAt('),text.indexOf('function parallelCADJob('));

function openSTEP(file){
 const bytes=Uint8Array.from(fs.readFileSync(file));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,readerOptions),{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={name:'Model.step',format:'step',key:'cad-selection-test',size:bytes.length,lastModified:0,step:encodeSTEPSource(bytes.buffer,translationMM)};
 return {model,source};
}

function checkViewPicking(model,source,operation){
 let statusText='';
 // An orthographic camera pitched off the top. Equal screen positions pick
 // the frontmost triangle through the real application hit test.
 let side=1;
 const faceProjection=([x,y,z])=>[x+.35*y,side*.7*y-z,.35*x-y-side*.7*z];
 const ctx=vm.createContext({model,projectSource:source,operation,faceProjection,cadSelectedIds:[],selectedFaces:new Set(),parallelCADSelection:null,
  outsideRoughingArea,cadFaceIdAt,cadFaceSelection,invalidate(){},status(message){statusText=message;},draftNeedsAreaReview:false,
  curvedFace(){assert.fail('CAD selection must use B-rep membership');}});
 vm.runInContext(pickingFunctions,ctx);
 const seen=new Map();
 // The through-hole plate has only one eligible planar face per side. Turn it over for the second pick.
 for(const orientation of [1,-1]){
  side=orientation;
  for(const {first,last} of model.cadFaceRanges){
   const t=model.triangles[(first+last)>>1],v=[0,1,2].map(i=>(t[i]+t[i+3]+t[i+6])/3),[x,y]=faceProjection(v);
   const hit=ctx.visibleMeshHitAt(x,y),id=hit&&cadFaceIdAt(model,hit.index);
   if(id&&!seen.has(id)&&!outsideRoughingArea(model,id,operation))seen.set(id,{x,y,side});
   if(seen.size===2)break;
  }
  if(seen.size===2)break;
 }
 assert.equal(seen.size,2);
 for(const [id,point] of seen){
  side=point.side;ctx.pickFaceAt(point.x,point.y);
  assert.equal(ctx.cadSelectedIds.at(-1),id);
 }
 assert.equal(ctx.cadSelectedIds.length,2);
 const first=seen.values().next().value;side=first.side;ctx.pickFaceAt(first.x,first.y);
 assert.equal(ctx.cadSelectedIds.length,1);
 assert.match(statusText,/retirada/);
 const vertical=model.cadFaceRanges.find(({id})=>cadFaceSelection(model,[id]).zeroAreaIds.length);
 if(vertical){
  ctx.pickMappedCADFace({index:vertical.first});
  if(operation==='adaptive3d'){
   assert.ok(!ctx.cadSelectedIds.includes(vertical.id));
   assert.match(statusText,/não forma área/);
  }else{
   assert.ok(ctx.cadSelectedIds.includes(vertical.id));
   assert.match(statusText,/sem área/);
  }
 }
}

function exercise(file,realModel=false){
 const {model,source}=openSTEP(file);
 assert.ok(model.cadFaceRanges.length>1);
 for(const operation of ['parallel','adaptive3d'])checkViewPicking(model,source,operation);
 const ranking=model.cadFaceRanges.map(range=>{
  const outline=cadFaceOutline(model,[range.id],base.top);
  const area=outline.bounds?(outline.bounds.max[0]-outline.bounds.min[0])*(outline.bounds.max[1]-outline.bounds.min[1]):0;
  return {id:range.id,area};
 }).sort((a,b)=>b.area-a.area);
 const cadFaces=realModel?[10,22].map(i=>model.cadFaceRanges[i].id):[ranking[0].id];
 assert.ok(cadFaceOutline(model,cadFaces,base.top).edges.every(segment=>segment.every(point=>point[2]===base.top)));
 assert.deepEqual(cadFaceSelection(model,cadFaces).projectedIds,cadFaces);
 const parallel={...base,operation:'parallel',tool:'ball',cadFaces,limitBottomRef:'model-bottom',limitBottomOffset:0};
 const adaptive={...base,operation:'adaptive3d',cadFaces,...(realModel?{}:{top:1.8,limitBottomOffset:-1.2})};
 const reloaded=parseProject(serializeProject({name:'CAD selection',modelName:source.name,originalModel:model,rotation:[0,0,0],source,setup:{},draft:{parameters:parallel,toolNumber:1},operations:[{id:1,name:'Rough',toolNumber:1,parameters:adaptive}],tools:[]}));
 assert.deepEqual(reloaded.draft.parameters.cadFaces,cadFaces);
 assert.deepEqual(reloaded.operations[0].parameters.cadFaces,cadFaces);
 const tilted=rotateModel(reloaded.originalModel,[24,31,27]);
 assert.deepEqual(rotateOperationRegions(reloaded.originalModel,tilted,reloaded.draft.parameters).parameters.cadFaces,cadFaces);
 assert.ok(cadFaceOutline(tilted,cadFaces,4).edges.length);
 const present=model.cadFaceRanges.find(face=>face.id===cadFaces[0]);
 const ambiguous={...model,cadFaceRanges:[...model.cadFaceRanges,{first:model.triangles.length-1,last:model.triangles.length-1,id:present.id}]};
 assert.equal(isCADFaceAvailable(ambiguous,present.id),false);
 assert.equal(cadFaceIdAt(ambiguous,present.first),null);
 assert.equal(rotateOperationRegions(model,ambiguous,parallel).needsAreaReview,true);
 const geometry=createCADFaceGeometry(reloaded.originalModel,cadFaces);
 for(const parameters of [reloaded.draft.parameters,reloaded.operations[0].parameters]){
  const job=parameters.operation==='parallel'?{parallelCAD:stepParallelJob(source,model,reloaded.originalModel)}:{};
  const result=generate(reloaded.originalModel,parameters,undefined,job);
  assert.equal(result.area.cad,true);
  const cuts=motionPlan(result).segments.filter(move=>move.kind==='cut'&&Math.hypot(move.b[0]-move.a[0],move.b[1]-move.a[1])>1e-8);
  assert.ok(cuts.length);
  for(const move of cuts)assert.ok(geometry.segmentClearance(move.a,move.b)>parameters.diameter/2-.002);
  assert.match(gcode(result),/G1/);
  console.log(parameters.operation+': '+cuts.length+' movements within the projected CAD boundaries' +(realModel?' (attached STEP)':''));
 }
 const vertical=model.cadFaceRanges.find(({id})=>cadFaceSelection(model,[id]).zeroAreaIds.length);
 if(vertical)assert.throws(()=>generate(model,{...parallel,cadFaces:[vertical.id]}),/não formam uma área/);
}
exercise(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
if(process.argv[2])exercise(process.argv[2],true);
console.log('PASS: off-top shared CAD picking, multi-selection, XY-degenerate feedback, boundary projection, rotation, project round-trip and two operation planners.');
