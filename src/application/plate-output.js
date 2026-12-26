import {localReviewPlan,localOutputLines} from './local-output.js';
import {ncTextChunks} from '../cam/engine.js';
import {extraPositioning} from '../postprocessors/safe-retract.js';
import {checkPlateProfile,verifyPlateMach3} from '../postprocessors/plate-mach3.js';
import {checkedPlateProgram,measurePlateMotion} from '../simulation/plate-report.js';
import {simulationMotionSegments} from '../simulation/simulation.js';

const switches=['separateTools','manualPause','controllerTools','massoCycles','ddcsArcs'];
const settings=new Set([...switches,'postProcessor','outputUnit','uiLanguage','language','workOffset','coolant','retractMethod']);
const failed=new Set(['OUTPUT_CHANGED','APP_BUSY','PATHS_REQUIRED','STALE_FIXTURE_PATH','STALE_MACHINE_HOLDER',
 'STALE_ALGORITHM','TRAVEL_EXCEEDED','SIMULATION_LIMIT','SIMULATION_FAILED','UNSUPPORTED_GEOMETRY',
 'POST_PROFILE','POST_POCKET','POST_HOLES','POST_LIMIT','POST_INSTRUCTION','POST_SEQUENCE','POST_MOTION','POST_ARC',
 'POST_MODAL','POST_OFFSET','POST_TOOL','POST_RAPID','POST_RETRACT','POST_DIVERGENCE','POST_FEED','POST_SPINDLE',
 'POST_DWELL','POST_BLOCK','POST_END','POST_OPTIONS','POST_SETUP','POST_SOURCE','POST_SAFETY']);

function requireReview(ok,code){
 if(!ok)throw Object.assign(Error(code),{code});
}
function reviewSettings(s){
 const options=s.options??{};
 requireReview(s.postProcessor==='mach3'&&(options.postProcessor===undefined||options.postProcessor==='mach3')&&
  Object.keys(options).every(key=>settings.has(key))&&switches.every(k=>options[k]===undefined||options[k]===false)&&
  [undefined,'off'].includes(options.coolant)&&!extraPositioning(options)&&
  [undefined,'mm'].includes(options.outputUnit)&&[undefined,'G54'].includes(options.workOffset),'POST_OPTIONS');
 requireReview(s.workOffset==='G54'&&!s.assembly&&!s.rotary&&!s.projectPending&&
  (!s.activeSetupId||s.activeSetupId===s.setupId)&&(!s.setups||s.setups.length===1&&s.setups[0].id===s.setupId&&
  !s.setups[0].stockFrom&&[undefined,'G54'].includes(s.setups[0].workOffset))&&
  s.entries.length===2&&s.entries.every(e=>e.selected!==false)&&!s.model?.dxf&&!s.model?.assemblyParts&&
  [s.rotation,s.model?.orientation].every(v=>!v||v.length===3&&v.every(x=>x===0))&&
  (!s.model?.size||s.model.size.length===3&&s.model.size.every((v,i)=>Math.abs(v-[80,50,10][i])<1e-5)),'POST_SETUP');
 const setup=s.setup??{};
 for(const [key,value] of Object.entries({marginX:0,marginY:0,bottomMargin:0,top:0,originPoint:0,
  originRef:'stock',originZ:'stock-top',originAxis:'x+'})){
  requireReview(setup[key]===undefined||setup[key]===value||setup[key]===String(value),'POST_SETUP');
 }
 requireReview(!s.source||s.source.step&&['step','solidcraft'].includes(s.source.format)&&
  (!s.metadata||s.metadata.receivedKind==='step'),'POST_SOURCE');
}

// Report only bounded software findings. No source names, code fragments,
// paths, option objects, exception text or handles into private storage.
function findings(replay,audit,state,plan){
 const {segments,operations,arcCount,transfers,lineCount}=replay;
 const issues=[],[first,last]=operations;
 const issue=(code,ref,line,details)=>issues.push({code,operationId:ref.operationId,line,...details});
 const atSegment=(code,index,details)=>{
  const {operationIndex,line}=segments[index];
  issue(code,operations[operationIndex],line,{segmentIndex:index,...details});
 };
 const {fabrication:f}=state;
 if(!state.source?.step||!state.metadata?.quality?.closed)issue('STEP_UNVERIFIED',first,1);
 if(!f?.stock?.confirmed||f.stock.material!=='6061-T6'||!f.origin?.confirmed||f.origin.axisX!=='x+'||
  JSON.stringify(f.origin.position)!=='[0,0,0]'||JSON.stringify(f.stock.size)!=='[80,50,10]')
  issue('SETUP_UNVERIFIED',first,first.offsetLine);
 if(!plan.options.language)issue('TOOL_LABEL_UNVERIFIED',last,last.firstLine+1);
 for(const ref of operations){
  const {toolNumber,result}=plan.target.operations[ref.operationId-1],p=result.p;
  const tool=f?.tools?.find(t=>t.toolNumber===toolNumber);
  if(!tool?.measured||!tool.assemblyId||!['tool','diameter','flute','reach','flutes','drillAngle'].every(k=>tool[k]===p[k]))
   issue('TOOL_UNVERIFIED',ref,ref.toolLine);
  if(!f?.presets?.some(v=>v.approved&&v.toolId===tool?.id&&v.operation===p.operation&&v.material===f.stock?.material&&
   Object.entries(v.parameters).every(([k,value])=>p[k]===value)))issue('PRESET_UNVERIFIED',ref,ref.toolLine);
  if(result.algorithmRevision===undefined)issue('ALGORITHM_UNVERIFIED',ref,ref.firstLine);
  issue('DWELL_UNIT_UNVERIFIED',ref,ref.dwellLine);
  issue('TIP_ZERO_UNVERIFIED',ref,ref.offsetLine);
  issue('SPINDLE_RANGE',ref,ref.spindleLine);
 }
 issue('INITIAL_TOOL',first,first.toolLine);
 issue('INITIAL_APPROACH',first,first.approachLine);
 issue('INITIAL_POSITION',first,first.positionLine);
 issue('TOOL_CHANGE_MOTION',last,last.toolLine);
 issue('RESUME_POSITION',last,last.approachLine);
 issue('FINAL_RETURN',last,lineCount);
 const located=new Set(issues.map(i=>i.code));
 for(const code of audit.pending){
  if(located.has(code)||code==='CONTACTS')continue;
  if(code==='TOOL_CHANGE_TIME')issue(code,last,last.toolLine);
  else if(code==='SUPPORT_REQUIRED')issue(code,last,last.positionLine);
  else for(const ref of operations)issue(code,ref,code.includes('MACHINE')||code==='CONTROLLER_MOTION'?ref.offsetLine:ref.toolLine);
 }
 for(const contact of audit.contacts)atSegment('CONTACT',contact.segmentIndex,{
  type:contact.type,component:contact.component,obstacle:contact.obstacle,transfer:contact.transfer});
 for(const row of audit.operations){
  const ref=operations[row.operationId-1];
  // Stock balances describe the completed operation, not a single cut.
  if(row.gougeMm3>0)issue('GOUGE',ref,ref.stopLine);
  if(row.remainingMm3>0)issue('RESIDUAL_STOCK',ref,ref.stopLine);
 }
 return {matched:true,lineCount,arcCount,transfers,operations,segmentCount:segments.length,
  examinedSegments:audit.summary[0].examinedSegments,contactCount:audit.summary[0].contactCount,issues};
}

// The immutable string is the exact UTF-8 ASCII payload. This is the sole
// materialization point for future local review. Never accept text, options,
// a renderer or verification flags from a client. No approval is implied.
function stagePlateOutput(read,phase=()=>{}){
 const plan=localReviewPlan(read),{state,target,options,check}=plan;
 reviewSettings(state);
 requireReview(options.outputUnit==='mm'&&options.workOffset==='G54'&&plan.post.id==='mach3','POST_OPTIONS');
 const program=checkedPlateProgram(target.operations);
 checkPlateProfile(program,options.machine,options.language);
 const input={machine:options.machine,fixtures:options.fixtures,support:state.fabrication?.support,tools:state.fabrication?.tools};
 phase('checking_motion',1);
 const original=measurePlateMotion(program,input,simulationMotionSegments(program,input.machine));
 check();
 phase('posting',2);
 let size=0;
 const chunks=[];
 for(const chunk of ncTextChunks(localOutputLines(target,options))){
  size+=chunk.length;
  requireReview(size<=8*1024*1024,'POST_LIMIT');
  chunks.push(chunk);
 }
 const text=chunks.join('');
 phase('replaying',3);
 const replay=verifyPlateMach3(text,program,input.machine,options.language);
 function* emitted(){yield* replay.segments;return replay.timing;}
 phase('checking_replay',4);
 const audit=measurePlateMotion(program,input,emitted());
 requireReview(audit.summary[0].examinedSegments===original.summary[0].examinedSegments&&
  audit.summary[0].contactCount===original.summary[0].contactCount&&
  ['gougeMm3','remainingMm3','removedMm3','feedMm','rapidMm'].every(key=>
   Math.abs(audit.summary[0][key]-original.summary[0][key])<1e-6),'POST_SAFETY');
 const report=findings(replay,audit,state,plan);
 check();
 return {text,check,report,complete:original.complete===true&&audit.complete===true&&!report.issues.length};
}

// Keep the payload inside the worker / local review boundary. Even a
// matched replay remains blocked unless every physical check is complete.
export function verifyLocalPlate(read,phase){
 try{
  const {text,report,complete}=stagePlateOutput(read,phase);
  return {text,report,complete};
 }catch(error){
  const code=failed.has(error?.code)?error.code:'POST_FAILED';
  const operationId=error?.operationId===2||error?.operationIndex===1?2:1;
  const line=Number.isSafeInteger(error?.line)&&error.line>0?error.line:1;
  return {complete:false,report:{matched:false,issues:[{code,operationId,line}]}};
 }
}

export function inspectPlateOutput(read){
 return {status:'blocked',complete:false,assistedRelease:false,nc:false,...verifyLocalPlate(read).report};
}
