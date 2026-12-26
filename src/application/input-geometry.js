import {readSTLSource,resolveOrigin,toWork} from '../cam/engine.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../importers/model-import.js';
import {stepSelectionBody,stepScaleToMm,stepVerticesMatch,stepHolesForModel,stepPocketFloorsForModel} from '../importers/step-profiles.js';
import {setupRotationPoint,setupRotationTransform} from '../projects/setup-update.js';
import {stockBottom,stockMargins} from '../geometry/stock.js';
import {createNativeSelectionService} from './selection-service.js';
import {requireInput} from './input-resources.js';

// A diagnostic, not a proof of machinability. Count incident faces and their
// directions on each welded edge. No edge or triangle indices leave the host.
function meshQuality(model,removed=0){
 const vertices=new Map(),edges=new Map();
 let degenerate=removed,volume=0;
 for(const triangle of model.triangles){
  const a=triangle.slice(0,3),b=triangle.slice(3,6),c=triangle.slice(6,9);
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  if(Math.hypot(...normal)<=1e-12){degenerate++;continue;}
  volume+=a.reduce((sum,x,i)=>sum+x*normal[i],0)/6;
  const ids=[a,b,c].map(point=>{
   const key=point.map(x=>Math.round(x*1e6)).join(',');
   if(!vertices.has(key))vertices.set(key,vertices.size);
   return vertices.get(key);
  });
  for(const [i,x] of ids.entries()){
   const y=ids[(i+1)%3],key=Math.min(x,y)*1000000+Math.max(x,y);
   const edge=edges.get(key)??{count:0,balance:0};
   edge.count++;edge.balance+=x<y?1:-1;edges.set(key,edge);
  }
 }
 let openEdges=0,nonManifold=0,reversedEdges=0;
 for(const {count,balance} of edges.values()){
  if(count===1)openEdges++;
  else if(count!==2)nonManifold++;
  else if(balance!==0)reversedEdges++;
 }
 return {openEdges,nonManifold,reversedEdges,degenerate,orientation:volume>0?'outward':volume<0?'inward':'unknown',
  closed:!openEdges&&!nonManifold&&!reversedEdges&&!degenerate&&volume>0};
}

export function importedGeometry({buffer,mesh,format,unit,linked,modelId,bodyId}){
 let source,originalModel,translationMM,removed=0;
 if(linked){
  ({source,originalModel}=linked);
  requireInput((source.step?'step':'stl')===format&&source.solidcraft.bodyId===bodyId,'UNSUPPORTED_BODY','bodyId');
  translationMM=source.step?.translationMM??null;
 }else{
  source={key:modelId,name:'model.'+format,lastModified:0,size:buffer.byteLength};
  if(format==='step'){
   const converted=convertCADMesh(mesh,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
   originalModel=converted.model;translationMM=converted.translationMM;
   removed=mesh.meshes[0].index.array.length/3-originalModel.triangles.length;
   source.format='step';source.step=encodeSTEPSource(buffer,translationMM);
  }else{
   const raw=readSTLSource(buffer),scale=unit==='in'?25.4:1;
   originalModel=raw.asMillimeters(scale);translationMM=raw.translation.map(x=>x*scale);
  }
 }
 const quality=meshQuality(originalModel,removed);
 let sourceUnit=unit,scaleToMm=unit==='in'?25.4:1;
 if(format==='step'){
  const body=stepSelectionBody(source.step);
  requireInput(body&&/^#\d{1,18}$/.test(body)&&(linked||!bodyId||bodyId===body),'UNSUPPORTED_BODY','bodyId');
  bodyId??=body;
  scaleToMm=stepScaleToMm(source.step);
  sourceUnit=new Map([[1,'mm'],[10,'cm'],[1000,'m'],[25.4,'in']]).get(scaleToMm);
  requireInput(sourceUnit&&stepVerticesMatch(source.step,originalModel),'SCALE_MISMATCH','unit');
  requireInput(quality.closed&&originalModel.cadFaceRanges?.length,'UNSUPPORTED_TOPOLOGY','model');
 }
 const sourceToModel=translationMM&&[...translationMM.map((x,i)=>[i===0?scaleToMm:0,i===1?scaleToMm:0,i===2?scaleToMm:0,x]),[0,0,0,1]];
 const metadata={modelId,sourceToModel,sourceKind:linked?'solidcraft':format,receivedKind:format,sourceUnit,scaleToMm,bodyId:bodyId??null,
  translationMM,quality,alerts:format==='stl'?['MESH_REVIEW_REQUIRED',...(!quality.closed?['OPEN_OR_INVALID_MESH']:[])]:[]};
 if(linked){
  const {documentId,revision}=source.solidcraft;
  metadata.documentId=documentId;metadata.sourceRevision=revision;
 }
 return {source,originalModel,metadata};
}

export function inputFrame({originalModel,model,setup}){
 const transform=setupRotationTransform(originalModel,model);
 requireInput(transform,'UNSUPPORTED_SETUP','rotation');
 const {size}=model,origin=resolveOrigin(size,setup),[mx,my]=stockMargins(setup),bottom=stockBottom(size,setup);
 const work=xyz=>toWork(setupRotationPoint(transform,xyz),origin);
 const shift=work([0,0,0]),columns=[[1,0,0],[0,1,0],[0,0,1]].map(work);
 const modelToSetup=shift.map((x,i)=>[...columns.map(col=>col[i]-x),x]);
 modelToSetup.push([0,0,0,1]);
 const limits=(a,b)=>{
  const points=[toWork(a,origin),toWork(b,origin)];
  return {min:a.map((_,i)=>Math.min(points[0][i],points[1][i])),max:a.map((_,i)=>Math.max(points[0][i],points[1][i]))};
 };
 const [w,d,z]=size;
 return {origin:{position:origin.position,axisX:origin.axisX},modelToSetup,bounds:limits([0,0,-z],[w,d,0]),
  stock:{size:[w+2*mx,d+2*my,setup.top-bottom],bounds:limits([-mx,-my,bottom],[w+mx,d+my,setup.top])}};
}

const strategies=['contours2d','drill'];
function selections(state,authorize){
 return createNativeSelectionService({state:()=>state,channel:'mcp',mode:'xyz',authorize},
  {projectId:state.id,setupId:state.setupId,expectedRevision:state.revision});
}
export function inspectGeometry(state){
 if(!state.source.step)return {features:[{kind:'mesh',evidence:'tessellation',quality:state.metadata.quality,
  uncertainty:'FIT_NOT_ESTABLISHED',selectionRef:null}],pending:['MESH_REVIEW_REQUIRED']};
 const service=selections(state,()=>true),features=[];
 const {source,originalModel,model}=state;
 const candidates=[stepPocketFloorsForModel(source,originalModel,model).length,stepHolesForModel(source,originalModel,model).length];
 let incomplete=false;
 for(const [i,strategy] of strategies.entries()){
  const rows=service.inspect(strategy,1);
  if(rows.length!==candidates[i])incomplete=true;
  for(const parameters of rows){
   const {depth,area,diameter,faces}=parameters;
   requireInput(faces.length>0&&faces.length<=32&&faces.every(id=>/^#\d{1,18}$/.test(id)),'UNSUPPORTED_TOPOLOGY');
   const nominalVolumeMm3=depth*(i?Math.PI*(diameter/2)**2:area);
   requireInput(Number.isFinite(nominalVolumeMm3)&&nominalVolumeMm3>0,'UNSUPPORTED_TOPOLOGY');
   features.push({kind:i?'through-hole':'pocket',strategy,parameters,access:'+Z',normal:[0,0,1],
    target:{kind:i?'cylinder':'rounded-pocket',nominalVolumeMm3},
    evidence:i?'STEP_CYLINDER_THROUGH':'STEP_CLOSED_POCKET',uncertainty:'DESIGN_TOLERANCE_UNKNOWN'});
  }
 }
 requireInput(features.length<=1000,'UNSUPPORTED_TOPOLOGY','model');
 const pending=incomplete||!features.length?['GEOMETRY_REVIEW_REQUIRED']:state.pending;
 return {features,pending};
}

// Recreate the native registry on the host only when I2 resolves a proposal.
// A worker summary is never itself executable geometry or a tool approval.
export function resolveInputSelection(state,analysis,strategy,request,authorize){
 requireInput(!analysis.pending.length&&authorize(),'GEOMETRY_REVIEW_REQUIRED','model');
 const service=selections(state,authorize),native=service.list(strategy,1);
 const rows=analysis.features.filter(row=>row.strategy===strategy);
 const refs=request.selectionRefs.map(ref=>{
  const index=rows.findIndex(row=>row.selectionRef===ref);
  requireInput(index>=0&&native[index],'INVALID_SELECTION','selectionRefs');
  const {selectionRef,...parameters}=native[index];
  requireInput(JSON.stringify(parameters)===JSON.stringify(rows[index].parameters),'REVISION_CONFLICT','model');
  return selectionRef;
 });
 return service.resolve(strategy,1,{...request,selectionRefs:refs});
}
