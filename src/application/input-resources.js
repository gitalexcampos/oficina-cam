import {nativeOperationDescriptor,validateOperationInput} from './operation-registry.js';
import {validateMachineProfile} from '../machines/machine-profile.js';
import {validateLibraryTool} from '../tools/tool-library.js';
import {validateFixtures} from '../safety/fixtures.js';
import {postProcessors} from '../postprocessors/post-processors.js';

export function requireInput(condition,code,field){
 if(!condition)throw Object.assign(Error(code),{code,field});
}
const check=ok=>requireInput(ok,'RESOURCE_MISMATCH','resources');
const id=value=>typeof value==='string'&&/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,79}$/.test(value);
const vector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
const fields=(object,keys)=>check(object&&Object.getPrototypeOf(object)===Object.prototype&&
 Object.keys(object).every(key=>keys.split(' ').includes(key)));

export function proposedFixtures(input){
 check(Array.isArray(input));
 for(const f of input){
  fields(f,'id type x y z width depth height diameter rotation clearance');
  check(id(f.id)&&Number.isFinite(f.clearance));
  requireInput(f.type==='box'?f.width&&f.depth&&!f.diameter:f.diameter&&!f.width&&!f.depth,'FIXTURE_INCOMPLETE','fixtures');
 }
 return validateFixtures(input.map(row=>({...row,name:row.id})));
}

// This profile is optional, local and scoped to the model chosen in the same
// prompt. A file itself carries no measured/approved flags. The host attaches
// these only after displaying and confirming the complete profile locally.
export function localCatalog(profile,machines,version){
 if(!profile)return null;
 fields(profile,'machineId postId rotation stock origin support fixtures tools presets');
 const {machineId,postId,rotation,stock,origin,support,tools,presets}=profile;
 fields(stock,'material size');fields(origin,'axisX position');
 check(id(machineId)&&postProcessors.some(p=>p.id===postId)&&vector(rotation,3)&&
  vector(stock.size,3)&&stock.size.every(x=>x>0)&&id(stock.material)&&vector(origin.position,3)&&['x+','x-','y+','y-'].includes(origin.axisX));
 const matches=machines.filter(m=>m.id===machineId);
 check(matches.length===1);
 const machine=validateMachineProfile(matches[0]);
 if(support){
  fields(support,'id bounds top maxPenetration');
  check(id(support.id)&&vector(support.bounds,4)&&Number.isFinite(support.top)&&Number.isFinite(support.maxPenetration)&&support.maxPenetration>0);
 }
 for(const rows of [tools,presets])check(Array.isArray(rows)&&rows.length>0&&rows.length<=20&&new Set(rows.map(row=>row.id)).size===rows.length);
 for(const key of ['toolNumber','assemblyId'])check(new Set(tools.map(t=>t[key])).size===tools.length);
 for(const tool of tools){
  fields(tool,'id toolNumber assemblyId tool diameter flute reach flutes shankDiameter holderDiameter holderLength drillAngle');
  check(id(tool.id)&&id(tool.assemblyId)&&Number.isFinite(tool.reach)&&Number.isInteger(tool.flutes)&&presets.some(p=>p.toolId===tool.id));
 }
 for(const p of presets){
  fields(p,'id toolId material operation parameters');
  const tool=tools.find(t=>t.id===p.toolId),descriptor=nativeOperationDescriptor(p.operation,1);
  check(id(p.id)&&descriptor.preset&&descriptor.tools.includes(tool?.tool)&&p.material===stock.material);
  validateOperationInput(p.parameters,descriptor.preset);
  validateLibraryTool({...tool,name:tool.id,...p.parameters});
  check(p.parameters.feed<=machine.maxFeed);
 }
 const fixtures=proposedFixtures(profile.fixtures);
 return {version,machine,postId,rotation,fixtures,fabrication:{stock:{...stock,confirmed:true},origin:{...origin,confirmed:true},
  support:support&&{...support,confirmed:true},tools:tools.map(t=>({...t,measured:true})),presets:presets.map(p=>({...p,approved:true}))}};
}

export function libraryPage(catalog,{kind,machineId,materialId,toolId,offset=0,limit=50}){
 if(!catalog)return {catalogVersion:null,items:[],total:0,missing:['LOCAL_PROFILE']};
 const {machine,postId,version,fabrication:{stock,tools,presets}}=catalog;
 const match=(!machineId||machineId===machine.id)&&(!materialId||materialId===stock.material);
 const rows={
  tools:tools.map(({id,tool,diameter,reach,flute,toolNumber,assemblyId})=>({id,tool,diameter,reach,flute,toolNumber,assemblyId})),
  assemblies:tools.map(({id,assemblyId})=>({id:assemblyId,toolId:id})),
  presets:presets.map(({id,toolId,operation,material,parameters})=>({id,toolId,operation,material,parameters})),
  machines:[{id:machine.id,maxFeed:machine.maxFeed}],materials:[{id:stock.material}],posts:[{id:postId}]
 }[kind];
 const filtered=rows.filter(row=>match&&(!toolId||toolId===(kind==='tools'?row.id:row.toolId)));
 return {catalogVersion:version,kind,total:filtered.length,offset,items:filtered.slice(offset,offset+limit),compatible:match,
  missing:[...(!catalog.fabrication.support?['SUPPORT_REQUIRED']:[]),'MACHINE_TRAVEL','SPINDLE_RANGE']};
}
export function bindResources(catalog,args){
 const {machineId,materialId,toolIds,assemblyIds,postId,catalogVersion}=args;
 requireInput(catalog,'LOCAL_PROFILE_REQUIRED','catalogVersion');
 const {machine,fabrication}=catalog;
 check(catalogVersion===catalog.version&&machine.id===machineId&&postId===catalog.postId&&materialId===fabrication.stock.material);
 const tools=fabrication.tools.filter(t=>toolIds.includes(t.id));
 check(tools.length===toolIds.length&&tools.length===assemblyIds.length&&tools.every(t=>assemblyIds.includes(t.assemblyId)));
 check(tools.length===1||postProcessors.find(p=>p.id===postId)?.supportsToolChanges);
 const presets=fabrication.presets.filter(p=>toolIds.includes(p.toolId));
 return {resources:{machineId,materialId,toolIds,assemblyIds,postId,catalogVersion,pendingLimits:['MACHINE_TRAVEL','SPINDLE_RANGE']},machine,postProcessor:postId,fabrication:{...fabrication,tools,presets}};
}
