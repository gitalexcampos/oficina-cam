import {nativeOperationDescriptor} from './operation-registry.js';
import {resolveInputSelection} from './input-geometry.js';
import {preparationPending} from './input-setup.js';
import {requireInput} from './input-resources.js';
import {createProjectDraft} from './project-draft.js';
import {plateFeatures} from './plate-target.js';
import {publishEvidence} from './plate-evidence.js';
import {compareDrilling,trialEvidence} from './plate-comparison.js';
import {createProgram,prepareMachiningContext,requiresToolChange} from '../postprocessors/program.js';
import {machineHolderResultMatches,withMachineHolder} from '../machines/machine-tool.js';
import {serializeProject} from '../projects/project.js';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<1e-5;
const at=(a,b)=>a?.length===b.length&&b.every((v,i)=>near(a[i],v));
const order=['contours2d','drill'];
const risks=['MACHINE_TRAVEL','SPINDLE_RANGE','TOOL_CHANGE','FIXTURE_REVIEW','SIMULATION_REQUIRED','NO_NC_RELEASE'];

// Qualification is deliberately narrower than the native selection service.
// Dimensions are in setup coordinates. No topology IDs, filenames, tool IDs
// or executable contours are inferred from this specification.
function qualifyPlate(state,analysis){
 const {frame,metadata,resources,fabrication,rotation,setup}=state;
 requireInput(analysis&&!analysis.pending.length&&!preparationPending(state).length,'ANALYSIS_REQUIRED');
 requireInput(metadata.receivedKind==='step'&&metadata.quality?.closed&&at(rotation,[0,0,0])&&
  state.workOffset==='G54'&&frame.origin.axisX==='x+'&&at(frame.origin.position,[0,0,0])&&
  at(frame.stock.size,[80,50,10])&&at(state.model.size,frame.stock.size)&&
  [setup.marginX,setup.marginY,setup.top,setup.bottomMargin].every(x=>x===0),'UNSUPPORTED_SETUP');
 requireInput(resources.materialId==='6061-T6'&&resources.postId==='mach3'&&fabrication.tools.length===2&&
  fabrication.presets.length===2&&!state.fixtures.length,'RESOURCE_MISMATCH');
 const features=analysis.features,refs=features.map(f=>f.selectionRef);
 requireInput(features.length===5&&refs.every(Boolean)&&new Set(refs).size===5&&features.every(f=>
  f.status==='identified'&&f.access==='+Z'&&f.sourceRef.modelId===metadata.modelId&&f.sourceRef.bodyId===metadata.bodyId&&
  f.sourceRef.setupId===state.setupId&&f.sourceRef.modelRevision===state.modelRevision),'INVALID_SELECTION');
 requireInput(plateFeatures(features),'UNSUPPORTED_GEOMETRY');
}

function schema(state,{operation,featureId,toolId,catalogVersion}){
 const {analysis,catalog,fabrication}=state;
 qualifyPlate(state,analysis);
 requireInput(catalogVersion===catalog.version,'RESOURCE_MISMATCH');
 const feature=analysis.features.find(row=>row.featureId===featureId);
 requireInput(feature?.strategy===operation,'INVALID_SELECTION');
 const descriptor=nativeOperationDescriptor(operation,1),tool=fabrication.tools.find(t=>t.id===toolId);
 const presets=fabrication.presets.filter(p=>p.toolId===toolId&&p.operation===operation);
 const count=operation==='drill'?4:1;
 requireInput(descriptor.tools.includes(tool?.tool)&&near(tool.diameter,count===1?6:5)&&presets.length===1,'TOOL_MISMATCH');
 return {operation,featureId,toolId,catalogVersion,schemaVersion:descriptor.schemaVersion,units:descriptor.units,
  selectionCount:count,areaMode:descriptor.areaMode,assemblyId:tool.assemblyId,presetIds:presets.map(p=>p.id),
  parameters:{...descriptor.parameters,properties:{...descriptor.parameters.properties,
   selectionRefs:{...descriptor.parameters.properties.selectionRefs,minItems:count,maxItems:count}}},protectedFields:['geometry','setup','tool','preset','limits'],maxFeed:state.machine.maxFeed,
  prerequisites:['STEP','G54','+Z','MEASURED_ASSEMBLY','CONFIRMED_SUPPORT'],order};
}

function resolveRows(state,analysis,request,valid){
 qualifyPlate(state,analysis);
 const {operations,catalogVersion}=request;
 requireInput(catalogVersion===state.catalog.version,'RESOURCE_MISMATCH');
 requireInput(same(operations.map(row=>row.operation),order),'INVALID_SEQUENCE');
 const refs=operations.flatMap(row=>row.selectionRefs);
 requireInput(refs.length===5&&new Set(refs).size===5&&analysis.features.every(f=>refs.includes(f.selectionRef)),'INVALID_SELECTION');
 const rows=operations.map(({operation,...selection},i)=>{
  const {toolId,presetId,selectionRefs}=selection;
  const featureId=analysis.features.find(f=>f.selectionRef===selectionRefs[0])?.featureId;
  const spec=schema(state,{operation,featureId,toolId,catalogVersion});
  requireInput(spec.presetIds.includes(presetId),'PRESET_REQUIRED');
  requireInput(selectionRefs.length===spec.selectionCount,'INVALID_SELECTION');
  const row=resolveInputSelection(state,analysis,operation,selection,valid);
  const p=row.parameters;
  requireInput(p.feed<=state.machine.maxFeed&&(p.plunge??0)<=state.machine.maxFeed,'RESOURCE_MISMATCH');
  if(i===0){
   const loops=p.cadPocket.loops;
   requireInput(loops.length===1&&loops[0].every(([x,y])=>near(Math.hypot(Math.max(0,Math.abs(x-40)-16),Math.max(0,Math.abs(y-25)-6)),6)),
    'UNSUPPORTED_GEOMETRY');
  }
  return {...row,id:i+1,name:i?'Through holes':'Pocket',selected:true};
 });
 requireInput(requiresToolChange(...rows)&&rows[0].toolNumber!==rows[1].toolNumber,'TOOL_MISMATCH');
 return rows;
}

function documentFor(state,base,newProject){
 const {originalModel,source,setup,rotation,machine,postProcessor,fixtures}=state;
 const operations=state.entries.map(({id,name,selected,toolNumber,parameters})=>({id,name,selected,toolNumber,parameters}));
 // A copied CAD body never inherits automatic external updates.
 const embedded=source.solidcraft?{...source,solidcraft:{...source.solidcraft,automatic:false}}:source;
 const data={assisted:true,name:newProject?'P01':base.name||'P01',modelName:source.name,originalModel,source:embedded,setup,rotation,
  machine,postProcessor,fixtures,operations,draft:{...operations[0],editingId:operations[0].id,editingDirty:false,pending:false},tools:[]};
 serializeProject(data);
 return data;
}

export function createPlatePlanner({state,base,newProject,baseRevision,client,ports,uuid,check,close}){
 let plan;
 function safeBase(){
  const current=ports.state(base.id,base.setupId);
  requireInput((!current.workbench||current.workbench==='xyz')&&(newProject||!current.source&&!current.entries.length&&!current.fixtures?.length&&!current.hasWork&&
   (!current.setups||current.setups.length===1&&!current.setups[0].name)&&current.workOffset==='G54'),'UNSUPPORTED_BASE');
 }
 function describe(p){
  const operations=p.rows.map(({id,toolNumber,parameters},i)=>{
   const {cadPocket,drillHoles,...settings}=parameters;
   const selection=p.request.operations[i];
   const {assemblyId}=state.fabrication.tools.find(t=>t.id===selection.toolId);
   return {...selection,id,toolNumber,assemblyId,parameters:settings,after:i?[p.rows[0].id]:[]};
  });
  return {planId:p.id,draftRevision:state.revision,baseRevision,newProject,operationIds:operations.map(o=>o.id),
   operations,diff:{added:operations.map(o=>o.id),removed:[],invalidated:[],modelId:state.metadata.modelId,resources:state.resources},
   risks,pending:[],estimatedWork:{operations:operations.length,regions:p.analysis.features.length},nc:false};
 }
 function ensure(p,revision){
  check(revision);
  requireInput(plan===p&&state.analysis===p.analysis,'REVISION_CONFLICT');
  safeBase();
 }
 function revalidate(p,revision){
  const valid=()=>{ensure(p,revision);return true;};
  valid();
  const rows=resolveRows(state,p.analysis,p.request,valid);
  requireInput(same(rows,p.rows),'REVISION_CONFLICT');
 }
 // Use the same ordered proposal, invalidation and stock checks as the
 // editor. This transaction publishes only to private draft memory.
 function transaction(p,revision){
  const authority={...client,valid:()=>{ensure(p,revision);return true;}};
  const target={projectId:state.id,setupId:state.setupId,expectedRevision:revision};
  return createProjectDraft({state:()=>state,uuid,publish:next=>next},target,authority);
 }
 async function calculate(p,revision,signal,phase,rows){
  const engine=transaction(p,revision),reports=[];
  const start=rows?engine.propose(engine.ticket,rows):engine.ticket;
  const ticket=await engine.calculate(start,null,async({id,index,total,p:parameters,entries})=>{
   phase('calculating',index,total);
   const context={...prepareMachiningContext(parameters,entries,id,state.model),machine:state.machine};
   const input={model:state.model,p:parameters,context,fixtures:state.fixtures,measureKernel:true};
   const expected=withMachineHolder(parameters,state.machine);
   if(parameters.operation==='drill')expected.plunge=parameters.feed;
   const {result,kernel}=await ports.calculateDraft(input,signal);
   phase('checking',index,total);
   requireInput(result?.paths?.length&&machineHolderResultMatches(result,state.machine)&&
    same(result.p,expected)&&at(result.modelSize,state.model.size)&&at(result.orientation,state.rotation),'CALCULATION_FAILED');
   const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
   const called=count(kernel?.calls),completed=count(kernel?.completed);
   const fallback=['disabled','unavailable'].includes(kernel?.fallback)?kernel.fallback:null;
   reports.push({id,toolpathId:uuid(),state:'succeeded',backend:completed?'js+wasm':'js',
    called,completed,fallback,pathsCount:result.paths.length});
   return result;
  });
  phase('checking',2,2);
  const entries=engine.apply(ticket);
  createProgram(entries);
  return {entries,reports};
 }
 function conditions(){
  const {metadata,modelRevision,setup,frame,rotation,workOffset,machine,postProcessor,fixtures,fabrication,resources}=state;
  return JSON.stringify([client.policyId,metadata,modelRevision,setup,frame,rotation,workOffset,machine,postProcessor,
   fixtures,fabrication,resources,state.catalog.version]);
 }
 async function simulate(entries,signal,phase){
  const {machine,fixtures,fabrication:{support,tools}}=state;
  phase('simulating',0,2);
  try{return await ports.runInput('simulate',{entries,machine,fixtures,support,tools},signal);}
  catch(error){requireInput(false,error?.code==='SIMULATION_LIMIT'?'SIMULATION_LIMIT':'SIMULATION_FAILED');}
 }
 function compare(p,args,context,valid){
  const {expectedRevision:revision,compareToReportId}=args;
  const {evidence}=p;
  requireInput(evidence?.receipt.reportId===compareToReportId,'REPORT_NOT_FOUND');
  const check=()=>{
   valid();
   requireInput(p.evidence===evidence,'REVISION_CONFLICT');
  };
  check();
  return client.jobs.start(args,context,check,async(signal,phase)=>{
   const features=plateFeatures(p.analysis.features);
   const order=p.request.operations[1].selectionRefs;
   const exit=state.entries[0].result.paths.at(-1).at(-1);
   const result=await compareDrilling({reference:trialEvidence(evidence),order,holes:features.slice(1),exit,async measure(refs){
    phase('resolving');
    const request=structuredClone(p.request);
    request.operations[1].selectionRefs=refs;
    const rows=resolveRows(state,p.analysis,request,()=>{check();return true;});
    // Re-resolve the entire native proposal, then verify the only delta
    // is a permutation of the original measured drilling locations.
    const expected=structuredClone(p.rows),drill=expected[1].parameters;
    drill.drillHoles=refs.map(ref=>drill.drillHoles[order.indexOf(ref)]);
    requireInput(same(rows,expected),'REVISION_CONFLICT');
    const {entries}=await calculate(p,revision,signal,phase,rows);
    const value=await simulate(entries,signal,phase);
    phase('checking');
    return trialEvidence(publishEvidence(value,features,{reportId:uuid()}));
   }});
   // The job's publication deadline also covers final native resolution.
   phase('checking');
   revalidate(p,revision);
   return {...result,planId:p.id,draftRevision:revision,compareToReportId,complete:false};
  },result=>result,client.plateBudget.comparison());
 }
 function execute(name,args,context){
  const {expectedRevision:revision}=args;
  if(name==='get_operation_schema')return schema(state,args);
  if(name==='propose_plan'){
   safeBase();
   requireInput(!state.entries.length,'UNSUPPORTED_BASE');
   const analysis=state.analysis,request=structuredClone({operations:args.operations,catalogVersion:args.catalogVersion});
   const rows=resolveRows(state,analysis,request,()=>{check(revision);return state.analysis===analysis;});
   check(revision);
   plan={id:uuid(),analysis,request,rows};
   return describe(plan);
  }
  const p=plan;
  requireInput(p&&args.planId===p.id,'PLAN_NOT_FOUND');
  revalidate(p,revision);
  if(name==='validate_plan'){
   p.validated=true;
   return {...describe(p),valid:true,errors:[],applied:!!p.applied,calculated:!!p.reports};
  }
  requireInput(p.validated,'VALIDATION_REQUIRED');
  if(!['commit_draft','get_report'].includes(name))requireInput(same(args.operationIds,p.rows.map(row=>row.id)),'INVALID_SEQUENCE');
  if(name==='apply_plan'){
   requireInput(!p.applied&&!state.entries.length,'INVALID_SEQUENCE');
   const engine=transaction(p,revision);
   const next=engine.apply(engine.propose(engine.ticket,p.rows));
   ensure(p,revision);
   state.entries=next;state.revision++;p.applied=true;
   return {...describe(p),applied:true,invalidated:[]};
  }
  requireInput(p.applied,'APPLICATION_REQUIRED');
  const guard=()=>ensure(p,revision);
  if(name==='calculate_operations'){
   const stamp=conditions();
   const job=client.jobs.start(args,context,guard,(signal,phase)=>calculate(p,revision,signal,phase),({entries,reports})=>{
    revalidate(p,revision);
    requireInput(stamp===conditions(),'REVISION_CONFLICT');
    state.entries=entries;p.reports=reports;p.conditions=stamp;
    return {planId:p.id,draftRevision:revision,operations:reports,nc:false};
   },client.plateBudget);
   p.evidence=null;
   return job;
  }
  if(name==='get_report'){
   requireInput(p.evidence,'REPORT_NOT_FOUND');
   return p.evidence.page(args);
  }
  if(name==='simulate_plan'){
   const {reports}=p,{entries,metadata}=state;
   requireInput(reports,'CALCULATION_REQUIRED');
   const toolpathIds=reports.map(row=>row.toolpathId);
   requireInput(same(args.toolpathIds,toolpathIds),'TOOLPATH_MISMATCH');
   const valid=()=>{
    guard();
    requireInput(p.reports===reports&&state.entries===entries&&p.conditions===conditions(),'REVISION_CONFLICT');
   };
   if(args.compareToReportId!==undefined)return compare(p,args,context,valid);
   return client.jobs.start(args,context,valid,(signal,phase)=>simulate(entries,signal,phase),value=>{
    revalidate(p,revision);
    const evidence=publishEvidence(value,plateFeatures(p.analysis.features),{reportId:uuid(),planId:p.id,toolpathIds,
     projectId:base.id,baseRevision,draftId:args.draftId,draftRevision:revision,setupId:state.setupId,modelId:metadata.modelId,
     modelRevision:state.modelRevision,policyId:client.policyId,catalogVersion:state.catalog.version});
    p.evidence=evidence;
    return evidence.receipt;
   },client.plateBudget);
  }
  requireInput(name==='commit_draft'&&args.baseRevision===baseRevision,'REVISION_CONFLICT');
  requireInput(p.reports,'CALCULATION_REQUIRED');
  return client.jobs.start(args,context,guard,async(signal,phase)=>{
   const document=documentFor(state,base,newProject);
   const review={...describe(p),projectId:base.id,projectName:base.name,setupId:base.setupId,
    stock:state.frame.stock.size,support:state.fabrication.support,modelName:document.modelName,
    bodyId:state.metadata.bodyId,modelId:state.metadata.modelId,machineName:state.machine.name};
   phase('local-consent');
   const accepted=await ports.reviewDraft(structuredClone(review),signal);
   phase('checking');
   requireInput(accepted===true,'COMMIT_DECLINED');
   requireInput(await ports.flushDraft(),'COMMIT_FAILED');
   phase('checking');
   return document;
  },document=>{
   revalidate(p,revision);
   const result=ports.publishDraft({document,model:state.model,entries:state.entries,newProject,baseRevision,guard});
   // Failure to associate the live revision must never roll back a
   // successful incorporation or unlock NC.
   try{client.releases.bind(result,args,state,p,document);}catch{/* No release without a binding. */}
   close();
   return {projectId:result.projectId,setupId:result.setupId,revision:result.revision,planId:p.id,nc:false,
    ...(result.warning?{warning:'REFRESH_OR_AUTOSAVE_FAILED'}:{})};
  });
 }
 return {execute,reset(){plan=null;}};
}
