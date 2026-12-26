import {rotateModel} from '../cam/engine.js';
import {createProjectAccess} from './project-access.js';
import {inputFrame} from './input-geometry.js';
import {bindResources,proposedFixtures,requireInput} from './input-resources.js';

const same=(a,b)=>a?.length===b?.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-6);
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_.:-]{1,80}$/.test(id)?id:null;
export function linkedIdentity(source){
 const link=source?.solidcraft;
 if(!link)return null;
 const documentId=safeId(link.documentId),bodyId=safeId(link.bodyId);
 if(!documentId||!bodyId||!Number.isSafeInteger(link.revision)||link.revision<0)return null;
 return {documentId,bodyId,revision:link.revision};
}
function selectFields(fields,summary){
 return Object.fromEntries(fields.map(key=>[key,summary[key]]));
}
export function scopedProject(ports,args,current){
 const summary=createProjectAccess(ports,{caller:'mcp',action:'get_project',grant:({scope})=>scope==='project.summary'?current:null}).summary(args);
 const state=ports.state(args.projectId,args.setupId),link=linkedIdentity(state.source),frame=inputFrame(state);
 const {projectId,setupId,revision}=summary;
 return {projectId,setupId,revision,measurementUnit:'mm',...selectFields(args.fields,{
  model:{size:summary.model.size,triangleCount:summary.model.triangleCount,sourceKind:summary.model.source,
   receivedKind:state.source?.step?'step':summary.model.source==='solidcraft'?'stl':summary.model.source,
   linked:link,translationMM:state.source?.step?.translationMM??null},
  setup:{...summary.setup,rotation:summary.rotation,workOffset:summary.workOffset,origin:frame.origin,modelToSetup:frame.modelToSetup,bounds:frame.bounds},stock:frame.stock,
  fixtures:summary.fixtures.map(({name,...rest})=>rest),resources:{machineId:summary.machine.id??null,postId:summary.postProcessor},
  operations:tree(state.entries),pending:summary.pendingEdits?['APP_BUSY']:[]
 })};
}
function setupValues(setup){
 const keys='margin marginX marginY top bottomMargin originRef originPoint originZ originAxis originX originY originZValue'.split(' ');
 return Object.fromEntries(keys.filter(k=>Number.isFinite(setup[k])||safeId(setup[k])||['x+','y+'].includes(setup[k])).map(k=>[k,setup[k]]));
}
function tree(entries){
 return entries.map(({id,parameters,result,needsAreaReview})=>({id,operation:safeId(parameters?.operation),
  calculated:!!result&&!needsAreaReview,needsAreaReview:!!needsAreaReview}));
}
export function preparationPending(state){
 if(!state.metadata)return ['MODEL_REQUIRED'];
 const {fabrication:f,frame,rotation,catalog}=state;
 const pending=state.metadata.receivedKind==='stl'?['MESH_REVIEW_REQUIRED']:[];
 if(!state.resources)pending.push(catalog?'RESOURCES_REQUIRED':'LOCAL_PROFILE_REQUIRED');
 if(!state.setupEdited||!same(f?.stock.size,frame.stock.size)||!same(rotation,catalog?.rotation))pending.push('STOCK_REQUIRED');
 if(!state.setupEdited||!same(f?.origin.position,frame.origin.position)||f?.origin.axisX!==frame.origin.axisX)pending.push('ORIGIN_REQUIRED');
 if(!state.fixturesEdited||!f?.support||JSON.stringify(catalog.fixtures)!==JSON.stringify(state.fixtures))pending.push('FIXTURE_INCOMPLETE');
 return pending;
}
export function draftSummary(d,fields){
 const s=d.state;
 return {projectId:s.id,setupId:s.setupId,draftId:d.id,draftRevision:s.revision,baseRevision:d.baseRevision,
  measurementUnit:'mm',...selectFields(fields,{
   model:s.metadata&&{...s.metadata,modelRevision:s.modelRevision,size:s.model.size,triangleCount:s.model.triangles.length},
   setup:s.frame&&{...setupValues(s.setup),rotation:s.rotation,workOffset:s.workOffset,modelToSetup:s.frame.modelToSetup,origin:s.frame.origin,bounds:s.frame.bounds},
   stock:s.frame?.stock??null,fixtures:{revision:s.fixtureRevision,frame:'model',items:s.fixtures.map(({name,...row})=>row)},
   resources:s.resources??null,operations:tree(s.entries),pending:preparationPending(s)
  })};
}

export function prepareChange(state,name,args){
 requireInput(state.metadata,'MODEL_REQUIRED');
 if(name==='set_resources')return bindResources(state.catalog,args);
 if(name==='set_fixtures')return {fixtures:proposedFixtures(args.fixtures),fixturesEdited:true,fixtureRevision:state.fixtureRevision+1};
 requireInput(name==='update_setup','INVALID_ARGUMENT');
 const {setup,workOffset,stockSize}=args;
 const model=rotateModel(state.originalModel,args.rotation);
 const frame=inputFrame({model,originalModel:state.originalModel,setup});
 requireInput(same(frame.stock.size,stockSize),'STOCK_REQUIRED');
 return {model,rotation:model.orientation,setup,frame,workOffset,setupEdited:true,fixturesEdited:false};
}
