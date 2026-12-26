import {validateOperationInput} from './operation-registry.js';
import {requireInput} from './input-resources.js';
import {plateGrid} from './plate-target.js';

// Private worker data has a smaller, closed public projection. In particular
// no arbitrary strings (names, file paths, exceptions, post output), motion
// arrays or model fields can enter a job result or a report page.
const number={type:'number'},integer={type:'integer',minimum:0},bool={type:'boolean'};
const names=values=>({type:'string',enum:values.split(' ')});
const record=properties=>({type:'object',properties,required:Object.keys(properties)});
const list=(items,maxItems,minItems=0)=>({type:'array',items,maxItems,minItems});
const xyz=list(number,3,3),location={...xyz,type:['array','null']},nullable={type:['number','null']};
const positive={type:'number',minimum:0},percentage={...positive,maximum:100};
const quantities=fields=>Object.fromEntries(fields.split(' ').map(key=>[key,positive]));
const operationId={type:'integer',minimum:1,maximum:2};
const balance={...quantities('requiredAreaMm2 coveredAreaMm2 unknownAreaMm2 inaccessibleAreaMm2 boundaryAreaMm2 boundaryUncertaintyMm3 nominalMm3 remainingMm3 gougeMm3 outsideGougeMm3 maxRemainingMm maxGougeMm'),
 maxGougeAt:location,maxRemainingAt:location,coveragePct:percentage,coverageUncertaintyPct:percentage};
const measured={...balance,segments:integer,links:integer,
 ...quantities('airApproachMm airLinkMm otherAirFeedMm breakthroughFeedMm'),
 ...quantities('timeSeconds cutSeconds rapidSeconds retractSeconds approachSeconds toolChangeSeconds waitSeconds rapidMm retractMm approachMm linkMm transferMm feedMm airCutMm removingMm removedMm3')};
const grid=record({nx:integer,ny:integer,...quantities('spacingMm cellRadiusMm comparisonMm allowanceMm'),sweepBackend:names('js')});
const component=names('cutter shank holder');
const pending=names('DESIGN_TOLERANCE_UNKNOWN GRID_UNCERTAINTY MACHINE_ZERO MACHINE_ENVELOPE SPINDLE_RANGE TOOL_CHANGE_MOTION INITIAL_APPROACH FINAL_RETURN CONTROLLER_MOTION MACHINE_TRAVEL TOOL_CHANGE_TIME FIXTURE_REVIEW SUPPORT_REQUIRED MISSING_SHANK MISSING_REACH MISSING_HOLDER HOLDER_UNVERIFIED SHANK_UNVERIFIED CUTTING_LENGTH CONTACTS CONTACTS_TRUNCATED');
const witness={...record({component:names('shank holder'),obstacle:names('stock'),basis:names('top-plane-lower-bound'),
 segmentIndex:integer,position:xyz}),type:['object','null']};
const schema=record({
 complete:{type:'boolean',enum:[false]},pending:list(pending,32,1),
 summary:list(record({...measured,grid,airStepMm:number,removalThresholdMm3:number,contactCount:integer,
  timingModel:names('acceleration-lookahead'),examinedSegments:integer,unexaminedSegments:integer}),1,1),
 operations:list(record({operationId,...measured}),2,2),regions:list(record(balance),5,5),
 checks:list(record({operationId,segments:integer,rapidSegments:integer,contactCount:integer,clearanceMm:{...nullable,minimum:0},
  clearanceWitness:witness,supportMarginMm:nullable,supportSegmentIndex:nullable,
  missing:list(names('reach shank holder'),3),components:list(component,3,1),fixtures:integer,support:bool,
  travelAxes:list(names('X Y Z'),3),status:names('incomplete')}),2,2),
 contacts:list(record({operationId,segmentIndex:integer,pathIndex:integer,type:names('travel rapid-stock part stock fixture support'),
  component,obstacle:names('machine-X machine-Y machine-Z stock fixture part support'),obstacleIndex:nullable,
  kind:names('rapid cut plunge dwell'),transfer:bool,position:xyz,clearanceMm:nullable,limitMm:number,conservative:bool}),256)
});

export function publishEvidence(value,features,metadata){
 try{validateOperationInput(value,schema);}catch{requireInput(false,'SIMULATION_FAILED');}
 const [summary]=value.summary;
 const same=(a,b)=>Math.abs(a-b)<1e-5;
 const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
 const segmentMatches=(index,id)=>Number.isSafeInteger(index)&&index>=0&&index<summary.segments&&
  (index<value.operations[0].segments?1:2)===id;
 requireInput(Object.keys(plateGrid).every(key=>summary.grid[key]===plateGrid[key])&&
  [summary,...value.operations,...value.regions].every(r=>r.requiredAreaMm2>0&&r.coveredAreaMm2<=r.requiredAreaMm2&&
   same(r.coveragePct,100*r.coveredAreaMm2/r.requiredAreaMm2)&&r.outsideGougeMm3<=r.gougeMm3&&
   !!r.maxRemainingAt===(r.maxRemainingMm>0)&&!!r.maxGougeAt===(r.maxGougeMm>0))&&
  [summary,...value.operations].every(r=>same(r.timeSeconds,r.cutSeconds+r.rapidSeconds+r.retractSeconds+r.approachSeconds+r.toolChangeSeconds+r.waitSeconds)&&
   same(r.airCutMm,r.airApproachMm+r.airLinkMm+r.otherAirFeedMm)&&
   same(r.feedMm,r.airCutMm+r.removingMm+r.breakthroughFeedMm))&&
  ['timeSeconds','removedMm3','rapidMm','feedMm'].every(key=>same(summary[key],sum(value.operations,key)))&&
  ['remainingMm3','requiredAreaMm2','nominalMm3'].every(key=>same(summary[key],sum(value.regions,key)))&&
  same(summary.gougeMm3,summary.outsideGougeMm3+sum(value.regions,'gougeMm3'))&&
  same(summary.nominalMm3-summary.remainingMm3+summary.gougeMm3,summary.removedMm3)&&
  value.contacts.length===Math.min(256,summary.contactCount)&&summary.contactCount===sum(value.checks,'contactCount')&&
  value.pending.includes('CONTACTS')===(summary.contactCount>0)&&
  value.pending.includes('CONTACTS_TRUNCATED')===(summary.contactCount>256)&&
  value.contacts.every(c=>segmentMatches(c.segmentIndex,c.operationId))&&
  value.checks.every(c=>(c.clearanceWitness?c.clearanceMm!==null&&segmentMatches(c.clearanceWitness.segmentIndex,c.operationId):c.clearanceMm===null)&&
   (c.supportMarginMm===null?c.supportSegmentIndex===null:segmentMatches(c.supportSegmentIndex,c.operationId)))&&
  summary.segments>0&&summary.segments===summary.examinedSegments&&summary.unexaminedSegments===0&&
  value.operations.every((row,i)=>row.operationId===i+1&&value.checks[i].operationId===row.operationId&&
   row.segments>0&&value.checks[i].segments===row.segments)&&
  value.operations[0].segments+value.operations[1].segments===summary.segments&&
  value.pending.includes('MACHINE_ZERO')&&value.pending.includes('DESIGN_TOLERANCE_UNKNOWN'),'SIMULATION_FAILED');
 const sections=structuredClone(value);
 sections.regions.forEach((region,i)=>Object.assign(region,{featureId:features[i].featureId,kind:features[i].kind,operationId:i?2:1}));
 const header={...metadata,complete:false,pending:sections.pending,nc:false};
 function page({reportId,section,offset=0,limit=50}){
  requireInput(header.reportId===reportId,'REPORT_NOT_FOUND');
  const rows=sections[section];
  requireInput(Array.isArray(rows)&&offset<=rows.length,'INVALID_ARGUMENT');
  return structuredClone({...header,grid:sections.summary[0].grid,section,total:rows.length,offset,items:rows.slice(offset,offset+limit),
   nextOffset:offset+limit<rows.length?offset+limit:null});
 }
 return {receipt:structuredClone(header),page};
}
